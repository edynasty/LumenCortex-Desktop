# Binding Migration & `directAllowlist` Independent Validation (d532569)

- **审核候选**：Desktop `d532569eb19ff530e9d13af68ff0b1bf2ba48787` × Core `9ccc20075de0f07d472e2d250348a4cb66df616c`
- **独立门禁测试日志**：`bench/evidence/desktop-hb-s08-neon-remediation-review-20261202/logs/02-manifests-allowlist-wire-schema.log`

---

## 1. 三份契约清单与真实源码一致性（193 项）

| 清单文件 | 绑定数 | 与 `App` 真实方法差集 | 独立校验结论 |
|---|---:|---|---|
| `docs/desktop-2.0/host-integration/wails-binding-baseline.json` | **193** | `[]` | **PASS**（`TestHostBaselineWailsBindings` + `TestBridgeDeclaresExactlyTheBoundAppMethods` + `TestWireTypesMatchGoDTOs`） |
| `docs/desktop-2.0/host-integration/direct-allowlist.json` | **193** | `[]` | **PASS**（`TestHostDirectAllowlist` AST 全包类型检查通过） |
| `docs/desktop-2.0/host-integration/frontend-call-map.json` | **193** | `[]` | **PASS**（`HBS08-NEON-F05` 已修复，补全 `GetHealth` -> `app/hooks/useStorageHealth.ts`，且纳入 `TestHostBaselineManifestsListTheSameBindings` 强门禁） |

### 全量 193 绑定分类分布

| 分类 | 数量 | 归属阶段 / 边界说明 |
|---|---:|---|
| `MIGRATED_HOST` | **18** | 全部真实经 `hostclient` -> `host.Embedded` -> Core 1.2；零失败后回落旧 Runtime。 |
| `EMBEDDED_TRANSITION` | **4** | `OpenWorkspace`、`PickWorkspace`（生命周期 owner，HP-P2）；`ResumeRuntimeEvents`（仅非空时间线搜索词前置分流，`DT04-CR-13`）；`GetHealth`（只读存储健康，`DT04-CR-14`）。 |
| `BLOCKED` | **6** | `AcceptCheck`/`GetSessionChecks`（`DT04-CR-10`）、`GetSubagentTree`（`DT04-CR-03`）、`GetTaskState`（`DT04-CR-12`）、`Plugins`（`DT04-CR-04`）、`SessionReadWorkspaceFile`（`DT04-CR-05`）。 |
| `DEFERRED_P2` | **23** | 配置、凭据、模型目录、全局运行态等 HP-P2 范围。 |
| `DEFERRED_P3` | **53** | Hub 控制面（含 `ControlHub`）、任务编辑、Worktree 生命周期、上下文等 HP-P3 范围。 |
| `DEFERRED_P4` | **67** | LSP、DAP、Agent Debug、Notebook/Eval、终端等 HP-P4 范围。 |
| `DESKTOP_ONLY` | **8** | 纯桌面窗口/剪贴板/菜单/通知/停止订阅（`StopHubEvents`），零 Core 调用。 |
| `UNUSED` | **14** | 交叉核对 `frontend-call-map.json` 14/14 零生产调用方。 |

---

## 2. 本轮整改引入的 `directAllowlist` 增量审计（`255cba5..d532569`）

整改期间 `direct-allowlist.json` 仅有 **1 处生产绑定调用变更**，已逐行核查源码：
- **`ControlHub`（`DEFERRED_P3`，`internal/backend/hub.go:191-203`）**：新增 `hostCalls: ["(*hostclient.Client).Capability", "(*hostclient.Client).GetSessionRow"]`（保留原 `coreCalls: ["(*runtime.RunSupervisor).Command"]`）。实测源码确认：仅当 `command.Verb == lcx.HubVerbRetry` 时先调 `r.GetSession`（Host `session.rows.get`）判定顶层会话并前置拒绝 `retry_in_thread`，绝不在拒绝后回落 `RunSupervisor.Command`。
- 其余 6 个非 `MIGRATED_HOST` 含 `hostCalls` 绑定（`OpenWorkspace`、`PickWorkspace`、`CreateSessionWithRuntime`、`CreateSessionWithContext`、`PickContextFiles`、`PickContextDirectory`）均经核实与前轮一致，无新增未登记直连。

---

## 3. 已迁移 18 个 Binding 真实调用链抽查

本轮不依赖 manifest 自证，独立对关键已迁移绑定实施端到端源码 + 运行时负例调用链抽查：

| 抽查 Binding | 真实生产调用链 | Host API 1.2 方法 & Capability | 负例 / 旁路核查结论 |
|---|---|---|---|
| `StartAgent` / `ContinueAgent` | `useAgentActions.ts` -> `agent-pause-points.ts` -> `App.StartAgent`/`ContinueAgent` -> `start_intent.go` -> `hostclient.StartIntent` + `CommandReceipt` + `GetSessionRow` | `execution.startIntent` (`execution.intent.v1` + `Required: execution.intent.refusal.v1`), `execution.receipt`, `session.rows.get` | **PASS** — Debug (`cfg.Debug != nil`) 为调用前登记预派发（`P4_DEFERRED_DEBUG_START`）；普通路径撤权返回 `PERMISSION_DENIED` / `NOT_SUPPORTED`，0 请求零回落；3 类 `CodeInternal` 拒绝原因均完整透传 `*StartRefusal`。 |
| `UpdateSessionUI` | `useAgentActions.ts` / `useSessionMaintenanceActions.ts` -> `App.UpdateSessionUI` -> `session_rows.go` (`presentationMu`) -> `hostclient.PatchPresentation` + `GetSessionRow` | `session.presentation.patch` (`sessions.write.v1`), `session.rows.get` (`sessions.read.v1`) | **PASS** — `Delegation != nil` 调用前整包预派发（Core V12-01 P2）；普通路径 `RUN_HELD` 映射 `ErrArchiveActive`/`ErrRunHeld` 零写入、写/读权限分离不重发。 |
| `ReadWorkspaceFile` | `checkout-endpoint.ts` -> `App.ReadWorkspaceFile` -> `files.go:74-101` -> `hostclient.ReadFile` | `files.read` (`files.read.v1`) | **PASS** — 撤权返回 `FileRead{File: nil, Problem: FileRefused}`，零内容、零回落 Engine 读取。 |
| `DeleteSession` | `WorktreeCleanupDialog.tsx` -> `App.DeleteSession` -> `worktree.go` -> `hostclient.DeleteSession` | `session.delete` (`sessions.delete.v1`) | **PASS** — 撤权返回 `PERMISSION_DENIED`，会话与 Worktree 均未动，零回落 Engine 删除；对话框异步实例守卫防串目标。 |
| `ApproveWorkflowGate` | `useGateApprovals.ts` / `useAgentActions.ts` -> `workflow-gate.ts` -> `App.ApproveWorkflowGate` -> `workflow.go` -> `hostclient.ApproveWorkflowGate` | `workflow.approveGate` (`workflows.approve.v1`) | **PASS** — 撤权返回 `PERMISSION_DENIED`，零回落；严格绑定界面已展示 `WorkflowSummary`。 |
| `SaveToolPermissions` | `ToolPermissionsPanel.tsx` -> `App.SaveToolPermissions` -> `tool_permissions.go` -> `hostclient.UpdateToolPolicy` | `tools.policy.update` (`tools.policy.write.v1`) | **PASS** — 撤权返回 `PERMISSION_DENIED`，策略未改，零回落；前端三方集合 `rebasePermissions` 守住 CAS revision。 |
| `CancelSubtree` | `useAgentActions.ts` / `useThreadTasks.ts` / `useAgentHub.ts` -> `App.CancelSubtree` -> `tasks.go` -> `hostclient.PreviewStopSubtree` + `StopSubtree` | `execution.previewStopSubtree`, `execution.stopSubtree` (`execution.stop-subtree.v1`) | **PASS** — 3/3 前端入口均已消费 `StopOutcome`；撤权不中断运行，零回落。 |
| `GetEventsHistory` / `StartHubEvents` | `useTimelineEvents.ts` / `useHubStream.ts` -> `App` -> `host_events.go` -> `hostclient.EventsHistory` / `SubscribeEventsScoped` + `Tracker` | `events.history` (`events.session.history.v1`), `events.subscribeScoped` (`events.session.subscribe.scoped.v1`) | **PASS** — `EventsHistory` 新增 `knownEventSchemas` 拒绝超版本事件页；精确白名单无族前缀放行；搜索仅前置分流 `ResumeRuntimeEvents`，失败零互落。 |

---

## 4. 旧 Runtime 间接调用与静态扫描盲区人工复核

全仓仅含 2 个 Go 包（`.` 与 `internal/backend`），零 `init()` 函数。对 `host_allowlist_test.go` AST 遍历覆盖不到的全部函数字段与接口逐一人工复查（`grep` 见 Step 4 记录）：
- `startIntentHook`（`host_adapter.go:41`）、`rowReadHook`（`host_adapter.go:43`）、`presentationWriteHook`（`runtime.go:69`）、`providerHook`（`runtime.go:72`）：均仅用于单元测试，生产态恒为 `nil`。（注：`host_allowlist_test.go:10` 注释未补列 `providerHook`，已记入 `HBS08-NEON-R-F01`。）
- `eventKnown`（`runtime.go:54`）：仅指向纯 Desktop 谓词 `desktopKnowsEvent`。
- `openInFinder`（`files.go:239`）：仅调用 macOS `open`，与 Core 无关。
- `credentialStore`（`runtime.go:56`）：Core 凭据文件存储接口，用于 `providerFactory` 解析 `{secret:NAME}`，无锁只读（`HB-D09`）。

**结论**：**未发现任何未登记或通过间接调用绕过 `directAllowlist` 的旧 Runtime 旁路。**
