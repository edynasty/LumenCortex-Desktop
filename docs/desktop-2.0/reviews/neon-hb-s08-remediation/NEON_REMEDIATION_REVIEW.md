# LumenCortex Desktop — HB-S08 Remediation Independent Contract Review (Gemini Neon XHigh)

- **审核角色**：独立 Host Contract Consumer Reviewer（Gemini Neon XHigh；未参与 Opus `255cba5..d532569` 生产代码整改）
- **审核日期**：2026-12-02
- **正式独立裁决**：**`HB_S08_NEON_REMEDIATION_PASS`**（附明确残余说明与 1 项 P3 非阻塞文案/文档记录 `HBS08-NEON-R-F01`；是否最终放行 HB-S08 须结合 GPT-6.2 Sol 并行主审结果由总体规划者最终裁定）
- **是否签署 Core HP-P2 授权**：**否**（本轮不签署 HP-P2 授权，不重开 Core `9ccc2007` 接受结论，不合并 `main`，不改版本/Tag）

---

## 1. 冻结审核对象与基线核验

| 项目 | 精确身份 | 独立核实 |
|---|---|---|
| Desktop 整改范围 | `255cba5cc290209cf37c757feecffb7b1b5c0643..d532569eb19ff530e9d13af68ff0b1bf2ba48787`（4 commits：`7c6e637`、`72f41e9`、`953fb88`、`d532569`） | 已核实 |
| **Desktop 最新冻结候选 Commit / Tree** | `d532569eb19ff530e9d13af68ff0b1bf2ba48787` / `65c1da3c8a174faaa04a51d123fb30ebd0c45106`（分支 `feat/desktop-2.0-dt04-host-integration`） | 已核实（`logs/01-candidate-hashes-and-module.log`） |
| **Core 正式接受候选 Commit / Tree** | `9ccc20075de0f07d472e2d250348a4cb66df616c` / `e593758203bd14fa50c567178dd4fd956f8f8f9b`（`HB_S08_CORE_CONSUMER_INDEPENDENT_PASS`，隔离 checkout `wt/core-hb-s08-consumer-9ccc200`） | 已核实（146/146 Core 契约哈希 OK，`core_dirty=0`，未修改） |
| 原始 Neon 审核输入 | `review/desktop-2.0-hb-s08-neon` @ `15004cb2659769fad6bd3f1b2cbe97f003f3b1da`（`HBS08-NEON-F01`–`F06`） | 已完整读取 |
| 原始 Sol 审核输入 | `review/desktop-2.0-hb-s08-sol` @ `ddd2fc1127fd02fd0b6d58604e74b3f6f85c2a20`（`HB-D01`–`HB-D15`；严格通过 `git show ddd2fc1:...` 读取，未读 Sol 本轮未完成复审） | 已完整读取 |
| Opus 整改证据包 | `bench/evidence/desktop-hb-s08-remediation-20261202/`（`SHA256SUMS` 974/974 OK） | 已独立核验 |
| 本轮独立复审分支与工作树 | `review/desktop-2.0-hb-s08-neon-remediation` @ `wt/desktop-2.0-hb-s08-neon-remediation`（基于 `d532569`） | 干净、零生产代码改动 |
| 本轮独立复审证据包 | `bench/evidence/desktop-hb-s08-neon-remediation-review-20261202/`（6 份报告 + 5 份原始独立验证日志 + `SHA256SUMS`） | 已归档校验 |

---

## 2. Host API 1.2 与 Capability 契约消费复审（§5.1 & §5.2）

### 2.1 Host API 1.2 核心面核查结果

| 契约面 | 消费状态 | 复审结论与关键核验点 |
|---|---|---|
| **Session Rows** (`session.rows.list` / `session.rows.get`) | **PASS** | `session_rows.go` 精确映射 `hostapi.SessionRow`；未知 `Usage` 保持 `nil` 不补零；未知 `Runtime` 保持 `unknown` 不伪装 `local`；`SessionCheckoutRoot` 不将运行时描述/分支/标题当作真实 checkout 身份；不把累计 Token 冒充上下文窗口；`GetState` 与 `useAllSessions` 完整消费 `sessionsMore`（`HB-D13`）与 5,000 上限跨界截断判定（`HB-D15`）；`CreateSession*` 在写前按 `hostapi.MaxRequestBytes`（1 MiB）前置拦截不可承载输入（`HB-D11`），写后行读失败保留 `{ID, Kind, Goal}` 其余未知而不误导重复创建。 |
| **PatchPresentation** (`session.presentation.patch`) | **PASS** | 严格区分省略与显式清空；`presentationMu` 串行化同进程写者（V12-01 消费者侧边界）；`Delegation` 仅作会话偏好存储与调用前 Embedded 预派发，不冒充执行授权；写成功与读回权限分离（`Written=true, Session=nil, ReadError!=empty`）；归档运行中会话的 `RUN_HELD` 映射为 `ErrArchiveActive`、其他补丁映射为 `ErrRunHeld`（`HBS08-NEON-F05`）并命中 `desktop-errors.json` 本地化文案。 |
| **StartIntent & CapStartRefusals** (`execution.startIntent` + `execution.intent.refusal.v1`) | **PASS** | `start_intent.go` 显式携带 `RequiredCapabilities: [CapStartRefusals]`；不支持参数（`Temperature != nil`、负值 `Limits`）调用前明确拒绝，不静默丢弃；**`HBS08-NEON-F01` 修复已实测验证**：`rejection(receipt.Error, startErr)` 在 `CommandReceipt` 证实 `PhaseRejected` 且错误三元组（`Code`/`Retry`/`Message`）一致时保留原 `StartIntent` 响应携带的 `StartRefusalDetails`，`credential_missing`、`invalid_configuration`、`retired_configuration` 3/3 恢复为类型化 `*StartRefusal`（`logs/05-independent-negative-and-revalidation-probes.log`）；`Start` 期间构造 provider 不再二次取 `r.mu.RLock`（`HB-D09`）。 |
| **Command Receipt & Session Row 回读** (`execution.receipt` + `session.rows.get`) | **PASS** | 单次用户意图单随机 `CommandID`；答复丢失或 `RetryAfterReconcile` 仅按原 `(Scope, CommandNamespace, CommandID)` 对账，绝不换 ID 重发；回执不可读返回 `StartOutcomeUnknown`（收件箱与对话审批两条路径均已正确区分并重读状态，不重发审批或 Start，`HB-D07`）；启动后行读回独立，失败填 `ReadError` 不重发 Start。 |

### 2.2 Capability 协商四维核查（`Required` / `Supported` / `Available` / `Permitted`）

- **`Supported` & `Available`（客户端前置快速失败）**：`host_adapter.go:85-91`（`(*hostAdapter).supported`）读取 `h.client.Capability(cap)`，仅检查 `!status.Supported || !status.Available` 返回 `CodeNotSupported`，覆盖 Start、Approval、ReadFile、Delete、Tool Policy、Session Rows、PatchPresentation、StopSubtree、EventDetail；`EventsHistory` 与 `SubscribeEventsScoped` 由 Core `hostclient/events_v11.go:20,46` 内置 `requireCapability` 执行同类检查。
- **`Permitted`（服务端实时裁决，绝不缓存）**：刻意不缓存握手时的 `Permitted`，每次调用交由 Core 实时校验；当 grant 在运行时被撤销后，Start、Approval、Delete、SaveToolPermissions 均直接返回 `PERMISSION_DENIED`（零回落旧 Runtime）；`ReadWorkspaceFile` 按已审阅的 `DT04-CR-06` 映射为通用 `FileRead{File: nil, Problem: FileRefused}`（零内容泄露、零回落，前端文案明确说明可能是受保护路径、越界或无读取权限，未将其伪装为普通业务错误）。
- **`Required`（请求级能力强制协商）**：`StartIntentRequest.RequiredCapabilities` 携带 `CapStartRefusals`；当 `CapStartRefusals` 被撤销时，Core 返回 `CodeNotSupported`（非 `PERMISSION_DENIED`），0 模型请求、零回落旧 `RunSupervisor`（本轮 Probe 6 实测确认，见 `logs/05-independent-negative-and-revalidation-probes.log`）。

---

## 3. 两项特别审核摘要（§7 & §8）

### 3.1 `HB-D03` / `DT04-CR-16`（Steer 安全 `unknown` 降级）

- **Core 根因确认**：Core `9ccc2007` 持久事件投影 `journalPayloadStrings` 丢弃 `commandId`，且 `HubCommandResult` 不返回 `steerSeq`，因此真实 Host 通知无法按契约关联单条 Steer。已正式登记为 `DT04-CR-16`（P2）。
- **Desktop 降级实现核查（7/7 不变量全部通过，见 Probe 4）**：
  1. 无按顺序推断（同一 session 下全部 `queued` 行统一转 `unknown`）；
  2. 无按时间戳推断；
  3. 无根据正文文本猜测；
  4. 严格限定同 `sessionId` 且 `status === "queued"`，不误改其他 session 或已 `applied` 行；
  5. `AgentDetail.tsx:139` 独立展示 `hubSteerUnknown`（`"状态未知"` / `"Status unknown"`），不带 `is-ok` 样式、绝不显示为 `applied`；
  6. 零自动重发；
  7. 新发送 Steer 通过 `crypto.randomUUID()` 生成独立新 `commandId`，不继承旧命令身份。
- **对冻结场景的影响与精确缺口**：HB-S08 全部冻结场景（`WS-01`、`SES-01..04`、`APR-01`、`PERM-01/02`、`TAB-01`、`HB-UNK-01`、`LIFE-01/02`、`HB-RC3-01..05`）均**未**将“确认某条具体 Hub Steer 的完成状态”列为门禁前提（`ControlHub("steer")` 本身归属 `DEFERRED_P3`）；因此按规则不阻塞当前 HB-S08 安全消费者路径。**精确验收缺口**：若未来 HP-P3 / Hub 控制面验收要求端到端确认特定 Steer 已应用，则当前 Core `9ccc2007` 无法证明，必须由 Core 交付 `DT04-CR-16`。

### 3.2 `HB-D14` / Retry（执行限制保持与产品损失边界）

- **安全拒绝部分已验证**：`internal/backend/hub.go:191-203` 在询问 Core 之前先经 Host `session.rows.get` 判断是否为顶层会话（`ParentSessionID == "" && Kind != "child"`），命中则直接拒绝返回 `Code: "retry_in_thread"`（零 run、零 journal、零会话变更）；`AgentDetail.tsx:105-107` 同步隐藏顶层 Agent 的 Hub `retry` 按钮。**原先经 Hub Retry 静默丢弃 `HostIntentLimits` 的风险已消除。**
- **为什么不能标记为 `FIX_CONFIRMED`（须判为 `PARTIALLY_FIXED`）**：
  - 独立代码追踪与 Probe 5 实测证明：Timeline 顶层按钮 `hubRetryInThread` 仅执行 `onOpenSession(id)`（跳转对话 Tab）；对话内 `ThreadOutcome` 的 `Retry` 调用 `useAgentActions.ts:retryCurrent()` -> `continueAgentRun(..., getAgentConfig())` -> `buildAgentConfig(...)`（`agent-config.ts:8-25`、`useConversation.ts:102-103`）。
  - 逐项核查 8 类执行约束：
    | 约束 | 对话内重试是否保留原失败 Run 的约束 | 实际发送来源 |
    |---|---|---|
    | 原 Step Limit (`maxSteps`) | **否** | 全局窗口状态 `App.tsx:40`（默认 `24`）或当前滑块值 |
    | 原 ToolCall Limit (`maxToolCallsPerStep`) | **否** | `agent-config.ts:21` 硬编码 `8` |
    | 原 `maxTokens` | **否** | `buildAgentConfig` 未支持/未发送 |
    | 原 `Policy` | **否** | 全局窗口状态 `options.policy` |
    | 原 per-run `ToolDenylist` | **否**（工作区级 `tools.policy` 仍由 Core 应用） | `buildAgentConfig` 未携带单次 `toolDenylist` |
    | 原 `Effort` | **否** | 当前 composer 的 `models.effectiveEffort` |
    | 原 `Agent` | 部分（依赖 `session.agent` 锁定或 composer 当前 Agent） | `useComposerAgents` |
    | 原 `Delegation` | 部分（取会话持久偏好 `sessionUI(session).delegation`，非单次 Start 覆盖） | `sessionUI(session).delegation` |
  - **产品能力损失与恢复路径**：顶层会话不再提供 Timeline 一键保留原限额的重试能力；用户需通过“在对话中重试”回到线程，手动确认/调整当前窗口的 `maxSteps`/`policy`/模型设置后再点对话内 Retry 发起新的 Host `ContinueAgent` 轮次。完整保留原 `HostIntentLimits` 的忠实 Retry 属于 **Core 后续契约需求**（目前尚未在 `CORE_REQUIREMENTS_REGISTER.md` 中分配正式 `DT04-CR-*` 编号）。
  - **附带新发现（`HBS08-NEON-R-F01`，P3 非阻塞）**：`app-copy.ts:1755,3744`、`hub.go:200` 与 `DT04_IMPLEMENTATION_RECORD.md:305` 将对话内重试表述为“保留这次运行的步数与工具调用上限 / keeps the run's step and tool-call limits”，存在过度表述，建议修正为“在对话中按当前会话的 Host 启动限制重新发起”并补登 Core 需求编号。

---

## 4. 21 项原始 Finding 复核总览与报告索引

- **21 项关闭统计**：**19 项 `FIX_CONFIRMED`**（含 6/6 Neon + 13/15 Sol；其中全部 9 项 P1 均为 `FIX_CONFIRMED`）、**1 项 `BLOCKED_BY_CORE`**（`HB-D03` 精确关联交 Core `DT04-CR-16`，Desktop 安全降级已确认）、**1 项 `PARTIALLY_FIXED`**（`HB-D14` 安全拒绝已确认，原限额自动保持未实现且需 Core 后续契约）。**0 项 `NOT_FIXED`，0 项 `EVIDENCE_INSUFFICIENT`**。
- **新增非阻塞记录**：**1 项 `NEW_FINDING`（P3 非阻塞）** `HBS08-NEON-R-F01`（`HB-D14` 提示文案过度表述 + 未在 CR 表登记 + `DT04_IMPLEMENTATION_RECORD.md:309` 悬空 `见 §4.21` + `host_allowlist_test.go` 注释漏列测试钩子 `providerHook`）。

### 交付报告导航
1. [`NEON_REMEDIATION_REVIEW.md`](./NEON_REMEDIATION_REVIEW.md) — 本总览、Host API 1.2 & Capability 复审、HB-D03 & HB-D14 特别审核。
2. [`FINDING_REVALIDATION.md`](./FINDING_REVALIDATION.md) — 21 项原始 Finding（`HBS08-NEON-F01`–`F06`、`HB-D01`–`HB-D15`）逐项证据映射与 `HBS08-NEON-R-F01`。
3. [`BINDING_AND_ALLOWLIST_VALIDATION.md`](./BINDING_AND_ALLOWLIST_VALIDATION.md) — 193 个 Wails 绑定、3 份清单一致性、18 个已迁移绑定调用链抽查与间接调用审计。
4. [`HB_S08_SCENARIO_REVALIDATION.md`](./HB_S08_SCENARIO_REVALIDATION.md) — HB-S08 全部冻结场景及 HP-P1C 消费者边界复核矩阵。
5. [`EVIDENCE_VALIDATION.md`](./EVIDENCE_VALIDATION.md) — Opus 整改证据包 12 项专项抽查、真实性审计与 Neon 本轮独立验证日志索引。
6. [`ACCEPTANCE_RECOMMENDATION.md`](./ACCEPTANCE_RECOMMENDATION.md) — 正式独立裁决、残余 Core 依赖与总体 HB-S08 最终裁决建议。
