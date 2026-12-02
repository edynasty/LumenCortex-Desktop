# LumenCortex Desktop — HB-S08 Independent Consumer Contract & Evidence Review (Gemini Neon XHigh)

- **审核角色**：独立契约审核者、Host Consumer Architecture Reviewer 与验收证据审核专家（Gemini Neon XHigh）
- **审核日期**：2026-12-02
- **独立裁决**：**`HB_S08_DESKTOP_NEON_REVISE_REQUIRED`**
- **是否授权 Core HP-P2**：**否**（本轮严格限定在 Desktop 消费者侧独立审核；不重开 Core `9ccc2007` 接受结论，不授权也不接管 HP-P2）

---

## 1. 审核对象与冻结基线（已独立核实）

| 项目 | 值 | 核实状态 |
|---|---|---|
| Desktop 仓库 | `/Users/tangxingpeng/IdeaProjects/me/LumenCortex/LumenCortex-Desktop` | 已核实 |
| Desktop 实施分支 | `feat/desktop-2.0-dt04-host-integration` | 未修改 |
| **Desktop 冻结候选 Commit** | `255cba5cc290209cf37c757feecffb7b1b5c0643` | 已核实（`logs/01-candidate-and-hash-verification.log`） |
| **Desktop 冻结候选 Tree** | `fa5dde6d2f9b637f8b3b632025b1179bbfd6281f` | 已核实 |
| Desktop 原始产品基线 | `3daabe3dc3e31815c26ae1a5eebb4b0f36bd6cb2` | 已核实（审核范围 `3daabe3..255cba5`，共 18 个 Commit） |
| 中间全量回归基线 | `1d3a1ddbded109c8e2d4b956c5f8a8d5b12a19ab` | 已核实（`1d3a1dd..255cba5` 共 11 个文件，零 Go/TS 生产代码改动） |
| **Core 正式接受候选 Commit** | `9ccc20075de0f07d472e2d250348a4cb66df616c` | 已核实（`HB_S08_CORE_CONSUMER_INDEPENDENT_PASS`，本轮不重开） |
| **Core 正式接受候选 Tree** | `e593758203bd14fa50c567178dd4fd956f8f8f9b` | 已核实（`ACCEPTED_CONTRACT_SOURCE_SHA256SUMS` 146/146 OK） |
| 隔离 Core Checkout | `/Users/tangxingpeng/IdeaProjects/me/LumenCortex/wt/core-hb-s08-consumer-9ccc200` | 只读、干净（`core_dirty=0`） |
| 独立审核分支与工作树 | `review/desktop-2.0-hb-s08-neon` @ `/Users/tangxingpeng/IdeaProjects/me/LumenCortex/wt/desktop-2.0-hb-s08-neon` | 基于精确 `255cba5`，仅新增审核报告文档 |
| 提交方证据包 | `/Users/tangxingpeng/IdeaProjects/me/LumenCortex/bench/evidence/desktop-hb-s08-dt04-9ccc200-20261202` | `SHA256SUMS` 703/703 OK |
| 本轮独立审核证据包 | `/Users/tangxingpeng/IdeaProjects/me/LumenCortex/bench/evidence/desktop-hb-s08-neon-independent-review-20261202` | 含 7 份报告副本 + 5 份原始独立验证日志 + `SHA256SUMS` |

---

## 2. 报告目录

1. [`README.md`](./README.md) — 本总览索引、冻结基线、核心结论与独立测试摘要。
2. [`CONSUMER_CONTRACT_REVIEW.md`](./CONSUMER_CONTRACT_REVIEW.md) — 审核领域 A（架构边界与 Core 依赖绑定）、C1–C5（Host API 1.2 核心能力与 V12-01 消费者边界）、D1–D4（HP-P1C 安全与语义边界）、E（消息、任务结果、审批与策略）。
3. [`BINDING_COVERAGE_REVIEW.md`](./BINDING_COVERAGE_REVIEW.md) — 审核领域 B：193 个 Wails 绑定全量分类盘点、18 个 `MIGRATED_HOST` 逐项代码核查、`directAllowlist` 静态扫描边界分析、混合路径与 `frontend-call-map.json` 漂移核查。
4. [`HB_S08_SCENARIO_MATRIX.md`](./HB_S08_SCENARIO_MATRIX.md) — 审核领域 F：HB-S08 全部冻结消费者场景（`WS-01`、`SES-01..04`、`APR-01`、`PERM-01/02`、`TAB-01`、`HB-UNK-01`、`LIFE-01/02`、`HB-RC3-01..05` 及受影响 HP-P1C 消费者安全边界）10 维核查矩阵。
5. [`EVIDENCE_VALIDATION.md`](./EVIDENCE_VALIDATION.md) — 审核领域 G：提交证据包真实性审计、703 项哈希核对、`1d3a1dd..255cba5` 差异审计、缺失日志与 `dirty=1` 边界、独立复跑与隔离实测复现记录。
6. [`FINDINGS.md`](./FINDINGS.md) — 全部独立 Finding 账本（`HBS08-NEON-F01` 至 `HBS08-NEON-F06`，每项包含全部 11 项必填字段，严格区分已确认缺陷、证据不足、非阻塞 Observation 与后置能力）。
7. [`ACCEPTANCE_DECISION.md`](./ACCEPTANCE_DECISION.md) — 正式独立裁决、阻塞项与非阻塞项清单、不误升级的后置能力清单、后续修订复验闭环条件。

---

## 3. 核心独立结论摘要

Desktop `255cba5` 在主体架构边界、18 个已迁移 Host 绑定的真实路由、V12-01 同进程写互斥（`presentationMu`）、`PatchPresentation` 写/读权限分离、`StartIntent` 幂等命令 ID 与丢失回执对账、`Delete` 拒绝与防回落、精确事件类型白名单（无族前缀放行）、以及 `useHubStream` 后端已处理游标与前端已应用游标分离等关键契约面上实现了高完成度；独立复跑全部 allowlist/baseline/wire/schema 测试、`-race` Host 消费者测试（57 PASS + 1 设计 SKIP）及 18 个前端关键 Vitest 文件（272/272 PASS）均通过。

但是，本轮独立审计在真实 Core `9ccc2007` 上发现了 **3 个已实测复现的 Desktop 生产代码缺陷**（其中 2 个 P1 阻塞、1 个 P2 阻塞）以及 **1 个 P2 证据闭环缺口**，均归属 Desktop 消费者侧（无需改动 Core `9ccc2007`）：

| Finding ID | 类别 | 严重程度 | 阻塞 HB-S08 | 归属 | 摘要 |
|---|---|---|---|---|---|
| `HBS08-NEON-F01` | 已确认缺陷 | **P1** | **是** | Desktop | `(*hostAdapter).start` 对 `RetryAfterReconcile` 调用 `CommandReceipt` 并覆盖原错误，导致 Host API 1.2 全部 3 类 `CodeInternal` 拒绝原因（`credential_missing`、`invalid_configuration`、`retired_configuration`）丢失 `StartRefusalDetails`，退化为裸 `INTERNAL`（3/3 已在真实 Core `9ccc2007` 实测复现） |
| `HBS08-NEON-F02` | 已确认缺陷 | **P1** | **是** | Desktop | `Runtime.OpenWorkspace` 将未规范化的 `filepath.Abs(alias)` 存入 `r.workspace` 而非 Core 规范路径，导致别名重指后 `TrustWorkspace` 信任错误项目、`ConfigState` 读写错误项目、`NormalizeContextPaths` 拒绝当前项目文件并接纳外部目录文件、`RevealInFinder` 打开错误目录文件，且 `WS-01` 幂等重开通过 `state.Workspace != previous` 误杀活跃终端（均已实测复现） |
| `HBS08-NEON-F03` | 已确认缺陷 | **P2** | **是** | Desktop | Timeline 面板 `useAgentHub.ts:277` 的 `cancelWorker`（`CancelSubtree` 3 个生产调用入口之一）经 `act(...)` 静默丢弃 `StopOutcome` 并清空 `notice`/`error`，且 `TaskDetail.tsx` 不渲染 `hub.notice`，导致 `elsewhere`/`unknown`/`truncated` 无任何反馈（已实测复现） |
| `HBS08-NEON-F04` | 证据不足 | **P2** | **是** | Desktop | 最终候选 `255cba5` 证据包缺失 `TestStartLostAnswerReconcilesFromTheReceipt` 绿日志与 `home.spec.ts` `5/5` 复跑原始日志；全量日志采集自 `1d3a1dd` 且 `dirty=1` 无 `git status` 留痕；`TAB-01` 宣称"运行继续"但仅提供 mock bridge/stub 测试，未运行真实 Core 探针 `15-running-close-reopen.js` |
| `HBS08-NEON-F05` | 已确认缺陷 / 文档漂移 | P3 | 否 | Desktop | `frontend-call-map.json` 缺失 `GetHealth`（192 vs 193）；`DT04_IMPLEMENTATION_RECORD.md` 误称 `temperature` 由 Core 拒绝（实为 Desktop 本地拒绝）；`UpdateSessionUI` 的 `RUN_HELD` 未经 `pageError` 映射导致前端未命中本地化文案 |
| `HBS08-NEON-F06` | 非阻塞 Observation | P3 | 否 | Desktop | `host_allowlist_test.go` 静态分析未跟踪函数结构体字段/接口/多泛型参数（人工核查确认当前无旁路）；`GetEventsHistory` 丢弃 `Instance`/`Filter`/`CursorSchema` 且首屏不验 `SchemaVersion`；`useAgentHub` 断流态单次视图读失败后停轮询；`execution-capability.ts` 永久缓存待 HP-P4 清理 |

因此，本轮独立裁决为 **`HB_S08_DESKTOP_NEON_REVISE_REQUIRED`**。
