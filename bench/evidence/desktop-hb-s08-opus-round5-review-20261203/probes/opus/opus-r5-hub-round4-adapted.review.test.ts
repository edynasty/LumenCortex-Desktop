// Opus Round 5 adaptation of the Round 4 original hub-round4.review.test.ts (sha256 0f6e6bae...). Harness is
// byte-identical; only the NOT_SUPPORTED case is restated for the Round 5 interface, where a Host refusal reaches
// the page through the REAL bridge.eventsHistory as HostEventsHistoryError {code, retry} instead of a string.
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useAgentHub } from '../src/components/timeline/useAgentHub';
import { copy } from '../src/lib/i18n/app-copy';
import { useHubStream } from '../src/components/timeline/useHubStream';
import type { HubEventNotice } from '../src/lib/hub-types';
import type { HostEvent } from '../src/types';

const m = vi.hoisted(() => ({ hubView: vi.fn(), workerMessages: vi.fn(), startHubEvents: vi.fn(), stopHubEvents: vi.fn(), eventsHistory: vi.fn(), controlHub: vi.fn(), onHubEvent: vi.fn() }));
vi.mock('../src/lib/bridge', () => ({ bridge: m, onHubEvent: m.onHubEvent }));
const realBridge = await vi.importActual<typeof import('../src/lib/bridge')>('../src/lib/bridge');
const root = 'thread';
const event: HostEvent = { id: 'prior-steer', sessionId: root, cursor: 'c2', type: 'agent.steer.applied', schemaVersion: 1, reliability: 'durable', at: '2026-12-03T00:00:00Z' };
let notify: (n: HubEventNotice) => void;
const tick = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
function deliver(stream: number, seq: number, patch: Partial<HubEventNotice>) {
  notify({ stream, seq, sessionId: root, events: [], ...patch });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-03T12:00:00Z'));
  m.onHubEvent.mockImplementation((fn) => { notify = fn; return () => {}; });
  m.hubView.mockResolvedValue({ root, agents: [{ sessionId: root, runId: 'run-1', revision: 1 }], tasks: [], cursor: 1 });
  m.workerMessages.mockResolvedValue({ messages: [], cursor: 0, hasMore: false });
  m.startHubEvents.mockResolvedValue(1);
  m.stopHubEvents.mockResolvedValue(undefined);
  m.eventsHistory.mockResolvedValue({ events: [], hasMore: false });
  m.controlHub.mockResolvedValue({ status: 'accepted', verb: 'steer' });
});
afterEach(() => vi.useRealTimers());

function wailsHistory(answer: unknown) {
  // The Go method's JSON answer, read by the production bridge function (refusal -> typed error).
  (window as unknown as { go: unknown }).go = { main: { App: { GetEventsHistory: vi.fn().mockResolvedValue(answer) } } };
  m.eventsHistory.mockImplementation(realBridge.bridge.eventsHistory);
}

it('adapted: a structured Host NOT_SUPPORTED refusal (retry never) is terminal: one read, events lost', async () => {
  const { result } = renderHook(() => useAgentHub(root, copy.en, '/a', 1));
  await tick(0);
  act(() => deliver(1, 1, { opened: true, cursor: 'c1' }));
  await tick(200);
  wailsHistory({ events: [], hasMore: false, cursorSchema: 1, refusal: { code: 'NOT_SUPPORTED', retry: 'never', message: 'the operation or capability is not supported by this server' } });
  const before = m.eventsHistory.mock.calls.length;
  await tick(90_000);
  expect({ reads: m.eventsHistory.mock.calls.length - before, lost: result.current.eventsLost }).toEqual({ reads: 1, lost: true });
});

it('adapted control: a transient Host refusal (retry same_command) keeps the cursor and retries, not lost', async () => {
  const { result } = renderHook(() => useAgentHub(root, copy.en, '/a', 1));
  await tick(0);
  act(() => deliver(1, 1, { opened: true, cursor: 'c1' }));
  await tick(200);
  wailsHistory({ events: [], hasMore: false, cursorSchema: 1, refusal: { code: 'UNAVAILABLE', retry: 'same_command', message: 'NOT_SUPPORTED appears only in prose' } });
  const before = m.eventsHistory.mock.calls.length;
  await tick(36_000);
  const cursors = m.eventsHistory.mock.calls.slice(before).map(([, after]) => after);
  expect({ some: cursors.length > 1, allC1: cursors.every((c) => c === 'c1'), lost: result.current.eventsLost }).toEqual({ some: true, allC1: true, lost: false });
});
