# Desktop HB-S08 Consumer Contract & Architecture Review

- **冻结 Desktop 候选**：`255cba5cc290209cf37c757feecffb7b1b5c0643`（Tree `fa5dde6d2f9b637f8b3b632025b1179bbfd6281f`）
- **正式接受 Core 候选**：`9ccc20075de0f07d472e2d250348a4cb66df616c`（Tree `e593758203bd14fa50c567178dd4fd956f8f8f9b`，`HB_S08_CORE_CONSUMER_INDEPENDENT_PASS`）
- **覆盖审核领域**：A（架构边界与 Core 依赖）、C1–C5（Host API 1.2 核心能力与 V12-01）、D1–D4（HP-P1C 消费者安全与语义边界）、E（消息、任务结果、审批与策略）

---

## 领域 A：架构边界与 Core 依赖绑定

| 核查项 | 核查结论 | 代码与命令证据 |
|---|---|---|
| 单一 Owner（一 `Engine` + 一 `RunSupervisor` + 一 `host.Embedded`） | **PASS** | `internal/backend/runtime.go:162-196`、`internal/backend/host_adapter.go:24-48`：`OpenWorkspace` 创建唯一 `lcx.Open` -> `lcx.NewRunSupervisor` -> `openHostAdapter`（`host.NewEmbedded(engine, supervisor)` + `hostclient.Dial`），未构造第二套本地状态机或旁路执行器。 |
| 严格关闭顺序（Host -> Supervisor -> Engine） | **PASS** | `internal/backend/runtime.go:189-196, 200-220`：切换工作区与 `Runtime.Close()` 均先 `previousHost.close()`（关闭客户端与 `host.Embedded`，停止新接纳），再 `RunSupervisor.Close()`，最后 `Engine.Close()`。 |
| `go.mod` 无污染且本地 Core 解析准确 | **PASS** | `go.mod` 维持 `github.com/edynasty/LumenCortex v0.1.4`，零提交 `replace`。经 `LCX_CORE_SOURCE=.../wt/core-hb-s08-consumer-9ccc200 scripts/with-local-core.sh` 执行 `go list -m -json` 实证 `host`/`hostapi`/`hostclient`/`runtime` 均解析至 `9ccc2007` 目录，退出后 `git status --short` 保持零改动（`logs/01-candidate-and-hash-verification.log`）。 |
| Core 146 份契约源文件未被篡改 | **PASS** | 独立校验 `ACCEPTED_CONTRACT_SOURCE_SHA256SUMS` 146/146 OK，Core 工作树 `core_dirty=0`（`logs/01-candidate-and-hash-verification.log`）。 |
| Desktop 未自建第二套权限/运行时/生命周期权威 | **PARTIAL / 存在 F02 路径权威分裂** | Desktop 未自建第二套执行引擎或权限裁决器；**但是** `Runtime.OpenWorkspace`（`internal/backend/runtime.go:147,185`）将未解析的 `abs` 存入 `r.workspace`，而 Host 使用 Core 规范化后的 `handshake.Workspace.Path`，导致别名重指时 Desktop 本地配置/信任/上下文/Finder/终端与 Host 工作区发生权威分裂（见 **`HBS08-NEON-F02`**）。 |

---

## 领域 C：Host API 1.2 核心能力消费合规性

### C1. 会话行（`session.rows.list` / `session.rows.get`）— **PASS**

- **有界投影消费**：`internal/backend/session_rows.go:17-125` 完整消费 `hostapi.SessionRow`，无 raw `metadata` 读取、无私有表访问、无桌面侧自拼大状态对象。
- **未知 Usage 不伪造 0**：`session_rows.go:88-100` 仅在 `row.Usage != nil` 时构造 `*Usage`；`Usage == nil` 保持 `nil`（JSON `omitempty`），前端不把缺失用量显示为 `0`。
- **未知 Runtime 不伪造 `local`**：`session_rows.go:75-87` 与 `frontend/src/lib/session-runtime.ts`、`RuntimeIdentity.tsx` 将缺失/未知 `Runtime` 保持为 `unknown`（独立中性展示），**不**将其伪装成 `local`。
- **不从分支名/标题推断 checkout 路径**：`files.go:193-199`（`SessionCheckoutRoot`）在 `RuntimeWorktree` 缺少 Core 记录的 `Path` 时显式拒绝，不回退到项目根或根据分支/标题猜路径。
- **不把累计 Token 冒充上下文窗口**：`SessionRow.Usage` 仅映射 Core 的 `Input`/`Output`/`CacheRead`/`CacheWrite`/`Total`，`frontend/src/components/thread/ThreadSignals.tsx` 与 `session-row-view.ts` 不将其渲染为 Context Window 占用率。
- **分页与错误边界**：`ListSessions`（`session_rows.go:128-149`）透传 `limit` 与不透明 `pageToken`，返回 `SessionPage{Sessions, NextPageToken, HasMore}`；前端 `useAllSessions.ts` 按 `nextPageToken` 翻页，单页失败即报错停止，不把部分页冒充为完整列表。

### C2. 展示补丁（`session.presentation.patch`）— **PASS**（附 1 项 P3 UX 一致性记录）

- **omit vs clear 语义保真**：`session_rows.go:159-189` 使用指针字段 `*string`/`*bool`，仅当调用方传入对应指针时设置 `hostapi.PatchString{Set: true, Value: ...}` / `hostapi.PatchBool{Set: true, Value: ...}`；传入 `""` 清空标题与省略 `Title == nil` 严格区分。
- **运行中归档拒绝与零写入**：`session_rows.go:199-203`（Host 路径）与 `223-227`（Delegation Embedded 预派发路径）在运行中归档时均拒绝（Core 返回 `RUN_HELD`，零字段写入），`TestV12ArchiveOfARunningSessionWritesNothing` 在 `-race` 下通过。
  - *P3 非阻塞细节（`HBS08-NEON-F05`）*：Host 路径 `PatchPresentation` 遇 `RUN_HELD` 直接返回裸 `*hostapi.Error` 而未调用 `pageError(err)`，导致前端 `core-errors.json` 本地化文案未命中（仍能正确拒绝且零写入）。
- **写成功与读回权限分离**：`session_rows.go:205-213` 返回 `SessionPresentationResult{Written: true, Session: nil, ReadError: err.Error()}`，绝不因 `sessions.read.v1` 失败而重发 Patch。本轮独立实测确认（`logs/05-independent-reproducers.log`: `Written=true Session=<nil> ReadError="PERMISSION_DENIED: capability sessions.read.v1 is not granted"`）。
- **非空 Delegation 不静默剥离**：`session_rows.go:159-165` 在任何 Host 调用前检测 `patch.Delegation != nil`，整包走登记的 Embedded 预派发路径（`updateSessionUIEmbedded`），不在 Host 路径静默丢弃 `Delegation` 字段。

### C3. Core V12-01 消费者侧责任 — **PASS（边界清晰、无过度宣称）**

- **同进程写互斥覆盖全部 Desktop 写路径**：全文审计 Desktop Go 源码确认，`Runtime.UpdateSessionUI`（`internal/backend/session_rows.go:154-240`）是 Desktop 侧唯一修改会话 UI 元数据（`title`/`pinned`/`archived`/`delegation`）的入口，且 `r.presentationMu.Lock()` 在整次 Patch（含 Host 路径和 Delegation Embedded 预派发路径）期间持有。
- **红/绿并发实证**：提交包保留去掉 `presentationMu` 的红日志（`11-v12-red-without-presentationMu.log`），本轮独立 `-race` 复跑 `TestV12PresentationPatchesNeverLandInsideADelegationWrite` 7 个子用例全部通过（`logs/03-hbs08-and-host-race.log`）。
- **边界诚实性**：Desktop 文档（`DT04_IMPLEMENTATION_RECORD.md` §4.15）与代码注释（`session_rows.go:154`）均明确声明 `presentationMu` 仅保护单进程 Desktop 并发写入，**未**将其冒充为 Core 侧跨进程/多写者原子更新修复（后者仍属 Core P2 职责）。

### C4. 启动意图与结构化拒绝（`execution.startIntent` + `CapStartRefusals`）— **FAIL（存在 P1 阻塞缺陷 `HBS08-NEON-F01`）**

- **已验证正确的部分**：
  - 每次用户 Start/Continue 通过 `startIntentRequest` 构造请求，显式携带 `RequiredCapabilities: []string{hostapi.CapStartRefusals}`（`start_intent.go:145`），且在调用前通过 `h.supported(...)` 校验能力。
  - `StartAgent` 在 `execution.intent.v1` 撤权时返回 `PERMISSION_DENIED`、`execution.intent.refusal.v1` 撤权时返回 `NOT_SUPPORTED`，且均 **0 次模型请求、0 回落**到 `RunSupervisor`（本轮实测 `logs/05-independent-reproducers.log`）。
  - `Temperature != nil` 与负值 `Limits` 在 `startIntentRequest`（L113–L133）本地前置拒绝（`ErrStartOptionUnsupported`），不静默丢弃。（注：`DT04_IMPLEMENTATION_RECORD.md` L233 误写为"由 Core 拒绝"，属文档表述失实，记入 `HBS08-NEON-F05`。）
  - `Debug != nil` 在任何 Host 调用前走登记的 `P4_DEFERRED_DEBUG_START` 预派发（`start_intent.go:94-96`），Host 路径失败绝不回落至 Embedded Debug 路径。
  - 前端 `start-refusals.json` 与 Go `knownStartRefusals` 通过 `TestFrontendStartRefusalsMatchTheBridge` 保持 10 个原因严格同步；不靠解析 Core 自由英文文案猜原因。
- **确认阻塞缺陷（`HBS08-NEON-F01`）**：
  - Core `9ccc2007`（`host/start_refusals.go:39-48`、`hostapi/errors.go:126`）将 10 个 `StartRefusalReason` 中的 3 个关键原因——`credential_missing`、`invalid_configuration`、`retired_configuration`——置于 `CodeInternal`（默认 `Retry: RetryAfterReconcile`）之下。Core `host/handlers.go:390-391` 在 `StartIntent` 响应错误上附加了 `StartRefusalDetails{Reason: ...}`，但 `host/handlers.go:413` 的 `receipt()` 对 `PhaseRejected` 返回的是不含 `Details` 的裸 `e.err`。
  - Desktop `internal/backend/start_intent.go:174-191` 收到 `StartIntent` 错误后，因 `needsReconcile(err)` 对 `e.Retry == hostapi.RetryAfterReconcile` 返回 `true`，直接调用 `h.client.CommandReceipt(...)` **并覆盖原 `err`**，随后进入 `receipt.Phase == PhaseRejected` 分支将裸 `receipt.Error`（`Details == nil`）传入 `startError(...)`，**把全部 3 个 `CodeInternal` 拒绝原因彻底丢弃为 `"INTERNAL: an internal error occurred"`**！
  - 结果：当用户遇到缺失 Keychain 凭据（`{secret:...}`）、无效配置文件或废弃的 `subagentModel` 时，前端 `start-refusal.ts` 和 `error-recovery.ts`（`provider` 设置跳转、`migrate` 一键迁移）**全部失效**。本轮已在真实 Core `9ccc2007` 上对全部 3 个原因 100% 复现（详见 `logs/05-independent-reproducers.log` 及 `FINDINGS.md`）。

### C5. 命令回执与幂等对账（`execution.receipt`）— **PASS**

- **单意图单命令 ID**：`startIntentRequest`（`start_intent.go:135`）生成 128-bit 随机 `desktop-start-<hex>`，与握手 `CommandNamespace` 绑定；绝不在答复丢失或 `after_reconcile` 后换新 `CommandID` 重发。
- **丢失答复对账与 `StartOutcomeUnknown`**：`start_intent.go:175-194` 在答复丢失时仅用原 `(Scope, CommandNamespace, CommandID)` 查询 `CommandReceipt`；若 Core 已接纳则恢复 `RunID`/`Phase`（1 次模型请求）；若请求未到达 Core 导致回执不可读，返回 `*StartOutcomeUnknown`，前端 `useAgentActions.ts` 重新读取状态而不冒充成功或自动重发。
- **启动后读回独立**：`start_intent.go:199-205` 在 `StartIntent` 接纳后若 `sessionRow` 失败，保留 `RunID`/`Phase` 并填 `ReadError`，绝不重发 Start（本轮实测 `logs/05-independent-reproducers.log`：`RunID=... Phase=admitted Session=<nil> ReadError="PERMISSION_DENIED..." requests=1`）。
- **独立 `-race` 验证**：本轮在干净 `255cba5` 上独立运行 `TestStartLostAnswerReconcilesFromTheReceipt` `-race` PASS（`logs/03-hbs08-and-host-race.log`），补齐了提交证据包缺失的绿日志（缺日志事实本身记为 `HBS08-NEON-F04`）。

---

## 领域 D：HP-P1C 受影响安全与语义边界（消费者侧）

### D1. Delete（`session.delete`）— **PASS**

- `internal/backend/worktree.go` 经 `hostclient.DeleteSession` 执行删除：
  - 撤权返回 `PERMISSION_DENIED`，会话与 Worktree 均未动，零回落至 Engine；
  - 运行中会话映射 `RUN_HELD` -> `WorktreeRefusalRunHeld`（不中断运行）；
  - 租约冲突映射 `LEASE_CONFLICT` -> `busy`；
  - 脏 Worktree 或过期检查映射 `PRECONDITION_FAILED` -> 通用拒绝 `refused`（不冒充具体原因），前端 `WorktreeCleanupDialog.tsx` 重新调用 `InspectSessionWorktree` 并以新状态约束后续丢弃确认；
  - 已删除再删返回 Core `NOT_FOUND`；
  - `cleanup_pending` 或内部失败保持保守错误，绝不显示删除成功。
- Active Job Guard 与 `cleanup_pending` 崩溃恢复边界诚实继承 Core `9ccc2007` 证据，无虚构断言。

### D2. Canonical Workspace — **FAIL（存在 P1 阻塞缺陷 `HBS08-NEON-F02`）**

- Host 侧调用（`State`、`CreateSession`、`GetToolPermissions` 等）通过 `host.Embedded` 保持在打开时绑定的规范目录。
- **确认阻塞缺陷（`HBS08-NEON-F02`）**：`Runtime.OpenWorkspace`（`internal/backend/runtime.go:147,185`）将未解析的 `abs`（符号链接别名本身）存入 `r.workspace`，而未采用 Core 握手返回的规范路径 `nextHost.client.Handshake().Workspace.Path`。
  - **别名重指越界实测结果**（`logs/05-independent-reproducers.log`）：打开 `alias -> dirA` 后将 `alias` 重指至 `dirB` 时：
    1. `r.ConfigState()` 返回 `Workspace = dirB`（读取了未打开项目的 `lumencortex.json`）；
    2. `r.TrustWorkspace(digest)` 将 **`dirB`** 写入全局 `trustedWorkspaces`（`trustedContainsDirB=true, trustedContainsDirA=false`），相当于在用户以为信任 `dirA` 时错误授予了 `dirB` 信任；
    3. `r.NormalizeContextPaths` 拒绝当前打开项目 `dirA/a-only.txt`（`context path escapes workspace`），却合法接受外部目录 `dirB/b-only.txt`；
    4. `r.RevealInFinder("same.txt")` 通过 `dirA` 列表检查后，将 `alias/same.txt` 传给 macOS `open -R`，实际解析打开 **`dirB/same.txt`**；
    5. `App.TerminalStart`（`app_inspector.go:45-56`）与 `SessionTerminalStart`（local 会话，`files.go:201`）基于 `r.WorkspacePath()` 在 `dirB` 打开终端；
    6. **WS-01 幂等重开误杀终端**：通过 `alias` 打开 `canonical` 后，`App.OpenWorkspace(alias)` 比较 `state.Workspace`（`canonical`）`!= previous`（`alias`）恒成立，触发 `a.terminals.CloseAll()` 杀死已打开的终端（实测 `unknown terminal: term-1`）。

### D3. Stop（`execution.previewStopSubtree` / `execution.stopSubtree`）— **PARTIAL / 存在 P2 阻塞缺陷 `HBS08-NEON-F03`**

- **后端映射合规**：`internal/backend/tasks.go` 经 Host 两段式 `PreviewStopSubtree` + `StopSubtree` 将全部目标状态严格归类为 `StopOutcome{requested, elsewhere, changed, unknown, truncated}`（`active_here` 残余与未知值归 `unknown`，截断单独标记 `truncated`，不把任何项冒充为已停止）。
- **部分前端入口合规**：`useAgentActions.ts`（线程工具栏 Stop，于 `9beb792` 修复）与 `useThreadTasks.ts` 均经 `stopOutcomeNotice` 渲染信息/危险提示且不本地标 `interrupted`。
- **确认阻塞缺陷（`HBS08-NEON-F03`）**：`CancelSubtree` 的第 3 个生产前端调用入口——`frontend/src/components/timeline/useAgentHub.ts:277`（`cancelWorker: (sessionId) => act(() => bridge.cancelSubtree(sessionId))`，绑定在 `TimelineView.tsx:120` -> `TaskDetail.tsx:53`）——直接经 `act(...)` **丢弃 `StopOutcome` 返回值并清空 `error`/`notice`**；且 `TaskDetail.tsx` 与 `TimelineView.tsx` 均未在该详情面板渲染 `hub.notice`。当工作进程在外部运行（`elsewhere`）、状态变化（`changed`）、未知（`unknown`）或截断（`truncated`）时，用户完全看不到任何提示或错误（已于 `logs/05-independent-reproducers.log` 实测复现）。

### D4. Scoped Stream / History 与精确事件消费（`events.subscribeScoped` / `events.history` / `events.detail`）— **PASS**（附 P3 Observation）

- **精确事件类型白名单（无族前缀放行）**：`internal/backend/host_events.go` 定义 `desktopReviewedPublishedEvents`（82 项，经 `TestDesktopKnowsExactReviewedEventTypes` 钉住与 `hostapi.EventClasses()` 集合完全相等）与 `desktopReviewedUnpublishedEvents`（54 项 Core `9ccc2007` 实发未发布类型）；同族未审阅类型（如 `session.frobnicated`）交由 Core `hostclient.Tracker` 触发 `ActionResync`，已用红/绿测试验证。
- **后端已处理游标 vs 前端已应用游标**：`frontend/src/components/timeline/useHubStream.ts` 通过 `beginRead()` / `viewRead()` 严格区分后端投递游标 `taken` 与 UI 视图读取完成后的 `applied`，并在读取失败、apply 异常、`seq` 缺口、`resync`、`cursor_reset`、旧流迟到通知、切换会话与卸载场景均表现正确（10/10 Vitest PASS）。
- **搜索边界**：`useTimelineEvents.ts` 仅在非空搜索词时前置路由至登记的 `EMBEDDED_TRANSITION`（`ResumeRuntimeEvents`）；Host 历史读取失败不回落到搜索，搜索失败不回落到 Host 历史。
- **P3 非阻塞 Observation（`HBS08-NEON-F06`）**：`GetEventsHistory`（`host_events.go:73-88`）未转发 `Instance`/`Filter`/`CursorSchema` 且首屏不校验 `ev.SchemaVersion <= hostapi.SupportedEventSchema`；`useAgentHub.ts:135-150` 断流态单次 `hubView` 失败会令自动轮询停止直至手动刷新。

---

## 领域 E：消息、任务结果、审批与策略消费 — **PASS**

| 子项 | 核查结论 | 核查依据 |
|---|---|---|
| 消息分页与运行时通知区分 | **PASS** | `internal/backend/messages.go` 走 Host v1.0 `session.messages`（属于本轮批准的 Embedded 过渡路径，**未**冒充完整的 `session.messageViews`），保留 `origin=runtime_notice` 与用户消息的显式区分（`MessageItem.tsx` 不将 `runtime_notice` 当用户发言渲染）；支持游标与按字节截断分页（`TestHostMessagePageTrimmedByBytesPagesEveryRowOnce` PASS）；`ContentOmitted`/`ContentBytes`/`Withheld` 均如实暴露给 UI，绝不把截断/省略内容当全文。 |
| 任务结果只读语义 | **PASS** | `frontend/src/lib/execution-tasks.ts`、`MessageItem.tsx` 识别 `runtime_notice` + 标头及 `task_result` 形态；消息读取路径不触发任何 ACK 副作用。 |
| Workflow Gate 审批绑定（`APR-01`） | **PASS** | `internal/backend/workflow.go` 与 `frontend/src/lib/workflow-gate.ts` 经 Host `workflow.summary` / `workflow.approveGate` 执行；`ApproveWorkflowGate` 直接消费用户界面显示的 `shown WorkflowSummary`（`revision`/`gateId`/`step`），绝不在审批时静默重读并替换目标；未知门或旧 revision 遭 Core 拒绝且无状态变化。 |
| Tool Policy 原子写入与拒绝语义（`PERM-01/02`） | **PASS** | `internal/backend/tool_permissions.go` 与 `ToolPermissionsPanel.tsx` 走 Host `tools.policy.get` / `tools.policy.update`，严格基于 revision CAS 更新、保持 deny-only 语义、透传 `legacyChanged` 冲突提示、在撤权或拒绝时零绕过、零回落 Engine 直写。 |
