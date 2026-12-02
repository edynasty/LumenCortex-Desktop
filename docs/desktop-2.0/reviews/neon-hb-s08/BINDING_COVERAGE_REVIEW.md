# Desktop HB-S08 Binding Coverage & `directAllowlist` Review

- **冻结 Desktop 候选**：`255cba5cc290209cf37c757feecffb7b1b5c0643`
- **核查基线文件**：
  - `docs/desktop-2.0/host-integration/direct-allowlist.json`（193 项）
  - `docs/desktop-2.0/host-integration/wails-binding-baseline.json`（193 项）
  - `docs/desktop-2.0/host-integration/frontend-call-map.json`（192 项 — **缺失 `GetHealth`，记入 `HBS08-NEON-F05`**）
  - `host_allowlist_test.go`（AST 静态调用图与分类强校验）

---

## 1. Wails 绑定全量分类盘点（193 项）

| 分类 | 数量 | 说明与核查结论 |
|---|---:|---|
| `MIGRATED_HOST` | **18** | 全部经 `hostclient` -> `host.Embedded` -> Core 1.2 路由；其中 3 个带登记的调用前 `transitionCalls` 预派发（均非失败回落），其余 15 个 `coreCalls=[]`。 |
| `EMBEDDED_TRANSITION` | **4** | `OpenWorkspace`、`PickWorkspace`（生命周期 owner，HP-P2 退役）；`ResumeRuntimeEvents`（仅非空搜索词前置路由，`DT04-CR-13`）；`GetHealth`（从 `GetState` 拆出的存储健康只读，`DT04-CR-14`）。 |
| `BLOCKED` | **6** | `AcceptCheck`、`GetSessionChecks`（`DT04-CR-10`）；`GetSubagentTree`（`DT04-CR-03`）；`GetTaskState`（`DT04-CR-12`）；`Plugins`（`DT04-CR-04`）；`SessionReadWorkspaceFile`（`DT04-CR-05`）。均有明确 Core 缺口登记，未伪装迁移。 |
| `DEFERRED_P2` | **23** | 明确后置至 HP-P2（如配置、凭据、模型、全局运行态等）。 |
| `DEFERRED_P3` | **53** | 明确后置至 HP-P3（如 Hub 控制面、任务编辑、Worktree 生命周期管理、上下文等）。 |
| `DEFERRED_P4` | **67** | 明确后置至 HP-P4（LSP、DAP、Agent Debug、Notebook/Eval、终端等）。 |
| `DESKTOP_ONLY` | **8** | 纯桌面窗口/剪贴板/菜单/通知/停止前端订阅（含 `StopHubEvents`），零 Core 调用。 |
| `UNUSED` | **14** | 零前端生产调用方（已通过脚本交叉核对 `frontend-call-map.json`，14/14 `callers=[]`）。 |
| **合计** | **193** | `direct-allowlist.json` 与 `wails-binding-baseline.json` 集合完全一致（差集为空）；`TestHostDirectAllowlist` 与 `TestHostBaselineWailsBindings` 独立复跑 PASS（`logs/02-allowlist-baseline-wire.log`）。 |

---

## 2. 全部 18 个 `MIGRATED_HOST` 绑定逐项真实性核查

| # | Wails 绑定 | 域 | Host API 1.2 方法 / `hostclient` 调用 | `coreCalls` / `transitionCalls` | 生产前端调用方 | 真实性 & 契约核查结果 |
|---|---|---|---|---|---|---|
| 1 | `ApproveWorkflowGate` | permissions | `workflow.approveGate` (`ApproveWorkflowGate`, `Capability`, `Session`) | 无 | `lib/workflow-gate.ts` | **PASS** — 真实 Host 路由，零回落，严格消费界面已展示摘要。 |
| 2 | `CancelSubtree` | execution | `execution.previewStopSubtree` + `execution.stopSubtree` (`PreviewStopSubtree`, `StopSubtree`, `Capability`, `Session`) | 无 | `app/hooks/useAgentActions.ts`, `app/hooks/useThreadTasks.ts`, `components/timeline/useAgentHub.ts` | **PARTIAL (`HBS08-NEON-F03`)** — Go 侧 Host 路由真实无回落；但前端 3 个调用方中 `useAgentHub.ts:277` 静默丢弃 `StopOutcome`。 |
| 3 | `ContinueAgent` | execution | `execution.startIntent` + `execution.receipt` + `session.rows.get` (`StartIntent`, `CommandReceipt`, `GetSessionRow`, `Handshake`, `Capability`, `Session`) | 预派发：`(*runtime.RunSupervisor).Start`, `(config.Effort).IsLevel`（仅 `cfg.Debug != nil`，`P4_DEFERRED_DEBUG_START`） | `lib/agent-pause-points.ts` | **FAIL (`HBS08-NEON-F01`)** — 普通路径真实走 Host 且无回落；但 `CodeInternal` 类 `StartRefusal` 原因在对账中被覆盖丢弃。 |
| 4 | `CreateSession` | session | `session.create` + `session.rows.get` (`CreateSession`, `GetSessionRow`, `Capability`, `Workspace`) | 无 | `app/hooks/debug-conversation.ts` | **PASS** — 真实 Host 路由，返回有界会话行。 |
| 5 | `DeleteSession` | session | `session.delete` (`DeleteSession`, `Capability`, `Session`) | 无 | `components/worktree/WorktreeCleanupDialog.tsx` | **PASS** — 真实 Host 路由，撤权/运行中/过期丢弃均拒绝且零回落。 |
| 6 | `GetEventsHistory` | events | `events.history` (`EventsHistory`, `Session`) | 无 | `components/timeline/useTimelineEvents.ts` | **PASS (Observation `HBS08-NEON-F06`)** — 真实 Host 分页历史；未校验首屏 `SchemaVersion` 且未透传 `Instance`/`Filter`/`CursorSchema`。 |
| 7 | `GetRuntimeEventDetails` | events | `events.detail` (`EventDetail`, `Capability`, `Session`) | 无 | `components/timeline/EventDetail.tsx` | **PASS** — 真实 Host 路由，忠实呈现 `Omitted`/`Unavailable`。 |
| 8 | `GetSession` | session | `session.rows.get` (`GetSessionRow`, `Capability`) | 无 | `app/hooks/useSessionRuntimeState.ts` | **PASS** — 真实 Host 路由，不伪造未知 runtime/usage。 |
| 9 | `GetState` | workspace | `workspace.describe` + `session.rows.list` + `workspace.activeRuns` (`DescribeWorkspace`, `ListSessionRows`, `ActiveRuns`, `Capability`, `Workspace`) | 无（存储健康已拆出至 `GetHealth`） | `App.tsx`, `useAgentActions.ts`, `useRuntimeEvents.ts`, `useSessionMaintenanceActions.ts`, `useWorkspaceController.ts` | **PASS** — 真实 Host 路由；返回规范化 `Workspace` 与非 null 数组。 |
| 10 | `GetToolPermissions` | permissions | `tools.policy.get` (`ToolPolicy`, `Capability`, `Workspace`) | 无 | `components/extensions/ToolPermissionsPanel.tsx` | **PASS** — 真实 Host 路由，暴露 revision 与 deny-only 列表。 |
| 11 | `GetWorkflowSummary` | task | `workflow.summary` (`WorkflowSummary`, `Capability`) | 无 | `app/hooks/useSessionRuntimeState.ts`, `components/sessions/useGateApprovals.ts` | **PASS** — 真实 Host 路由。 |
| 12 | `ListSessions` | session | `session.rows.list` (`ListSessionRows`, `Capability`, `Workspace`) | 无 | `components/sessions/useAllSessions.ts` | **PASS** — 真实 Host 令牌分页，失败页显式报错。 |
| 13 | `MessagePage` | session | `session.messages` (`Messages`, `Capability`, `Session`) | 无 | `app/hooks/useSessionRuntimeState.ts` | **PASS** — 经批准的 Embedded v1.0 过渡路径，真实走 Host，区分 `runtime_notice` 与字节裁剪。 |
| 14 | `ReadWorkspaceFile` | workspace | `files.read` (`ReadFile`, `Capability`, `Workspace`) | 无 | `components/ide/checkout-endpoint.ts` | **PASS** — 真实 Host 只读路径，保留 revision 与符号链接边界。 |
| 15 | `SaveToolPermissions` | permissions | `tools.policy.update` (`UpdateToolPolicy`, `Capability`, `Workspace`) | 无 | `components/extensions/ToolPermissionsPanel.tsx` | **PASS** — 真实 Host CAS 写入，无绕过/回落。 |
| 16 | `StartAgent` | execution | `execution.startIntent` + `execution.receipt` + `session.rows.get` (`StartIntent`, `CommandReceipt`, `GetSessionRow`, `Handshake`, `Capability`, `Session`) | 预派发：`(*runtime.RunSupervisor).Start`, `(config.Effort).IsLevel`（仅 `cfg.Debug != nil`，`P4_DEFERRED_DEBUG_START`） | `lib/agent-pause-points.ts` | **FAIL (`HBS08-NEON-F01`)** — 与 `ContinueAgent` 同根因：3 类 `CodeInternal` 拒绝原因被覆盖丢弃。 |
| 17 | `StartHubEvents` | events | `events.subscribeScoped` + `events.history` + `hostclient.Tracker` | 无 | `components/timeline/useHubStream.ts` | **PASS** — 真实 Host 作用域流与历史追赶，精确事件类型白名单。 |
| 18 | `UpdateSessionUI` | session | `session.presentation.patch` + `session.rows.get` (`PatchPresentation`, `GetSessionRow`, `Capability`, `Session`) | 预派发：`(*runtime.Engine).UpdateSessionUI`, `(*runtime.RunSupervisor).Active`（仅 `patch.Delegation != nil`，Core V12-01 P2） | `app/hooks/useAgentActions.ts`, `app/hooks/useSessionMaintenanceActions.ts` | **PASS (P3 `HBS08-NEON-F05`)** — 真实 Host 路由 + 同进程 `presentationMu`；`RUN_HELD` 未过 `pageError`（P3）。 |

---

## 3. 混合调用（非 `MIGRATED_HOST` 但含 `hostCalls`）核查

静态清单发现 6 个非 `MIGRATED_HOST` 绑定同时调用了 `hostclient`，经逐一人工源码核查：

1. `OpenWorkspace` / `PickWorkspace`（`EMBEDDED_TRANSITION`）：生命周期 owner，打开 Engine/Supervisor/Host 后调用 `r.State(ctx)`（Host 只读）返回初始工作区状态。**注意**：`OpenWorkspace` 本身未将 `r.workspace` 设为 Core 规范路径，构成 **`HBS08-NEON-F02`**。
2. `CreateSessionWithRuntime`（`DEFERRED_P3`）与 `CreateSessionWithContext`（`UNUSED`）：因 Host 尚无 `AttachWorktree` 与 `contextPaths` 元数据写入，经 Engine 创建后调用 `r.GetSession`（Host `session.rows.get`）返回统一会话行形状，无静默回落问题。
3. `PickContextFiles` / `PickContextDirectory`（`DEFERRED_P3`）：在文件对话框返回前读取 `r.State(ctx)` 获取工作区信息，随后用 `NormalizeContextPaths` 校验路径。**受 `HBS08-NEON-F02` 连带影响**：因为 `NormalizeContextPaths` 读取的是未规范化的 `r.workspace`。

---

## 4. `directAllowlist` 完整性与静态扫描边界审计

1. **未登记直连检查**：`TestHostDirectAllowlist` 在 `255cba5` + Core `9ccc2007` 上独立复跑 PASS（`logs/02-allowlist-baseline-wire.log`），确认不存在未登记的 `App` 绑定直连 Core。
2. **后台 goroutine 与 `init()` 排查**：核查整个 Desktop 仓库仅包含 2 个 Go 包（`.` 与 `internal/backend`），零 `init()` 函数；后台事件转发器（`app_runtime_events.go`）已明示归属生命周期 owner `OpenWorkspace`（HP-P2 退役），仅作唤醒与 live-only 事件转发。
3. **静态扫描器能力边界（`HBS08-NEON-F06`）**：`host_allowlist_test.go` 的 AST 图解析不展开函数类型结构体字段（如 `startIntentHook`、`presentationWriteHook`、`eventKnown`）、接口方法（仅 `credentialStore`）及多类型参数泛型调用（`*ast.IndexListExpr`）。本轮已逐一人工检查上述所有符号，确认 `255cba5` 中**不存在**通过间接调用绕过 allowlist 偷调 Engine/Supervisor 的行为。
4. **`frontend-call-map.json` 漂移（`HBS08-NEON-F05`）**：`frontend-call-map.json` 为 192 项，遗漏 `244eef7` 新增的 `GetHealth`（该绑定在 `frontend/src/app/hooks/useStorageHealth.ts` 中确有调用方），说明未在 `244eef7` 后重跑脚本刷新，也不在 `TestHostDirectAllowlist` 门禁范围内。
