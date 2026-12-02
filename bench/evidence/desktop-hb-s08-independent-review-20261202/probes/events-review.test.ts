import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useAgentHub } from "../src/components/timeline/useAgentHub";
import { copy } from "../src/lib/i18n/app-copy";
import type { HubEventNotice } from "../src/lib/hub-types";

// The synthetic transport injects missed deliveries only. The actual Desktop hook controls its
// projection and emits its own reconnect cursor, independently of the backend contract tests.
const mocks = vi.hoisted(() => ({
  hubView: vi.fn(), startHubEvents: vi.fn(), stopHubEvents: vi.fn(), onHubEvent: vi.fn(),
  workerMessages: vi.fn(), controlHub: vi.fn(),
}));
vi.mock("../src/lib/bridge", () => ({ bridge: mocks, onHubEvent: mocks.onHubEvent }));

let notify: (next: HubEventNotice) => void;
const labels = copy.en;
const root = "s1";
const event = (id: string, type: string, data: Record<string, unknown> = {}) => ({
  id, type, data, sessionId: root, reliability: "durable", cursor: id, schemaVersion: 1, at: "2026-12-02T00:00:00Z",
});
const deliver = (seq: number, patch: Partial<HubEventNotice>) =>
  act(() => notify({ sessionId: root, stream: 1, seq, events: [], ...patch }));
const advance = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetAllMocks();
  mocks.onHubEvent.mockImplementation(callback => { notify = callback; return () => {}; });
  mocks.startHubEvents.mockResolvedValueOnce(1).mockResolvedValueOnce(2);
  mocks.stopHubEvents.mockResolvedValue(undefined);
  mocks.workerMessages.mockResolvedValue({ messages: [], cursor: 0, hasMore: false });
  mocks.hubView.mockResolvedValue({ root, agents: [{ sessionId: root, runId: "r1", revision: 7 }], tasks: [], cursor: 99 });
});
afterEach(() => vi.useRealTimers());

it("does not skip an unapplied steer merely because the Hub projection read succeeded", async () => {
  const { result } = renderHook(() => useAgentHub(root, labels));
  await advance(0);
  deliver(1, { opened: true, cursor: "c1" });
  await advance(150);
  mocks.controlHub.mockResolvedValue({ status: "accepted", verb: "steer", note: "queued" });
  await act(async () => { expect(await result.current.steer(root, "inspect the rollback")).toBe(true); });
  const commandId = mocks.controlHub.mock.calls[0][0].commandId;
  expect(result.current.steers).toContainEqual(expect.objectContaining({ commandId, status: "queued" }));
  // Seq 2 (agent.steer.applied at c2) was not delivered. A later durable invalidation did arrive.
  deliver(3, { events: [event("c3", "tool.end")], cursor: "c3" });
  await advance(150);
  deliver(4, { closed: true, end: "failed", error: "transport lost", cursor: "c3" });
  await advance(150);
  const resumed = mocks.startHubEvents.mock.lastCall?.[1];
  const row = result.current.steers.find(value => value.commandId === commandId);
  expect({ resumed, status: row?.status }).not.toEqual({ resumed: "c3", status: "queued" });
});
