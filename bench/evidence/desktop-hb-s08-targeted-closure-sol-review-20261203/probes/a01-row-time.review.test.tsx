import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { readWorkspace, useWorkspaceController } from '../src/app/hooks/useWorkspaceController';
import { useSessionRuntimeState } from '../src/app/hooks/useSessionRuntimeState';
import type { Session, WorkspaceState } from '../src/types';

const bridge = vi.hoisted(() => ({ state: vi.fn(), getSession: vi.fn(), configState: vi.fn(), missingDirectories: vi.fn(), messagePage: vi.fn(), workflowSummary: vi.fn(), subagentTree: vi.fn(), sessionCheckpoints: vi.fn() }));
vi.mock('../src/lib/bridge', () => ({ bridge }));
const noop = () => {};
const row = (status: string, updatedAt: string): Session => ({ id: 's1', goal: 'g', status, createdAt: '2026-01-01T00:00:00Z', updatedAt });
const earlier = row('interrupted', '2026-01-01T00:00:01.1231Z');
const later = row('running', '2026-01-01T00:00:01.1239Z');
const initial: WorkspaceState = { workspace: '/fixture', workspaceGeneration: 1, sessions: [row('running', '2026-01-01T00:00:00Z')], activeRuns: [{ sessionId: 's1', runId: 'r1', sessionEpoch: '1' }] };
const restarted: WorkspaceState = { ...initial, sessions: [later], activeRuns: [{ sessionId: 's1', runId: 'r2', sessionEpoch: '2' }] };

it.each([
  ['same millisecond', earlier],
  ['different millisecond (control)', row('interrupted', '2026-01-01T00:00:01.1229Z')],
])('late authoritative State does not get an older thread row overlaid: %s', async (_, oldRow) => {
  vi.resetAllMocks();
  localStorage.clear();
  bridge.state.mockResolvedValueOnce(initial);
  bridge.getSession.mockResolvedValue(initial.sessions[0]);
  bridge.configState.mockResolvedValue({});
  bridge.missingDirectories.mockResolvedValue([]);
  bridge.messagePage.mockResolvedValue({ messages: [] });
  bridge.workflowSummary.mockResolvedValue(null);
  bridge.subagentTree.mockResolvedValue([]);
  bridge.sessionCheckpoints.mockResolvedValue([]);
  const { result } = renderHook(() => {
    const ctrl = useWorkspaceController({ setError: noop });
    const thread = useSessionRuntimeState({ selectedSessionId: 's1', workspace: ctrl.state.workspace, workspaceGeneration: ctrl.state.workspaceGeneration, setWorkspaceState: ctrl.setState, setError: noop });
    return { ctrl, thread };
  });
  await waitFor(() => expect(result.current.ctrl.state).toEqual(initial));
  const incoming = Promise.withResolvers<WorkspaceState>();
  bridge.state.mockReturnValueOnce(incoming.promise);
  bridge.getSession.mockResolvedValue(oldRow);
  let read!: Promise<boolean>;
  await act(async () => {
    read = readWorkspace(result.current.ctrl.setState);
    await result.current.thread.refreshCurrent('s1');
  });
  expect(result.current.ctrl.state.sessions[0]).toEqual(oldRow);
  await act(async () => { incoming.resolve(restarted); expect(await read).toBe(true); });
  expect(result.current.ctrl.state.activeRuns.map((r) => r.runId)).toEqual(['r2']);
  expect(result.current.ctrl.state.sessions[0]).toEqual(later);
});
