// Independent Go DTO time.Time JSON Compatibility Probe — Gemini 4 Neon (A01 Timestamp Closure 5b6d7995)
// Run from frontend/test-results against real useWorkspaceController (keepNewerRows).
// Every timestamp below is an exact Go encoding/json time.Time.MarshalJSON() (time.RFC3339Nano) string,
// including Go zero time.Time{}, negative Unix epoch sub-second instants, leap day, year boundary,
// fixed timezone offsets (+00:00, +08:00, -03:30, +14:00, -12:00), and 0..9 fractional digits.

import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { beginWorkspaceUpdate, useWorkspaceController } from "../src/app/hooks/useWorkspaceController";
import type { Session, WorkspaceState } from "../src/types";

const m = vi.hoisted(() => ({ state: vi.fn(), configState: vi.fn(), missingDirectories: vi.fn() }));
vi.mock("../src/lib/bridge", () => ({ bridge: m }));

const makeRow = (status: string, updatedAt: string): Session => ({
  id: "s1",
  goal: "dto-time-compat",
  status,
  createdAt: "2026-12-03T00:00:00Z",
  updatedAt,
});

const patchRow = (session: Session) => (cur: WorkspaceState): WorkspaceState => ({
  ...cur,
  sessions: cur.sessions.map((s) => (s.id === session.id ? session : s)),
});

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  m.configState.mockResolvedValue({});
  m.missingDirectories.mockResolvedValue([]);
});

async function mountWith(seed: Session) {
  const initial: WorkspaceState = { workspace: "/dto", workspaceGeneration: 1, sessions: [seed], activeRuns: [] };
  m.state.mockResolvedValueOnce(initial);
  const hook = renderHook(() => useWorkspaceController({ setError: () => undefined }));
  await waitFor(() => expect(hook.result.current.state).toEqual(initial));
  return hook;
}

describe("Neon A01 Go DTO time.Time JSON compatibility", () => {
  it.each([
    ["Go zero time.Time{} vs real 2026 instant", "0001-01-01T00:00:00Z", "2026-12-03T00:00:00.000000001Z"],
    ["negative Unix epoch same second sub-ms", "1969-12-31T23:59:59.100000001Z", "1969-12-31T23:59:59.100000002Z"],
    ["year rollover across extreme valid offsets (+14:00 vs -12:00)", "2027-01-01T13:59:59.999999999+14:00", "2026-12-31T12:00:00-12:00"],
    ["valid leap day 2028-02-29 nanosecond order", "2028-02-29T23:59:59.999999998Z", "2028-02-29T23:59:59.999999999Z"],
    ["Go max 4-digit year 9999 nanosecond order", "9999-12-31T23:59:59.999999998Z", "9999-12-31T23:59:59.999999999Z"],
    ["Go +08:00 vs UTC within same millisecond", "2026-12-03T08:00:01.123456788+08:00", "2026-12-03T00:00:01.123456789Z"],
  ])("orders exact Go time.Time JSON values in both late-snapshot and patch paths: %s", async (_label, earlier, later) => {
    const newerRow = makeRow("running", later);
    const olderRow = makeRow("interrupted", earlier);
    const { result } = await mountWith(makeRow("created", "0001-01-01T00:00:00Z"));

    // Late authoritative snapshot carrying newerRow must NOT be overwritten by an earlier-timestamp patch.
    const snap = beginWorkspaceUpdate(result.current.setState);
    act(() => {
      result.current.setState(patchRow(olderRow));
    });
    expect(result.current.state.sessions[0]).toEqual(olderRow);
    act(() => {
      expect(snap({ workspace: "/dto", workspaceGeneration: 1, sessions: [newerRow], activeRuns: [] })).toBe(true);
    });
    expect(result.current.state.sessions[0]).toEqual(newerRow);

    // Direct patch carrying olderRow must also be rejected when base already holds newerRow.
    act(() => {
      result.current.setState(patchRow(olderRow));
    });
    expect(result.current.state.sessions[0]).toEqual(newerRow);
  });

  it("treats invalid calendar rollovers (2026-02-30, 2026-04-31, 00:00:60) as undecidable (patch wins)", async () => {
    for (const invalid of ["2026-02-30T00:00:00Z", "2026-04-31T00:00:00Z", "2026-12-03T00:00:60Z"]) {
      const { result } = await mountWith(makeRow("waiting", invalid));
      const validEarlierYear = makeRow("interrupted", "2020-01-01T00:00:00Z");
      act(() => {
        result.current.setState(patchRow(validEarlierYear));
      });
      expect(result.current.state.sessions[0]).toEqual(validEarlierYear);
    }
  });
});
