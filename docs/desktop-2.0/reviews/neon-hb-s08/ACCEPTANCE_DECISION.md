# Desktop HB-S08 Independent Consumer Acceptance Decision

- **审核者**：Gemini Neon XHigh（独立契约审核者 / Host Consumer Architecture Reviewer / 验收证据审核专家）
- **审核日期**：2026-12-02
- **冻结 Desktop 候选**：`255cba5cc290209cf37c757feecffb7b1b5c0643`（Tree `fa5dde6d2f9b637f8b3b632025b1179bbfd6281f`）
- **正式接受 Core 候选**：`9ccc20075de0f07d472e2d250348a4cb66df616c`（Tree `e593758203bd14fa50c567178dd4fd956f8f8f9b`，`HB_S08_CORE_CONSUMER_INDEPENDENT_PASS`）

---

## 1. 正式独立裁决

**`HB_S08_DESKTOP_NEON_REVISE_REQUIRED`**

---

## 2. 裁决依据

Desktop `255cba5` 已在单一 Owner 架构、18 个已迁移 Host 绑定的真实路由、`directAllowlist` 门禁、SessionRow 有界消费、`PatchPresentation` 写/读权限分离、V12-01 同进程写互斥（`presentationMu`）、`StartIntent` 幂等命令 ID 与丢失答复回执对账、`Delete` 拒绝与零回落、精确事件类型白名单（无族前缀放行）、`useHubStream` 已处理与已应用游标分离、以及跨 OS 进程恢复（`SES-04`）等核心契约面上达到较高工程水准。

**但是，以下 4 项均归属 Desktop 消费者侧、已在真实 Core `9ccc2007` 上独立实测复现或核实的阻塞问题，使 `255cba5` 尚不能签发 HB-S08 消费者契约通过：**

### 阻塞清单（必须修订并复验后方可重新申请 HB-S08 通过）

1. **`HBS08-NEON-F01`（P1 / 已确认缺陷 / Desktop）**：`internal/backend/start_intent.go:174-191` 在 `RetryAfterReconcile` 分支调用 `CommandReceipt` 时覆盖原错误，导致 Host API 1.2 全部 3 类 `CodeInternal` 结构化 Start 拒绝原因（`credential_missing`、`invalid_configuration`、`retired_configuration`）丢失 `StartRefusalDetails`，端到端退化为裸 `"INTERNAL: an internal error occurred"`，使前端本地化引导与 `provider`/`migrate` 恢复动作全部失效（3/3 已在真实 Core `9ccc2007` 实测复现）。
2. **`HBS08-NEON-F02`（P1 / 已确认缺陷 / Desktop）**：`internal/backend/runtime.go:147,185` 将未规范化别名 `abs` 存入 `r.workspace` 而非 Core 规范路径，导致：① 别名重指后 `TrustWorkspace` 错误信任新目录 `dirB`、`ConfigState` 读写 `dirB`、`NormalizeContextPaths` 拒绝当前项目文件并接纳外部文件、`RevealInFinder` 打开 `dirB` 文件、`TerminalStart` 启动在 `dirB`（直接破坏 HP-P1C Canonical Workspace 安全边界 D2）；② `WS-01` 经别名幂等重开同一项目时因 `state.Workspace != previous` 恒成立而执行 `terminals.CloseAll()` 误杀活跃终端（均已实测复现）。
3. **`HBS08-NEON-F03`（P2 / 已确认缺陷 / Desktop）**：`frontend/src/components/timeline/useAgentHub.ts:277` 的 `cancelWorker`（`CancelSubtree` 3 个生产前端入口之一）经 `act(...)` 静默丢弃 `StopOutcome` 并清空 `notice`/`error`，且 `TaskDetail.tsx` 不展示 `hub.notice`，导致 `elsewhere`/`changed`/`unknown`/`truncated` 全部无感知（已实测复现，违反 D3 / `DT04-CR-08`）。
4. **`HBS08-NEON-F04`（P2 / 证据不足 / Desktop）**：提交证据包缺失最终候选 `255cba5` 新增 `TestStartLostAnswerReconcilesFromTheReceipt` 的原始绿日志与 `home.spec.ts` `5/5` 复跑原始日志；全量回归日志采集自 `1d3a1dd` 且 `dirty=1` 未附 `git status --short`；`TAB-01` 仅提供 mock bridge/stub 测试而未运行真实 Core 探针 `15-running-close-reopen.js`，不足以支撑“运行继续”声明。

### 非阻塞清单（不阻塞 HB-S08，建议随修订顺带清理或记入后续队列）

- **`HBS08-NEON-F05`（P3 / Desktop）**：刷新 `frontend-call-map.json` 补全 `GetHealth`（192 -> 193）；修正 `DT04_IMPLEMENTATION_RECORD.md` L233 关于 `temperature` 拒绝主体的描述；将 `PatchPresentation` 的 `RUN_HELD` 经 `pageError` 映射以命中前端本地化文案。
- **`HBS08-NEON-F06`（P3 Observation / Desktop）**：静态扫描器间接调用边界加固、`GetEventsHistory` 增加 `SchemaVersion` 校验、`useAgentHub` 断流态读取失败轮询恢复、HP-P4 迁移时清理 `execution-capability.ts` 永久缓存。

---

## 3. 重新提交 HB-S08 消费者验收的最小闭环条件

1. 修复 `HBS08-NEON-F01`（`start_intent.go` 保留 `StartRefusalDetails`），在真实 Core `9ccc2007` 上补齐 `credential_missing`（`{secret:...}`）、`invalid_configuration`、`retired_configuration` 红/绿 `-race` 回归测试。
2. 修复 `HBS08-NEON-F02`（`runtime.go:185` 持久化 `nextHost.client.Handshake().Workspace.Path`），补齐别名重指后 `WorkspacePath`/`ConfigState`/`TrustWorkspace`/`NormalizeContextPaths`/`RevealInFinder` 与 WS-01 别名幂等重开保留终端的红/绿回归测试。
3. 修复 `HBS08-NEON-F03`（`useAgentHub.ts:cancelWorker` 消费 `stopOutcomeNotice` 并在 `TaskDetail`/`TimelineView` 呈现），补齐红/绿 Vitest 回归测试。
4. （可选顺带）清理 `HBS08-NEON-F05`（刷新 `frontend-call-map.json`、修订 L233 文档、补 `PatchPresentation` `pageError`）。
5. 在新冻结候选的**干净工作树（`dirty=0` + `git status --short` 留痕）**上产出完整原始日志（涵盖上述全部新增回归、`start_reconcile_test.go`、Playwright 结果、`TAB-01` 真实 Core 运行持续性证据或精确降级声明），并生成经校验的 `SHA256SUMS`。

---

## 4. 严格边界声明

- **不重开 Core 1.2 接受结论**：Core `9ccc2007`（`HB_S08_CORE_CONSUMER_INDEPENDENT_PASS`）保持有效，上述全部阻塞项均可在 Desktop 消费者侧独立修复，无需改动 Core。
- **不授权 Core HP-P2**：在 Desktop HB-S08 消费者门禁未完成闭环、且与并行的 GPT-6.2 Sol 审核结果汇总裁决前，**不授权也不接管 Core HP-P2**。
- **未改动生产代码**：本轮独立审核未修改任何 Desktop 生产代码、未修改 Core 仓库或已接受 checkout、未修改实施工作树或 Sol 审核工作树。
