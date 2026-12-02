# Desktop HB-S08 Independent Review Findings Ledger (Gemini Neon XHigh)

- **编号前缀**：`HBS08-NEON-F01` 起连续编号
- **冻结审核候选**：Desktop `255cba5cc290209cf37c757feecffb7b1b5c0643`（Tree `fa5dde6d2f9b637f8b3b632025b1179bbfd6281f`）against Core `9ccc20075de0f07d472e2d250348a4cb66df616c`（`HB_S08_CORE_CONSUMER_INDEPENDENT_PASS`）
- **独立证明日志目录**：`/Users/tangxingpeng/IdeaProjects/me/LumenCortex/bench/evidence/desktop-hb-s08-neon-independent-review-20261202/logs/`

---

## 分类总览

| ID | 性质分类 | 严重程度 | 是否阻塞 HB-S08 | 责任归属 | 简述 |
|---|---|---|---|---|---|
| `HBS08-NEON-F01` | **已确认缺陷** | **P1** | **是** | Desktop | `StartAgent`/`ContinueAgent` 对账逻辑覆盖原错误，丢失全部 3 类 `CodeInternal` `StartRefusal` 原因（`credential_missing` / `invalid_configuration` / `retired_configuration`） |
| `HBS08-NEON-F02` | **已确认缺陷** | **P1** | **是** | Desktop | `Runtime.OpenWorkspace` 存储未规范化别名路径 `abs`，导致别名重指后跨项目信任/配置/上下文/Finder/终端漂移，且 WS-01 幂等重开误杀活跃终端 |
| `HBS08-NEON-F03` | **已确认缺陷** | **P2** | **是** | Desktop | Timeline `useAgentHub.ts:277` 的 `cancelWorker` 静默丢弃 `StopOutcome` 并清空 `notice`/`error`，且 `TaskDetail.tsx` 不渲染 `hub.notice` |
| `HBS08-NEON-F04` | **证据不足** | **P2** | **是** | Desktop | `255cba5` 缺失 `start_reconcile_test.go` 绿日志与 `home.spec.ts` `5/5` 原始日志；`1d3a1dd` 日志 `dirty=1` 无 `git status`；`TAB-01` 未跑真实 Core 运行探针却宣称“运行继续” |
| `HBS08-NEON-F05` | **已确认缺陷 / 文档漂移** | P3 | 否 | Desktop | `frontend-call-map.json` 缺 `GetHealth`（192 vs 193）；`DT04_IMPLEMENTATION_RECORD.md` 误称 `temperature` 由 Core 拒绝；`UpdateSessionUI` 的 `RUN_HELD` 未过 `pageError` |
| `HBS08-NEON-F06` | **非阻塞 Observation** | P3（Observation） | 否 | Desktop | AST 扫描未跟踪函数结构体字段/接口/多泛型参数（已人工核实无旁路）；`GetEventsHistory` 未透传 `Instance`/`Filter`/`CursorSchema` 且首屏不验 `SchemaVersion`；`useAgentHub` 单次读失败停轮询；`execution-capability.ts` 永久缓存待 HP-P4 清理 |

---

## 详细 Finding 条目

### `HBS08-NEON-F01` — `StartAgent` / `ContinueAgent` 对账路径覆盖丢弃全部 3 类 `CodeInternal` `StartRefusal` 原因（已确认缺陷）

- **严重程度**：P1
- **精确 Commit**：`255cba5cc290209cf37c757feecffb7b1b5c0643`（引入于 `244eef7`）
- **文件与函数**：
  - `internal/backend/start_intent.go`：`(*hostAdapter).start`（L164–L206）、`needsReconcile`（L210–L213）、`startError`（L219–L249）
  - 下游受影响前端：`frontend/src/lib/start-refusal.ts`、`frontend/src/lib/error-recovery.ts`（L8–L10）、`frontend/src/lib/start-refusals.json`
  - 关联只读 Core 契约参考：`wt/core-hb-s08-consumer-9ccc200/host/start_refusals.go`（L39–L48）、`host/handlers.go`（L371–L415）、`hostapi/errors.go`（L126）
- **违反的契约或冻结不变量**：
  - Host API 1.2 `execution.intent.refusal.v1`（`DT04-CR-09` / 审核领域 C4）：Desktop 申请 `RequiredCapabilities: [CapStartRefusals]` 后，必须忠实消费 Core 返回的全部 10 个结构化 `StartRefusalReason`，不得在适配层静默丢弃拒绝详情导致前端退化为不可恢复的通用内部错误。
- **实际证据**：
  - 代码根因：Core `9ccc2007` 将 `credential_missing`、`invalid_configuration`、`retired_configuration` 归类于 `hostapi.CodeInternal`（默认 `Retry: RetryAfterReconcile`），并在 `startHost` 返回错误时附加 `StartRefusalDetails{Reason: ...}`（`host/handlers.go:390-391`），而 `receipt()` 返回的 `PhaseRejected` 携带不含 `Details` 的裸 `e.err`（`host/handlers.go:413`）。Desktop `start_intent.go:174-190` 收到 `StartIntent` 返回的错误后，因 `needsReconcile(err)` 检查 `e.Retry == hostapi.RetryAfterReconcile` 返回 `true`，随后调用 `h.client.CommandReceipt(...)` 并**直接用新错误覆盖 `err`**，继而对 `receipt.Error`（`Details == nil`）调用 `startError(receipt.Error)`，丢弃全部 `StartRefusalDetails`。
  - 现有测试盲区：`internal/backend/models_test.go:164,185` 仅测了未设置的 `{env:LCX_REJECT_UNSET}`（Core `9ccc2007` 未归类该情形），从未用真实 Core 测过 `{secret:...}`、`config.ErrInvalidConfig` 或 `config.ErrSubagentModelRetired`。
  - 独立实测复现（`logs/05-independent-reproducers.log` L6–L31，`TestNeonProof_F01_CodeInternalStartRefusalReasonsDiscarded`）：
    - `credential_missing`（`{secret:NEON_MISSING_SECRET}`）：Core 直调返回 `code=INTERNAL retry=after_reconcile details={"reason":"credential_missing"}`；Desktop `StartAgent` 返回 `type=*hostapi.Error err="INTERNAL: an internal error occurred" isStartRefusal=false`。
    - `invalid_configuration`（非法 `package`）：Core 直调返回 `details={"reason":"invalid_configuration"}`；Desktop `StartAgent` 返回 `err="INTERNAL: an internal error occurred" isStartRefusal=false`。
    - `retired_configuration`（废弃 `subagentModel`）：Core 直调返回 `details={"reason":"retired_configuration"}`；Desktop `StartAgent` 返回 `err="INTERNAL: an internal error occurred" isStartRefusal=false`。
    - 对照组 `unknown_model`（`code=INVALID_ARGUMENT retry=never`）：Desktop `StartAgent` 正确返回 `*backend.StartRefusal("unknown_model")`。
- **触发条件**：任意用户触发 `StartAgent` 或 `ContinueAgent` 时遇到以下 3 种高频真实场景之一：① 模型配置引用了未写入 Keychain 的 `{secret:NAME}`；② 配置文件存在非法字段/无效 provider package（`ErrInvalidConfig`）；③ 配置文件仍含已退役的 `subagentModel`（`ErrSubagentModelRetired`）。
- **用户影响**：Host API 1.2 新增的 10 个结构化拒绝原因中有 3 个核心配置/凭据原因在真实 Core 上 100% 不可达；界面无法展示本地化中文/英文故障说明（`errStartCredentialMissing`、`errStartInvalidConfig`、`errSubagentModelRetired`），且 `error-recovery.ts` 提供的“打开 Provider 设置”与“`subagentModel` 一键迁移”修复入口彻底失效，用户仅看到无上下文的 `INTERNAL: an internal error occurred`。
- **推荐修复**：在 `(*hostAdapter).start` 中保留原始 `StartIntent` 错误（如 `startErr`）而不被 `CommandReceipt` 覆盖；仍按 `RetryAfterReconcile` 查询 `CommandReceipt` 确认是否接纳；当 `receipt.Phase == hostapi.PhaseRejected` 证实未接纳且 `receipt.Error` 不带 `Details`、同时 `startErr` 为同错误码的 `*hostapi.Error` 且携带 `Details` 时，将 `startErr` 传入 `startError(...)`。无需修改 Core `9ccc2007`。
- **验收方式**：在真实 Core `9ccc2007` 上新增并运行 `StartAgent`/`ContinueAgent` 针对 `{secret:...}`、`ErrInvalidConfig`、`ErrSubagentModelRetired` 的红/绿 Go 回归测试（均须返回对应 `*StartRefusal` 且零模型请求），同时确保原有 `TestStartLostAnswerReconcilesFromTheReceipt` 与 `TestRejectedStartsReportCoreSentinelsAndLeaveTheSessionUnpinned` 在 `-race` 下全通过。
- **是否阻塞 HB-S08**：**是（BLOCKER）** — 破坏 Host API 1.2 `CapStartRefusals`（`DT04-CR-09`）30% 契约原因及前端恢复闭环。
- **Desktop 或 Core 责任归属**：**Desktop**（Core `9ccc2007` 契约已冻结接受且在 `StartIntent` 上正确返回了 `StartRefusalDetails`；问题出在 Desktop 对账分支丢弃原错误）。

---

### `HBS08-NEON-F02` — `Runtime.OpenWorkspace` 持久化未规范化别名路径导致别名重指跨项目越界及 WS-01 误杀终端（已确认缺陷）

- **严重程度**：P1
- **精确 Commit**：`255cba5cc290209cf37c757feecffb7b1b5c0643`
- **文件与函数**：
  - 根因：`internal/backend/runtime.go`：`(*Runtime).OpenWorkspace`（L147 `abs, err := filepath.Abs(path)`、L185 `r.workspace = abs`）
  - 受波及消费点：
    - `internal/backend/config.go`：`ConfigState`（L141）、`TrustWorkspace`（L199–L224）、`SaveConcurrency`（L230）、`scopePath`（L263–L268）
    - `internal/backend/context.go`：`NormalizeContextPaths`（L63–L68）、`createSessionWithContext`（L86）
    - `internal/backend/files.go`：`WorkspacePath`（L158–L162）、`RevealInFinder`（L168–L174, L234）、`SessionCheckoutRoot`（L201）
    - `app_inspector.go`：`TerminalStart`（L44–L69）
    - `app.go`：`(*App).OpenWorkspace`（L116–L133，比较 `state.Workspace != previous`）
- **违反的契约或冻结不变量**：
  - HP-P1C Canonical Workspace 消费者安全边界（审核领域 D2）：工作区经别名（符号链接）打开后，整个已打开工作区会话必须绑定至打开时刻的唯一规范目录，别名重指不得令 Desktop 侧配置、信任、文件或终端操作静默漂移至其他项目目录。
  - HB-S08 冻结场景 `WS-01`：经符号链接打开规范项目后，通过别名或规范路径幂等重开同一项目不得产生跨项目切换副作用（如无故销毁当前工作区活跃终端）。
- **实际证据**：
  - 代码根因：`OpenWorkspace` 虽通过 `lcx.Open` 与 `openHostAdapter` 在 Core 侧建立了规范路径绑定，但 L185 仍把未经过 `EvalSymlinks` / 非 Core 握手的 `abs` 赋给 `r.workspace`。而 `GetState`（Host `workspace.describe`）返回规范路径 `dirA`，造成 `state.Workspace`（`dirA`）与 `r.WorkspacePath()`（`alias`）长期分裂。
  - 现有测试盲区：`TestDesktopWorkspaceAliasRetargetKeepsTheBinding`（`host_p1c_consumer_test.go:54-116`）仅测了 Host 路径（`State`/`CreateSession`/`ToolPermissions`），未测任何依赖 `r.workspace` 的 Desktop 路径；`TestHBS08_WS01_AliasOpensTheCanonicalProjectIdempotently` 未在重开前打开终端。
  - 独立实测复现（`logs/05-independent-reproducers.log` L32–L55）：
    - `TestNeonProof_F02_AliasRetargetAndWorkspacePathDrift`：打开 `alias -> dirA` 后重指 `alias -> dirB`，Host `state.Workspace` 保持 `dirA`，但：
      1. `r.ConfigState().Workspace` 变为 **`dirB`**；
      2. `r.TrustWorkspace(digest)` 将 **`dirB`** 写入全局 `trustedWorkspaces`（`trustedContainsDirB=true trustedContainsDirA=false`）；
      3. `r.NormalizeContextPaths` 拒绝当前项目文件 `dirA/a-only.txt`（`context path escapes workspace`），反而接纳外部目录 `dirB/b-only.txt`（`norm=[b-only.txt] err=<nil>`）；
      4. `r.RevealInFinder("same.txt")` 校验通过 `dirA` 列表后向 `openInFinder` 传入 `project-alias/same.txt`，实际解析为 **`dirB/same.txt`**。
    - `TestNeonProof_F02_WS01_IdempotentAliasReopenClosesOpenTerminal`：通过 `alias` 打开 `canonical`，启动终端 `term-1`，再次调用 `app.OpenWorkspace(alias)` 幂等重开同一规范项目后，因 `previous (alias) != state.Workspace (canonical)` 触发 `a.terminals.CloseAll()`，实测 `TerminalResize(term-1)` 失败报 **`unknown terminal: term-1`**。
- **触发条件**：① 用户通过符号链接路径（常见于 macOS `/var` -> `/private/var`、项目快捷链接或切换当前工作目录链接）打开工作区后，该链接在打开期间被重定向至另一目录；② 用户通过符号链接打开项目并开启集成终端后，再次通过同一路径或规范路径重新打开该项目。
- **用户影响**：高危安全与隔离缺陷——在用户以为仍在操作项目 A 时，点击“信任当前工作区”会错误信任未审计的项目 B；读写工作区配置会修改项目 B 的 `lumencortex.json`；上下文附件会拒绝项目 A 合法文件并注入项目 B 文件；Finder 揭示和新建终端都会落到项目 B；且正常幂等重开别名项目时会无故杀掉用户正在使用的终端进程。
- **推荐修复**：在 `internal/backend/runtime.go:185` 中将 `r.workspace` 设为 Core 握手返回的权威规范路径（`nextHost.client.Handshake().Workspace.Path`），保持 Desktop 内部工作区路径与 Core `workspace.describe` 单一权威完全一致。
- **验收方式**：在 `host_p1c_consumer_test.go` 与 `host_hbs08_scenarios_test.go` 增补红/绿回归测试，验证别名打开后 `WorkspacePath() == state.Workspace`、别名重指后 `ConfigState`/`TrustWorkspace`/`NormalizeContextPaths`/`RevealInFinder`/`TerminalStart` 全部坚守原目录 `dirA`，且 WS-01 别名幂等重开保留活跃终端。
- **是否阻塞 HB-S08**：**是（BLOCKER）** — 直接违反 HP-P1C Canonical Workspace 安全边界（D2）及 WS-01 冻结场景。
- **Desktop 或 Core 责任归属**：**Desktop**（Core `9ccc2007` 已正确提供规范 `Handshake().Workspace.Path` 与 `workspace.describe`，问题完全在 Desktop `runtime.go:185`）。

---

### `HBS08-NEON-F03` — Timeline 面板 `useAgentHub.cancelWorker` 静默丢弃 `StopOutcome`（已确认缺陷）

- **严重程度**：P2
- **精确 Commit**：`255cba5cc290209cf37c757feecffb7b1b5c0643`（`f50e948` 迁移 `CancelSubtree` 后未适配、`9beb792` 修复线程工具栏 Stop 时遗漏）
- **文件与函数**：
  - `frontend/src/components/timeline/useAgentHub.ts`：`act`（L253–L266）、`cancelWorker`（L277：`cancelWorker: (sessionId: string) => act(() => bridge.cancelSubtree(sessionId))`）
  - `frontend/src/components/timeline/TimelineView.tsx`（L114–L123，向 `TaskDetail` 传递 `onCancelWorker={(id) => void hub.cancelWorker(id)}`，且未在该面板渲染 `hub.notice`）
  - `frontend/src/components/timeline/TaskDetail.tsx`（L21–L58，未接收/展示 `notice` 或 `error`）
- **违反的契约或冻结不变量**：
  - Host API 1.2 Stop 消费者边界（`DT04-CR-08` / 审核领域 D3 / `SES-03`）：Desktop 调用 `CancelSubtree`（`execution.previewStopSubtree` + `execution.stopSubtree`）后，必须如实呈现 Core 返回的 `StopOutcome`（区分 `elsewhere`、`changed`、`unknown`、`truncated`），绝不得静默吞掉非本地、未知或截断结果。
- **实际证据**：
  - `CancelSubtree` 全仓共 3 个前端生产调用方：`useAgentActions.ts`（已于 `9beb792` 接入 `stopOutcomeNotice`）、`useThreadTasks.ts`（已接入 `stopOutcomeNotice`）、`useAgentHub.ts:277`（**遗漏**）。
  - `useAgentHub.ts:253-259` 的 `act()` 仅 `await operation()` 后即清空 `setError("")` 与 `setNotice("")` 并返回 `true`，彻底丢弃 `bridge.cancelSubtree` 返回的 `StopOutcome`。
  - 独立实测复现（`logs/05-independent-reproducers.log` `[3/3]`，`neon_f03_repro.test.ts`）：当 `bridge.cancelSubtree` 返回 `{ requested: 0, elsewhere: 1, changed: 0, unknown: 0, truncated: false }` 或 `{ requested: 0, elsewhere: 0, changed: 0, unknown: 1, truncated: true }` 时，`cancelWorker("worker-1")` 均返回 `true`，且 `result.current.notice === ""`、`result.current.error === ""`。
- **触发条件**：用户在 Timeline 视图选中某个 Hub Task，在 `TaskDetail` 面板点击“取消 Worker（`tlCancelWorker`）”按钮，且 Core 返回 `elsewhere > 0`、`changed > 0`、`unknown > 0` 或 `truncated === true`。
- **用户影响**：Worker 实际在另一进程运行、目标已变化、状态未知或子树截断未全覆盖时，按钮静默结束且清空提示栏，用户误以为取消操作已正常送达而毫无察觉。
- **推荐修复**：将 `useAgentHub.ts` 中的 `cancelWorker` 从通用 `act(...)` 拆出，调用 `stopOutcomeNotice(labels, outcome)`：当 `tone === "danger"` 时写入 `setError(text)`，否则写入 `setNotice(text)`，并在 `TaskDetail.tsx`（或 `TimelineView.tsx` 详情栏顶部）渲染 `hub.notice` / `hub.error`。
- **验收方式**：在 `TimelineView.test.tsx`（或新增 `useAgentHub` 测试）补充红/绿 Vitest 用例，验证 `cancelWorker` 在 `elsewhere`、`changed`、`unknown`、`truncated` 四类 `StopOutcome` 下均于界面呈现对应提示/错误且不在本地改写运行态。
- **是否阻塞 HB-S08**：**是（BLOCKER）** — 属于已迁移 `CancelSubtree`（`DT04-CR-08`）3 个生产入口中的未闭环契约缺口，且修复范围极小，应随本轮修订一并关闭。
- **Desktop 或 Core 责任归属**：**Desktop**。

---

### `HBS08-NEON-F04` — 最终候选 `255cba5` 缺失关键绿日志且 `TAB-01` 真实 Core 运行持续性缺少实测证据（证据不足）

- **严重程度**：P2
- **精确 Commit**：`255cba5cc290209cf37c757feecffb7b1b5c0643`（对照证据包 `bench/evidence/desktop-hb-s08-dt04-9ccc200-20261202/`）
- **文件与函数**：
  - `docs/desktop-2.0/host-integration/DT04_IMPLEMENTATION_RECORD.md`（§4.15 L238、§4.17 L259、§4.19 L275–L282）
  - `bench/evidence/desktop-hb-s08-dt04-9ccc200-20261202/logs/`（`15-*`、`20-*`..`29-*`、`30-*`）
  - `host_baseline_behavior_test.go`（L213–L227 `assistantText` 经未迁移 `RecentMessages` 读消息）
  - `scripts/ui-probe/scenarios/m1-s0/15-running-close-reopen.js`（既有真实 Core 探针但未执行）
- **违反的契约或冻结不变量**：
  - HB-S08 验收证据规范（审核领域 F & G）：任何宣称通过的新增回归或修复测试必须在最终冻结候选（干净工作树）上有对应原始日志支撑；不得将纯 mock/stub 测试表述为真实 Core 运行持续性证明。
- **实际证据**：
  1. `bench/evidence/desktop-hb-s08-dt04-9ccc200-20261202/logs/` 中只有 `15-start-reconcile-red-resend-mutation.log`（红变异失败），**无任何绿日志**证明 `TestStartLostAnswerReconcilesFromTheReceipt` 通过（`26`–`28` 均在 `1d3a1dd` 生成，当时 `start_reconcile_test.go` 尚未提交）。（本轮已在 `logs/03-hbs08-and-host-race.log` 中于干净 `255cba5` 上独立跑通 `-race` PASS。）
  2. `23b-final-playwright-rerun.log` 在 `1d3a1dd` 上以 **`1 failed (home.spec.ts) / 259 passed, rc=1`** 结束；文档 §4.19 L279 声称修正 `home.spec.ts` 后 `5/5`，但证据包中**无该复跑原始日志**。
  3. 日志 `20`–`29` 全部采集自 `1d3a1dd` 且标记 **`dirty=1`**，但未保存 `git status --short` 留痕证明脏状态仅来源于 `frontend/dist/.keep`。
  4. `TAB-01` 在 §4.17 L259 声称“运行继续”，但所引用的 `useWorkspaceCommands.test.tsx:307-325`（Vitest mock bridge）与 `workspace-modes.spec.ts`（Playwright `app-stub.ts` mock stub）均无真实 Core 运行；本仓已有的真实 Core 打包探针 `scripts/ui-probe/scenarios/m1-s0/15-running-close-reopen.js` 未在 `9ccc200` 上执行。
  5. 次要测试路径透明性：`host_baseline_behavior_test.go:213-227` 的 `assistantText` 读未迁移 `RecentMessages` 而非 `MessagePage`（尽管 `host_messages_test.go` 另行覆盖了 `MessagePage`）；`SES-03` 单 Run 精确 Stop 走 `DEFERRED_P3` `ControlHub`，子树 Stop 走 Host `CancelSubtree`，两者应在报告中清晰区隔。
- **触发条件**：审计人员对最终候选 `255cba5` 证据包逐条追溯原始日志与真实 Core 覆盖时即可复现上述缺口。
- **用户影响**：证据链在最终候选处出现断层，无法仅凭提交证据包确认最终提交的修复与 `TAB-01` 真实运行持续性已通过门禁。
- **推荐修复**：在完成 F01–F03 修订产生的新候选上：① 于干净工作树（`dirty=0`）采集完整且带精确 Commit SHA + `git status --short` 留痕的原始日志（涵盖 `start_reconcile_test.go`、F01/F02/F03 回归、`home.spec.ts` / Playwright 结果）；② 针对 `TAB-01` 补跑真实 Core 打包探针 `15-running-close-reopen.js`（或明确以真实 Core 集成测试验证关闭 Tab / 切换模式期间活跃 Run 持续完成），并按实际路径准确记录证据边界。
- **验收方式**：新证据包 `SHA256SUMS` 校验全绿，每个宣称 PASS 的最终候选测试均有对应 Commit SHA 与 `dirty=0` 原始日志；`TAB-01` 具备真实 Core 运行持续性原始日志或诚实降级声明。
- **是否阻塞 HB-S08**：**是（证据闭环要求，随 F01–F03 修订复验一并补齐）**。
- **Desktop 或 Core 责任归属**：**Desktop**。

---

### `HBS08-NEON-F05` — 契约工件漂移与次要错误本地化缺口（已确认缺陷 / 文档漂移，非阻塞）

- **严重程度**：P3
- **精确 Commit**：`255cba5cc290209cf37c757feecffb7b1b5c0643`
- **文件与函数**：
  - `docs/desktop-2.0/host-integration/frontend-call-map.json`（192 项，缺失 `GetHealth`）
  - `docs/desktop-2.0/host-integration/DT04_IMPLEMENTATION_RECORD.md`（§4.15 L233）与 `internal/backend/start_intent.go`（L113–L115）
  - `internal/backend/session_rows.go`（L199–L203，`PatchPresentation` 遇 `RUN_HELD` 未调用 `pageError(err)`）
- **违反的契约或冻结不变量**：
  - 契约清单一致性（`frontend-call-map.json` 应与 `wails-binding-baseline.json` / `direct-allowlist.json` 同为 193 项）；实现记录与代码事实一致；前端错误文案一致性。
- **实际证据**：
  1. 独立脚本比对证实 `direct-allowlist.json` = 193、`wails-binding-baseline.json` = 193、`frontend-call-map.json` = 192，差集为 `['GetHealth']`；而 `frontend/src/app/hooks/useStorageHealth.ts` 确实调用了 `GetHealth`。
  2. `DT04_IMPLEMENTATION_RECORD.md` L233 称“`temperature` 由 Core 拒绝，不静默丢弃”，但 `start_intent.go:113-115` 是在 Desktop 构造请求前即返回 `ErrStartOptionUnsupported: temperature`（满足不静默丢弃语义，仅归因文字不准）。
  3. `session_rows.go:199-203` 直接返回裸 `RUN_HELD` `*hostapi.Error`，而 `ApproveWorkflowGate`/`MessagePage`/`StartAgent` 均经 `pageError` 转为 `ErrRunHeld` 以触发 `core-errors.json` 本地化；拒绝行为与零写入仍正确。
- **触发条件**：① 脚本校验 `frontend-call-map.json` 与 baseline 数量；② 用户在中文界面尝试归档运行中会话。
- **用户影响**：轻微——归档运行中会话时展示英文原始 Host 错误文本而非本地化文案；前端调用地图缺少 `GetHealth` 条目可能误导后续迁移排查。
- **推荐修复**：重跑生成脚本刷新 `frontend-call-map.json`（并将一致性纳入测试）；更正 `DT04_IMPLEMENTATION_RECORD.md` L233 描述；在 `session_rows.go:200` 对 `PatchPresentation` 错误通过 `pageError(err)` 映射（保留 `*hostapi.Error` 包装或映射 `CodeRunHeld` -> `ErrArchiveActive`）。
- **验收方式**：3 份 JSON 绑定计数均为 193；文档描述与代码一致；运行中归档报错可命中 `core-errors.json` 本地化文案。
- **是否阻塞 HB-S08**：**否（Non-Blocking，建议随本轮修订顺带清理）**。
- **Desktop 或 Core 责任归属**：**Desktop**。

---

### `HBS08-NEON-F06` — 静态分析器间接调用盲区与次要事件/轮询边界观察（非阻塞 Observation）

- **严重程度**：P3（Observation）
- **精确 Commit**：`255cba5cc290209cf37c757feecffb7b1b5c0643`
- **文件与函数**：
  - `host_allowlist_test.go`（AST 调用图遍历逻辑）
  - `internal/backend/host_events.go`（L73–L88，`EventsHistory`）与 `frontend/src/components/timeline/useTimelineEvents.ts`
  - `frontend/src/components/timeline/useAgentHub.ts`（L135–L150）与 `useHubStream.ts`
  - `frontend/src/lib/execution-capability.ts`（进程级永久缓存）
- **违反的契约或冻结不变量**：
  - 无当前违反（属防御性架构与未来演进边界观察）。
- **实际证据**：
  1. `host_allowlist_test.go` 未解析函数类型结构体字段（`startIntentHook`、`presentationWriteHook`、`eventKnown`）、接口方法调用（`credentialStore`）与多类型参数泛型调用（`*ast.IndexListExpr`）。本轮手工全量审计已核实 `255cba5` 中上述构造均**未**绕过 allowlist 调用 Engine/Supervisor。
  2. `EventsHistory`（`host_events.go:73-88`）未转发 `hostapi.EventHistoryPage` 的 `Instance`/`Filter`/`CursorSchema` 且未对事件 `SchemaVersion > hostapi.SupportedEventSchema` 执行校验（当前 Core 1.2 仅发 `SchemaVersion == 1`，暂不触发）。
  3. `useAgentHub.ts:135-150` 在 `streamLive === false` 时若 `bridge.hubView` 单次失败，设置 `failed = true` 后自动轮询不再继续，需用户手动刷新恢复；另 `useHubStream` 依赖项仅含 `sessionId`（当前由 `App.tsx`/`OpenWorkspace` 切项目清选中并调用 `stopHubStream()` 兜底）。
  4. `frontend/src/lib/execution-capability.ts` 仍保留进程级永久 `Promise` 缓存（历史 `DT-NEON-F10`），因 `Eval`/Notebook 属 `DEFERRED_P4` 暂不阻塞 HB-S08。
- **触发条件**：后续新增间接函数字段调用 Core、Core 未来升级事件 `SchemaVersion >= 2`、Hub 断流期间出现瞬时读取失败，或进入 HP-P4 迁移 Eval 能力时。
- **用户影响**：当前 Core 1.2 与 `255cba5` 正常运行时无直接功能阻断；断流瞬时错误时需手动点击刷新。
- **推荐修复**：作为后续 P3 治理项：① 在 `host_allowlist_test.go` 增加对结构体函数字段/接口调用的显式约束或测试说明；② `EventsHistory` 补上 `SchemaVersion <= hostapi.SupportedEventSchema` 校验；③ `useAgentHub` 失败后保留退避重试或清晰恢复提示；④ HP-P4 迁移时移除 `execution-capability.ts` 永久缓存。
- **验收方式**：单测验证超版本事件历史页 fail-closed 与断流瞬时错误后自动恢复。
- **是否阻塞 HB-S08**：**否（Non-Blocking Observation）**。
- **Desktop 或 Core 责任归属**：**Desktop**。

---

## 明确区分：不误升级为 HB-S08 阻塞的后置能力与环境限制

以下项目经独立核实均属于**正式登记的后置能力、Core 侧已有明确归属项或本机环境限制**，**绝不**构成本轮 Desktop HB-S08 阻塞：

1. **已正式后置或登记的 Core 需求 / 阶段能力**：
   - `DT04-CR-03`（`GetSubagentTree`）、`DT04-CR-04`（`Plugins`）、`DT04-CR-05`（`SessionReadWorkspaceFile`）、`DT04-CR-10`（`AcceptCheck` / `GetSessionChecks`）、`DT04-CR-11`（丰富删除对话框）、`DT04-CR-12`（`GetTaskState`）、`DT04-CR-13` 剩余项（时间线文本搜索 `ResumeRuntimeEvents`）、`DT04-CR-14`（`GetHealth`）、`DT04-CR-15`（Core 未发布事件类型目录补齐）。
   - `CORE-REQ-02` / `16a` / `16b` / `16c` / `17` / `18` / `19`。
   - `P4_DEFERRED_DEBUG_START`（带 `Debug` 的 `StartAgent`/`ContinueAgent` 预派发）及全部 `DEFERRED_P2`（23 项）、`DEFERRED_P3`（53 项）、`DEFERRED_P4`（67 项）。
   - Core V12-01 跨进程/多写者原子更新（Core P2 职责；Desktop 同进程 `presentationMu` 已达消费者边界要求）。
   - `MessagePage` 采用经批准的 Embedded v1.0 `session.messages` 过渡路径（不以 Daemon `session.messageViews` 限制误判否决）。
   - `LIFE-01` / `LIFE-02` 采用 Embedded 现状语义（切换项目/关闭应用停止运行），不套用未来 HP-P2 Daemon detach 语义。
2. **环境限制（非产品缺陷）**：
   - 提交包 `23-final-playwright.log` 首次失败为本机缺少 Chromium headless shell 二进制；
   - `probe/m2-a1b-run1-notification-covered` 首跑步骤 08 失败为 macOS 通知中心横幅遮挡点击目标（重跑 `m2-a1b-rerun` 9/9 通过）；
   - `TestHBS08_SES04_FirstProcess` 在顶级 `go test` 中的 `SKIP` 为跨 OS 进程子进程入口的设计行为。
