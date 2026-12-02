# HB-S08 Remediation Independent Acceptance Recommendation (Neon)

- **审核者**：Gemini Neon XHigh（独立 Host Contract Consumer Reviewer）
- **审核日期**：2026-12-02
- **冻结候选**：Desktop `d532569eb19ff530e9d13af68ff0b1bf2ba48787`（Tree `65c1da3c8a174faaa04a51d123fb30ebd0c45106`）× Core `9ccc20075de0f07d472e2d250348a4cb66df616c`

---

## 1. 正式独立裁决

**`HB_S08_NEON_REMEDIATION_PASS`**

---

## 2. 裁决依据与六项核心结论

1. **21 项原始 Finding 关闭状态**：
   - **`FIX_CONFIRMED`：19 项** — 全部 6 项 Neon Finding（`HBS08-NEON-F01`–`F06`，其中 `F06` 第 4 项 `execution-capability.ts` 缓存按既定计划后置 HP-P4）+ 13 项 Sol Finding（`HB-D01`, `HB-D02`, `HB-D04`, `HB-D05`, `HB-D06`, `HB-D07`, `HB-D08`, `HB-D09`, `HB-D10`, `HB-D11`, `HB-D12`, `HB-D13`, `HB-D15`）。**全部 9 项 P1 阻塞缺陷 100% 实证关闭。**
   - **`BLOCKED_BY_CORE`：1 项（`HB-D03`）** — Core `9ccc2007` 持久事件投影不含 `commandId` 且命令结果不含 `steerSeq`，已正式登记 `DT04-CR-16`（P2）。Desktop 安全 `unknown` 降级经独立 Probe 4 验证满足全部 7 项非猜测不变量，不构成 HB-S08 阻塞；但在 Core 交付 `DT04-CR-16` 前，真实 Host 无法证明某条具体 Steer 已应用。
   - **`PARTIALLY_FIXED`：1 项（`HB-D14`）** — 顶层会话 Hub `retry` 已在后端安全拒绝（`retry_in_thread`，零副作用）并在 Timeline 隐藏，消除了静默放开限额的越界风险；但替代入口“在对话中重试”仅打开线程并按当前窗口 `buildAgentConfig` 发起新轮次（`maxSteps=24` / `maxToolCallsPerStep=8` 等），**不自动保留原失败 Run 的执行限制**（Probe 5 实证），故**不**标为 `FIX_CONFIRMED`。该安全拒绝与恢复路径在 HB-S08 消费者侧可接受；完整保留 `HostIntentLimits` 的忠实 Retry 保持 Core 后续契约需求。
   - **`NEW_FINDING`（P3 非阻塞）：1 项（`HBS08-NEON-R-F01`）** — 建议后续顺带修正 `hubRetryInThreadHint`/`hub.go:200` 过度表述、为 `HB-D14` Core 需求分配正式 `DT04-CR-*` 编号、清理 `DT04_IMPLEMENTATION_RECORD.md:309` 悬空 `见 §4.21` 引用、在 `host_allowlist_test.go` 注释补列测试钩子 `providerHook`。
2. **剩余 Core 依赖（均非 HB-S08 阻塞，不重开 Core `9ccc2007`）**：
   - 既有登记：`DT04-CR-03`、`04`、`05`、`07`、`10`、`11`、`12`、`13`（搜索）、`14`、`15`、`CORE-REQ-02/16a/16b/16c/17/18/19`、Core V12-01 P2 跨进程原子写、`P4_DEFERRED_DEBUG_START`。
   - 本轮新增：`DT04-CR-16`（`HB-D03` 持久 Steer 关联键，已登记）；`HB-D14` 忠实 Hub Retry 保留 `HostIntentLimits`（待规划者在 `CORE_REQUIREMENTS_REGISTER.md` 分配正式编号）。
3. **冻结场景覆盖**：
   - `WS-01`、`SES-01`、`SES-02`（附 `HB-D14` 能力边界说明）、`SES-03`、`SES-04`（真实跨 OS 进程）、`APR-01`、`PERM-01/02`、`TAB-01`（真实 WKWebView + Core `9ccc2007` `m1-s0/15-running-close-reopen` 实证）、`HB-UNK-01`、`LIFE-01/02`（Embedded 现状）、`HB-RC3-01..05`，以及 HP-P1C Delete / Canonical Workspace / Scoped Stream（附 `DT04-CR-16` 声明）/ V12-01 均已达成消费者侧验收要求。
4. **`directAllowlist` 与 Manifest 结论**：
   - 193 个 Wails 绑定三份清单完全对齐（`193/193/193`），18 个 `MIGRATED_HOST` 调用链与 6 项 Capability 撤权零回落负例均通过，`ControlHub` 新增的只读 `GetSessionRow` 预检已准确登记，全仓零未登记直连或间接函数旁路。
5. **证据充分性**：
   - `bench/evidence/desktop-hb-s08-remediation-20261202/` 974 项 `SHA256SUMS` 全通过，18 份顶层日志全部绑定干净 `d532569` × Core `9ccc2007`（`dirty: no`），含 `first-run-953fb88/` 失败留痕、Playwright 260/260 与 7 套真实 Core 打包 WKWebView 探针；配合本轮 Neon 5 份独立验证与负例探针日志，证据充分可靠（已如实标注单点 red 日志未逐项落盘及 `HB-D14` 限额未自动保留）。
6. **是否建议进入总体 HB-S08 最终裁决**：
   - **是 — 建议在 GPT-6.2 Sol 独立整改主审同步完成后，由总体规划者汇总两份独立报告进入 HB-S08 最终裁决。**

---

## 3. 严格边界声明

- 本报告仅构成 Gemini Neon XHigh 消费者契约与证据维度的独立审核结论，**不签署 Core HP-P2 授权**，不自动进入 HP-P2，不合并 `main`，不修改版本或 Tag，未改动任何 Desktop 生产代码、Core 仓库、Sol/Opus 工作树或历史原始审核报告。
