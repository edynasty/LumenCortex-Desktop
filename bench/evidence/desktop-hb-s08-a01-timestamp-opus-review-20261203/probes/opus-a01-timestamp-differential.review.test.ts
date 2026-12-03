// Opus independent review, OPUS-R5-A01 timestamp precision (candidate 5b6d7995).
// Differential probe: every pair is real Go time.Time JSON (the Core/Desktop Session.updatedAt DTO
// encoding, go1.26.5, generator in this probe's evidence folder); Go's own a.Compare(b) is the oracle.
// Everything goes through the production controller: a base row, then a function patch committed by
// setState, so keepNewerRows decides. The base row must survive exactly when Go says it is strictly
// newer; equal and unknown keep the patch. Invalid strings must never be ordered.
import { readFileSync } from "node:fs";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import type { Session, WorkspaceState } from "../src/types";
import { beginWorkspaceUpdate, useWorkspaceController } from "../src/app/hooks/useWorkspaceController";

const m = vi.hoisted(() => ({ state: vi.fn(), configState: vi.fn(), missingDirectories: vi.fn() }));
vi.mock("../src/lib/bridge", () => ({ bridge: m }));

type Pair = { case: string; a: string; b: string; cmp: number };
const pairs: Pair[] = JSON.parse(readFileSync(process.env.OPUS_A01_PAIRS ?? "", "utf8"));
const empty: WorkspaceState = { workspace: "/a", workspaceGeneration: 1, sessions: [], activeRuns: [] };
const row = (id: string, status: string, updatedAt: string): Session => ({ id, goal: "g", status, createdAt: "2026-12-03T00:00:00Z", updatedAt });

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  m.configState.mockResolvedValue({});
  m.missingDirectories.mockResolvedValue([]);
});

async function mount() {
  m.state.mockResolvedValueOnce(empty);
  const hook = renderHook(() => useWorkspaceController({ setError: () => {} }));
  await waitFor(() => expect(hook.result.current.state).toEqual(empty));
  return hook;
}

/** Base rows carry `base`, the patch replaces each with `patch`; returns which one survived per row. */
async function survivors(rows: { base: string; patch: string }[]): Promise<string[]> {
  const { result } = await mount();
  const snapshot = beginWorkspaceUpdate(result.current.setState);
  act(() => { expect(snapshot({ ...empty, sessions: rows.map((r, i) => row(`s${i}`, "base", r.base)) })).toBe(true); });
  act(() => result.current.setState((current: WorkspaceState) => ({
    ...current,
    sessions: current.sessions.map((s: Session, i: number) => row(s.id, "patch", rows[i]!.patch)),
  })));
  return result.current.state.sessions.map((s: Session) => s.status);
}

it("loaded the Go pairs", () => {
  expect(pairs.length).toBeGreaterThan(3000);
  expect(new Set(pairs.map((p) => p.cmp))).toEqual(new Set([-1, 0, 1]));
});

it("keeps the base row exactly when Go orders it strictly after the patch row (base=a, patch=b)", async () => {
  const got = await survivors(pairs.map((p) => ({ base: p.a, patch: p.b })));
  const wrong = pairs.filter((p, i) => got[i] !== (p.cmp > 0 ? "base" : "patch"));
  expect(wrong.slice(0, 5)).toEqual([]);
});

it("and with the roles swapped (base=b, patch=a)", async () => {
  const got = await survivors(pairs.map((p) => ({ base: p.b, patch: p.a })));
  const wrong = pairs.filter((p, i) => got[i] !== (p.cmp < 0 ? "base" : "patch"));
  expect(wrong.slice(0, 5)).toEqual([]);
});

// Strings Go's time.Time MarshalJSON never produces. Date.parse accepts or normalizes several of them.
const invalid = [
  "2030-02-30T00:00:00Z", "2030-04-31T00:00:00Z", "2100-02-29T00:00:00Z", "2030-13-01T00:00:00Z",
  "2030-00-10T00:00:00Z", "2030-01-00T00:00:00Z", "2030-01-01T24:00:00Z", "2030-01-01T23:60:00Z",
  "2030-01-01T23:59:60Z", "2030-01-01T00:00:00.Z", "2030-01-01T00:00:00.1234567890Z",
  "2030-01-01T00:00:00z", "2030-01-01t00:00:00Z", "2030-01-01 00:00:00Z", "+012030-01-01T00:00:00Z",
  "2030-01-01T00:00:00+0000", "2030-01-01T00:00:00+24:00", "2030-01-01T00:00:00-00:60",
  "2030-01-01T00:00:00", "2030-01-01", "2030-01-01T00:00Z", " 2030-01-01T00:00:00Z", "2030-01-01T00:00:00Z ",
  "2030-1-01T00:00:00Z", "Tue, 01 Jan 2030 00:00:00 GMT", "1893456000000", "",
];

it("never orders an invalid timestamp: the patch wins whichever side is invalid", async () => {
  const older = "2000-01-01T00:00:00Z";
  const newer = "2099-01-01T00:00:00Z";
  const rows = invalid.flatMap((bad) => [
    { base: bad, patch: older }, // a normalized, accepted bad base would look newer than the patch
    { base: newer, patch: bad }, // a valid newer base must not beat an unordered patch either
  ]);
  const got = await survivors(rows);
  const wrong = rows.filter((_, i) => got[i] !== "patch");
  expect(wrong).toEqual([]);
});

it("valid leap days and the Go zero time stay ordered", async () => {
  const rows = [
    { base: "2000-02-29T00:00:00.000000001Z", patch: "2000-02-29T00:00:00Z" },
    { base: "2024-02-29T23:59:59.999999999-00:01", patch: "2024-03-01T00:00:00Z" },
    { base: "0001-01-01T00:00:00.000000001Z", patch: "0001-01-01T00:00:00Z" },
    { base: "0000-12-31T23:59:59.999999999-00:01", patch: "0001-01-01T00:00:00Z" },
  ];
  expect(await survivors(rows)).toEqual(["base", "base", "base", "base"]);
});
