// Independent Consumer Contract Review Probe — Gemini 4 Neon (HB-S08 Targeted Closure 5fdc0525)
// Run from frontend/test-results against 100% REAL production bridge.ts, WorktreeCleanupDialog,
// useWorkspaceController, and useSessionMaintenanceActions (ONLY window.go.main.App / window.runtime faked).

import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { beginWorkspaceUpdate, readWorkspace, useWorkspaceController } from "../src/app/hooks/useWorkspaceController";
import { useSessionMaintenanceActions } from "../src/app/hooks/useSessionMaintenanceActions";
import { WorktreeCleanupDialog } from "../src/components/worktree/WorktreeCleanupDialog";
import { copy } from "../src/lib/i18n/app-copy";
import type { Session, WorkspaceState, WorktreeInspection } from "../src/types";

type AppMock = {
  GetState: ReturnType<typeof vi.fn>;
  SetProgramDebugDiscovery: ReturnType<typeof vi.fn>;
  OpenWorkspace: ReturnType<typeof vi.fn>;
  GetConfigState: ReturnType<typeof vi.fn>;
  MissingDirectories: ReturnType<typeof vi.fn>;
  InspectSessionWorktree: ReturnType<typeof vi.fn>;
  DeleteSession: ReturnType<typeof vi.fn>;
  RemoveSessionWorktree: ReturnType<typeof vi.fn>;
};

let appMock: AppMock;

const at = (s: number) => `2026-12-03T12:00:${String(s).padStart(2, "0")}Z`;
const makeSession = (id: string, status: string, s: number): Session => ({
  id,
  goal: `goal-${id}`,
  status,
  createdAt: at(0),
  updatedAt: at(s),
});
const makeWs = (workspace: string, generation: number, sessions: Session[], runSessionIds: string[] = []): WorkspaceState => ({
  workspace,
  workspaceGeneration: generation,
  sessions,
  activeRuns: runSessionIds.map((sessionId, idx) => ({ sessionId, runId: `r${idx + 1}`, sessionEpoch: "1" })),
});

beforeEach(() => {
  localStorage.clear();
  appMock = {
    GetState: vi.fn(),
    SetProgramDebugDiscovery: vi.fn().mockResolvedValue(undefined),
    OpenWorkspace: vi.fn(),
    GetConfigState: vi.fn().mockResolvedValue({}),
    MissingDirectories: vi.fn().mockResolvedValue([]),
    InspectSessionWorktree: vi.fn(),
    DeleteSession: vi.fn(),
    RemoveSessionWorktree: vi.fn(),
  };
  (window as unknown as { go?: unknown; runtime?: unknown }).go = { main: { App: appMock } };
  (window as unknown as { runtime?: unknown }).runtime = {
    EventsOn: () => () => undefined,
  };
});

afterEach(() => {
  cleanup();
  delete (window as unknown as { go?: unknown }).go;
  delete (window as unknown as { runtime?: unknown }).runtime;
});

describe("Neon Targeted Closure 5fdc0525 independent consumer probes (real bridge.ts)", () => {
  it("1. D01 real bridge: dialog re-reads before Delete, sends original token, stops on stale without auto-delete, and requires fresh user confirm", async () => {
    const cleanKeepBranch: WorktreeInspection = {
      sessionId: "s-d01",
      workspace: "/repo-a",
      workspaceGeneration: 2,
      inspectionToken: "tok-clean-1",
      removeInspectionToken: "tok-rem-1",
      role: "owner",
      path: "/repo-a/.lumencortex-worktrees/s-d01",
      branch: "lumencortex/s-d01",
      exists: true,
      registered: true,
      branchExists: true,
      head: "head-1",
      statusDigest: "digest-1",
      unappliedCommits: ["abc1234567"],
      dirtyFiles: [],
      ignoredFiles: [],
    };
    const driftedWithEnv: WorktreeInspection = {
      ...cleanKeepBranch,
      inspectionToken: "tok-env-3",
      removeInspectionToken: "tok-rem-3",
      statusDigest: "digest-env",
      ignoredFiles: [".env"],
    };

    // Call 1: initial open -> cleanKeepBranch
    // Call 2: pre-Delete re-read -> driftedWithEnv (backend invalidates tok-clean-1)
    // Call 3: post-stale refresh -> driftedWithEnv
    // Call 4: second pre-Delete re-read -> driftedWithEnv
    appMock.InspectSessionWorktree
      .mockResolvedValueOnce(cleanKeepBranch)
      .mockResolvedValueOnce(driftedWithEnv)
      .mockResolvedValueOnce(driftedWithEnv)
      .mockResolvedValueOnce(driftedWithEnv);
    appMock.DeleteSession
      .mockResolvedValueOnce({ refusal: { code: "stale", message: "target changed after confirmed inspection" } })
      .mockResolvedValueOnce({ result: { sessionId: "s-d01", worktree: { action: "removed", branchKept: true }, deletedChildren: [] } });

    const onCompleted = vi.fn();
    render(
      <WorktreeCleanupDialog
        target={{ mode: "delete", sessionId: "s-d01", title: "D01 Demo" }}
        labels={copy.en}
        onClose={vi.fn()}
        onCompleted={onCompleted}
      />
    );

    const keepBtn = await screen.findByRole("button", { name: copy.en.deleteSessionKeepBranch });
    expect(screen.queryByText(".env")).toBeNull();
    fireEvent.click(keepBtn);

    await waitFor(() => expect(appMock.DeleteSession).toHaveBeenCalledTimes(1));
    // Re-read happened BEFORE DeleteSession, and DeleteSession carried user's ORIGINAL tok-clean-1 (never silent upgrade).
    expect(appMock.InspectSessionWorktree.mock.invocationCallOrder[1]).toBeLessThan(appMock.DeleteSession.mock.invocationCallOrder[0]);
    expect(appMock.DeleteSession).toHaveBeenNthCalledWith(1, "s-d01", {
      keepBranch: true,
      expectedWorkspace: "/repo-a",
      expectedWorkspaceGeneration: 2,
      expectedCheckoutPath: "/repo-a/.lumencortex-worktrees/s-d01",
      expectedOperation: "delete",
      inspectionToken: "tok-clean-1",
      expectedHead: "head-1",
      expectedStatusDigest: "digest-1",
    });

    // Stale refusal surfaces changed warning + .env and MUST NOT auto-delete.
    expect(await screen.findByText(copy.en.worktreeRefusalChanged)).toBeInTheDocument();
    expect(await screen.findByText(".env")).toBeInTheDocument();
    expect(appMock.DeleteSession).toHaveBeenCalledTimes(1);
    expect(onCompleted).not.toHaveBeenCalled();

    // Explicit second user confirmation triggers another re-read before DeleteSession with tok-env-3.
    fireEvent.click(await screen.findByRole("button", { name: copy.en.deleteSessionKeepBranch }));
    await waitFor(() => expect(onCompleted).toHaveBeenCalledWith(["s-d01"]));
    expect(appMock.InspectSessionWorktree).toHaveBeenCalledTimes(4);
    expect(appMock.InspectSessionWorktree.mock.invocationCallOrder[3]).toBeLessThan(appMock.DeleteSession.mock.invocationCallOrder[1]);
    expect(appMock.DeleteSession).toHaveBeenNthCalledWith(2, "s-d01", expect.objectContaining({
      keepBranch: true,
      inspectionToken: "tok-env-3",
      expectedStatusDigest: "digest-env",
    }));
  });

  it("2. D01 real bridge: Host PERMISSION_DENIED error surfaces as error, NOT stale refusal and NOT completion", async () => {
    const clean: WorktreeInspection = {
      sessionId: "s-auth",
      workspace: "/repo-a",
      workspaceGeneration: 2,
      inspectionToken: "tok-auth-1",
      removeInspectionToken: "tok-auth-rem",
      role: "owner",
      path: "/repo-a/.lumencortex-worktrees/s-auth",
      branch: "lumencortex/s-auth",
      exists: true,
      registered: true,
      branchExists: true,
      head: "head-1",
      statusDigest: "digest-1",
      dirtyFiles: [],
    };
    appMock.InspectSessionWorktree.mockResolvedValue(clean);
    appMock.DeleteSession.mockRejectedValueOnce(new Error("PERMISSION_DENIED: sessions.delete grant revoked"));

    const onCompleted = vi.fn();
    render(
      <WorktreeCleanupDialog
        target={{ mode: "delete", sessionId: "s-auth" }}
        labels={copy.en}
        onClose={vi.fn()}
        onCompleted={onCompleted}
      />
    );

    fireEvent.click(await screen.findByRole("button", { name: "Delete session" }));
    await waitFor(() => expect(appMock.DeleteSession).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(/PERMISSION_DENIED/i)).toBeInTheDocument();
    expect(screen.queryByText(copy.en.worktreeRefusalChanged)).toBeNull();
    expect(onCompleted).not.toHaveBeenCalled();
  });

  it("3. A01 real bridge: useSessionMaintenanceActions:83 prune via capture() survives earlier in-flight GetState and respects 64-patch floor", async () => {
    const initial = makeWs("/repo-a", 1, [makeSession("s1", "running", 1), makeSession("s2", "completed", 2)], ["s1"]);
    appMock.GetState.mockResolvedValueOnce(initial);

    const { result } = renderHook(() => {
      const [error, setError] = useState("");
      const [busy, setBusy] = useState(false);
      const ctrl = useWorkspaceController({ setError });
      const maint = useSessionMaintenanceActions({
        workspace: ctrl.state.workspace,
        workspaceGeneration: ctrl.state.workspaceGeneration,
        selectedSessionId: "s1",
        busy,
        command: "",
        setWorkspaceState: ctrl.setState,
        closeSessionTabs: () => undefined,
        setBusy,
        setError,
        setWorktreeCleanupTarget: () => undefined,
        refreshCurrent: async () => undefined,
        resetSessionRuntime: () => undefined,
      });
      return { ctrl, maint, error };
    });

    await waitFor(() => expect(result.current.ctrl.state.sessions.map((s) => s.id)).toEqual(["s1", "s2"]));

    // Start an early GetState before deletion.
    const earlyState = Promise.withResolvers<WorkspaceState>();
    const afterDeleteState = Promise.withResolvers<WorkspaceState>();
    appMock.GetState.mockReturnValueOnce(earlyState.promise).mockReturnValueOnce(afterDeleteState.promise);
    const earlyRead = readWorkspace(result.current.ctrl.setState);

    // Delete s2 -> useSessionMaintenanceActions:83 prunes s2 via controller.setState (capture()).
    let cleanupDone!: Promise<void>;
    act(() => {
      cleanupDone = result.current.maint.completeWorktreeCleanup(["s2"], "/repo-a");
    });
    expect(result.current.ctrl.state.sessions.map((s) => s.id)).toEqual(["s1"]);

    // Early snapshot containing s2 resolves AFTER the prune -> s2 MUST NOT resurrect, while activeRuns updates!
    await act(async () => {
      earlyState.resolve(makeWs("/repo-a", 1, [makeSession("s1", "interrupted", 5), makeSession("s2", "completed", 2)], []));
      await earlyRead;
    });
    expect(result.current.ctrl.state.sessions.map((s) => s.id)).toEqual(["s1"]);
    expect(result.current.ctrl.state.sessions[0]?.status).toBe("interrupted");
    expect(result.current.ctrl.state.activeRuns).toEqual([]);

    // Settle the deletion's own read.
    await act(async () => {
      afterDeleteState.resolve(makeWs("/repo-a", 1, [makeSession("s1", "interrupted", 5)], []));
      await cleanupDone;
    });

    // Overflow >64 retained patches: a snapshot captured before the evicted deletion/patch MUST be rejected by snapshotFloor.
    const beforeOverflow = beginWorkspaceUpdate(result.current.ctrl.setState);
    act(() => {
      for (let i = 0; i < 65; i++) {
        result.current.ctrl.setState((cur) => ({
          ...cur,
          sessions: cur.sessions.map((s) => (s.id === "s1" ? { ...s, goal: `patch-${i}` } : s)),
        }));
      }
    });
    let accepted = true;
    act(() => {
      accepted = beforeOverflow(makeWs("/repo-a", 1, [makeSession("s1", "running", 1), makeSession("s2", "completed", 2)], ["s1"]));
    });
    expect(accepted).toBe(false);
    expect(result.current.ctrl.state.sessions.map((s) => s.id)).toEqual(["s1"]);
    expect(result.current.ctrl.state.sessions[0]?.goal).toBe("patch-64");
  });
});
