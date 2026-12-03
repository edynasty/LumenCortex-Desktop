// Independent Consumer Contract Review Probe — Gemini 4 Neon (HB-S08 Round 5)
// Run from frontend/test-results against real production bridge.ts, hooks, and WorktreeCleanupDialog
// with ONLY the Wails window.go.main.App / window.runtime.EventsOn transport faked.

import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useRuntimeEvents } from "../src/app/hooks/useRuntimeEvents";
import { currentWorkspaceGeneration, useWorkspaceController } from "../src/app/hooks/useWorkspaceController";
import { useAllSessions } from "../src/components/sessions/useAllSessions";
import { useAgentHub } from "../src/components/timeline/useAgentHub";
import { useTimelineEvents } from "../src/components/timeline/useTimelineEvents";
import { WorktreeCleanupDialog } from "../src/components/worktree/WorktreeCleanupDialog";
import { copy } from "../src/lib/i18n/app-copy";
import type { HubEventNotice, HubView } from "../src/lib/hub-types";
import type { HostEvent, RuntimeEvent, Session, WorkspaceState, WorktreeInspection } from "../src/types";

type AppMock = {
  GetState: ReturnType<typeof vi.fn>;
  SetProgramDebugDiscovery: ReturnType<typeof vi.fn>;
  OpenWorkspace: ReturnType<typeof vi.fn>;
  GetConfigState: ReturnType<typeof vi.fn>;
  MissingDirectories: ReturnType<typeof vi.fn>;
  GetHubView: ReturnType<typeof vi.fn>;
  GetWorkerMessages: ReturnType<typeof vi.fn>;
  StartHubEvents: ReturnType<typeof vi.fn>;
  StopHubEvents: ReturnType<typeof vi.fn>;
  GetEventsHistory: ReturnType<typeof vi.fn>;
  ResumeRuntimeEvents: ReturnType<typeof vi.fn>;
  ListSessions: ReturnType<typeof vi.fn>;
  InspectSessionWorktree: ReturnType<typeof vi.fn>;
  DeleteSession: ReturnType<typeof vi.fn>;
  RemoveSessionWorktree: ReturnType<typeof vi.fn>;
};

let appMock: AppMock;
let listeners: Map<string, Set<(payload: unknown) => void>>;

function emitWails(name: string, payload: unknown) {
  for (const cb of [...(listeners.get(name) ?? [])]) cb(payload);
}

const emptyHubView = (): HubView => ({
  rootSessionId: "s-hub",
  agents: [],
  tasks: [],
  tools: [],
  spend: { totalTokens: 0, inputTokens: 0, outputTokens: 0, cachedTokens: 0, costUsd: 0 },
  health: { status: "ok", queueDepth: 0, activeAgents: 0 },
  commands: [],
  attention: [],
});

const workspaceState = (workspace: string, workspaceGeneration: number, sessions: Session[] = []): WorkspaceState => ({
  workspace,
  workspaceGeneration,
  recentWorkspaces: [workspace],
  sessions,
  activeRuns: {},
});

const hostEvent = (seq: number, sessionId = "s-hub"): HostEvent => ({
  id: `e${seq}`,
  type: "tool.end",
  schemaVersion: 1,
  reliability: "durable",
  sessionId,
  at: "2026-12-03T07:00:00Z",
  cursor: `c${seq}`,
  data: {},
});

beforeEach(() => {
  listeners = new Map();
  appMock = {
    GetState: vi.fn(),
    SetProgramDebugDiscovery: vi.fn().mockResolvedValue(undefined),
    OpenWorkspace: vi.fn(),
    GetConfigState: vi.fn().mockResolvedValue({}),
    MissingDirectories: vi.fn().mockResolvedValue([]),
    GetHubView: vi.fn().mockResolvedValue(emptyHubView()),
    GetWorkerMessages: vi.fn().mockResolvedValue({ messages: [], cursor: 0 }),
    StartHubEvents: vi.fn().mockResolvedValue(1),
    StopHubEvents: vi.fn().mockResolvedValue(undefined),
    GetEventsHistory: vi.fn().mockResolvedValue({ events: [], nextCursor: "", hasMore: false }),
    ResumeRuntimeEvents: vi.fn().mockResolvedValue({ events: [], cursor: 0, hasMore: false, prunedThrough: 0, highWatermark: 0 }),
    ListSessions: vi.fn().mockResolvedValue({ sessions: [], hasMore: false }),
    InspectSessionWorktree: vi.fn(),
    DeleteSession: vi.fn(),
    RemoveSessionWorktree: vi.fn(),
  };
  (window as unknown as { go?: unknown; runtime?: unknown }).go = { main: { App: appMock } };
  (window as unknown as { runtime?: unknown }).runtime = {
    EventsOn: (name: string, cb: (payload: unknown) => void) => {
      let set = listeners.get(name);
      if (!set) {
        set = new Set();
        listeners.set(name, set);
      }
      set.add(cb);
      return () => {
        set?.delete(cb);
      };
    },
  };
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  delete (window as unknown as { go?: unknown }).go;
  delete (window as unknown as { runtime?: unknown }).runtime;
});

describe("Neon Round 5 independent consumer contract probes (real bridge.ts)", () => {
  it("1. real bridge.eventsHistory translates structured NOT_SUPPORTED/never into terminal stop (reads=1, eventsLost=true)", async () => {
    vi.useFakeTimers();
    appMock.GetEventsHistory.mockResolvedValue({
      events: [],
      nextCursor: "",
      hasMore: false,
      refusal: {
        code: "NOT_SUPPORTED",
        retry: "never",
        message: "the operation or capability is not supported by this Host",
      },
    });

    const { result } = renderHook(() => useAgentHub("s-hub", copy.en, "/repo-a", 1));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    act(() => {
      emitWails("hub:event", {
        stream: 1,
        seq: 1,
        sessionId: "s-hub",
        opened: true,
        cursor: "c5",
        events: [],
      } satisfies HubEventNotice);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(90_000);
    });

    expect(appMock.GetEventsHistory).toHaveBeenCalledTimes(1);
    expect(result.current.eventsLost).toBe(true);
  });

  it("2. real bridge.eventsHistory retries UNAVAILABLE/after_reconcile even when prose mentions permission denied", async () => {
    vi.useFakeTimers();
    appMock.GetEventsHistory
      .mockResolvedValueOnce({
        events: [],
        nextCursor: "",
        hasMore: false,
        refusal: {
          code: "UNAVAILABLE",
          retry: "after_reconcile",
          message: "recovering after a permission denied response from storage",
        },
      })
      .mockResolvedValueOnce({
        events: [hostEvent(6)],
        nextCursor: "c6",
        hasMore: false,
      });

    const { result } = renderHook(() => useAgentHub("s-hub", copy.en, "/repo-a", 1));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    act(() => {
      emitWails("hub:event", {
        stream: 1,
        seq: 1,
        sessionId: "s-hub",
        opened: true,
        cursor: "c5",
        events: [],
      } satisfies HubEventNotice);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(36_000);
    });

    expect(appMock.GetEventsHistory.mock.calls.map(([, after]) => after)).toEqual(["c5", "c5"]);
    expect(result.current.eventsLost).toBe(false);
  });

  it("3. real bridge.eventsHistory -> useTimelineEvents fails closed on SCHEMA_TOO_NEW without ResumeRuntimeEvents fallback", async () => {
    vi.useFakeTimers();
    appMock.GetEventsHistory.mockResolvedValue({
      events: [],
      nextCursor: "",
      hasMore: false,
      refusal: {
        code: "SCHEMA_TOO_NEW",
        retry: "never",
        message: "event e1 has schema 2, this Desktop reads up to 1",
      },
    });

    const { result } = renderHook(() => useTimelineEvents("s-tl", "", 1));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3_000);
    });

    expect(appMock.GetEventsHistory).toHaveBeenCalled();
    expect(appMock.ResumeRuntimeEvents).not.toHaveBeenCalled();
    expect(result.current.error).toContain("schema 2");
  });

  it("4. useWorkspaceController + useRuntimeEvents reject non-owner readWorkspace and drop stale-generation events", async () => {
    const wsA = workspaceState("/repo-a", 1);
    const wsB = workspaceState("/repo-b", 2);
    appMock.GetState.mockResolvedValueOnce(wsA);
    appMock.OpenWorkspace.mockResolvedValueOnce(wsB);

    const onEvent = vi.fn();
    const setError = vi.fn();
    const { result } = renderHook(() => {
      const ctrl = useWorkspaceController({ labels: copy.en, setError });
      useRuntimeEvents({
        selectedSessionId: "s1",
        workspaceGeneration: ctrl.state?.workspaceGeneration,
        setWorkspaceState: ctrl.setState,
        refreshLSPStatus: async () => undefined,
        handleSessionRuntimeEvent: onEvent,
      });
      return ctrl;
    });

    await waitFor(() => expect(result.current.state?.workspace).toBe("/repo-a"));
    expect(currentWorkspaceGeneration(result.current.setState)).toBe(1);

    // An ordinary GetState returning another workspace/generation must NOT hijack ownership.
    appMock.GetState.mockResolvedValueOnce(wsB);
    act(() => {
      emitWails("runtime:event", {
        id: "ev-a-1",
        seq: 1,
        sessionId: "s1",
        at: "2026-12-03T07:00:00Z",
        type: "session.updated",
        workspaceGeneration: 1,
        data: {},
      } satisfies RuntimeEvent);
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.state?.workspace).toBe("/repo-a");
    expect(result.current.state?.workspaceGeneration).toBe(1);

    // Explicit openWorkspace advances generation monotonically; old-generation runtime events drop synchronously.
    await act(async () => {
      await result.current.openWorkspace("/repo-b");
    });
    expect(result.current.state?.workspace).toBe("/repo-b");
    expect(currentWorkspaceGeneration(result.current.setState)).toBe(2);

    onEvent.mockClear();
    act(() => {
      emitWails("runtime:event", {
        id: "ev-stale-a",
        seq: 2,
        sessionId: "s1",
        at: "2026-12-03T07:00:01Z",
        type: "tool.end",
        workspaceGeneration: 1,
        data: {},
      } satisfies RuntimeEvent);
    });
    expect(onEvent).not.toHaveBeenCalled();
  });

  it("5. WorktreeCleanupDialog recovers from pre-dispatch stale refusal by re-inspecting and binding fresh token/head/digest", async () => {
    const first: WorktreeInspection = {
      sessionId: "s-del",
      workspace: "/repo-a",
      workspaceGeneration: 3,
      inspectionToken: "tok-del-1",
      removeInspectionToken: "tok-rem-1",
      role: "owner",
      path: "/repo-a/.lumencortex-worktrees/s-del",
      branch: "lumencortex/s-del",
      exists: true,
      registered: true,
      branchExists: true,
      head: "head-1",
      statusDigest: "digest-1",
      dirtyFiles: [],
    };
    const fresh: WorktreeInspection = {
      ...first,
      inspectionToken: "tok-del-2",
      removeInspectionToken: "tok-rem-2",
      head: "head-2",
      statusDigest: "digest-2",
    };
    appMock.InspectSessionWorktree.mockResolvedValueOnce(first).mockResolvedValueOnce(fresh);
    appMock.DeleteSession
      .mockResolvedValueOnce({ refusal: { code: "stale", message: "target changed before dispatch" } })
      .mockResolvedValueOnce({ result: { sessionId: "s-del", worktree: { action: "removed" }, deletedChildren: [] } });

    const onCompleted = vi.fn();
    render(
      <WorktreeCleanupDialog
        target={{ mode: "delete", sessionId: "s-del", title: "Demo" }}
        labels={copy.en}
        onClose={vi.fn()}
        onCompleted={onCompleted}
      />
    );

    const btn = await screen.findByRole("button", { name: "Delete session" });
    fireEvent.click(btn);

    await waitFor(() => expect(appMock.DeleteSession).toHaveBeenCalledTimes(1));
    expect(appMock.DeleteSession).toHaveBeenNthCalledWith(1, "s-del", {
      expectedWorkspace: "/repo-a",
      expectedWorkspaceGeneration: 3,
      expectedCheckoutPath: "/repo-a/.lumencortex-worktrees/s-del",
      expectedOperation: "delete",
      inspectionToken: "tok-del-1",
      expectedHead: "head-1",
      expectedStatusDigest: "digest-1",
    });

    expect(await screen.findByText(copy.en.worktreeRefusalChanged)).toBeInTheDocument();
    await waitFor(() => expect(appMock.InspectSessionWorktree).toHaveBeenCalledTimes(2));

    fireEvent.click(await screen.findByRole("button", { name: "Delete session" }));
    await waitFor(() => expect(onCompleted).toHaveBeenCalledWith(["s-del"]));
    expect(appMock.DeleteSession).toHaveBeenNthCalledWith(2, "s-del", {
      expectedWorkspace: "/repo-a",
      expectedWorkspaceGeneration: 3,
      expectedCheckoutPath: "/repo-a/.lumencortex-worktrees/s-del",
      expectedOperation: "delete",
      inspectionToken: "tok-del-2",
      expectedHead: "head-2",
      expectedStatusDigest: "digest-2",
    });
  });

  it("6. useAllSessions with liveRevision prevents stale live rows from resurrecting deleted sessions", async () => {
    const s1: Session = { id: "s1", title: "Deleted", createdAt: "2026-12-03T07:00:00Z", updatedAt: "2026-12-03T07:00:00Z" };
    const s2: Session = { id: "s2", title: "Alive", createdAt: "2026-12-03T07:00:00Z", updatedAt: "2026-12-03T07:00:00Z" };
    appMock.ListSessions.mockResolvedValue({ sessions: [s1, s2], hasMore: false });

    const { result, rerender } = renderHook(
      ({ live, rev }: { live: Session[]; rev: number }) =>
        useAllSessions({ enabled: true, workspace: "/repo-a", workspaceGeneration: 1, liveRevision: rev, live }),
      { initialProps: { live: [s1, s2], rev: 1 } }
    );
    await waitFor(() => expect(result.current.sessions.map((s) => s.id)).toEqual(["s1", "s2"]));

    // Delete s1 while stale live prop still has rev=1 containing s1.
    appMock.ListSessions.mockResolvedValue({ sessions: [s2], hasMore: false });
    act(() => {
      result.current.forget(["s1"]);
    });
    expect(result.current.sessions.map((s) => s.id)).toEqual(["s2"]);

    // Re-rendering with same stale rev=1 still carrying s1 must NOT resurrect s1.
    rerender({ live: [s1, s2], rev: 1 });
    expect(result.current.sessions.map((s) => s.id)).toEqual(["s2"]);

    // Only once liveRevision advances beyond the delete fence (rev=2) is fresh live trusted.
    rerender({ live: [s2], rev: 2 });
    expect(result.current.sessions.map((s) => s.id)).toEqual(["s2"]);
  });
});
