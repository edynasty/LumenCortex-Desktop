# Desktop HB-S08 Evidence Bundle Validation & Independent Execution Report

- **提交方证据包**：`/Users/tangxingpeng/IdeaProjects/me/LumenCortex/bench/evidence/desktop-hb-s08-dt04-9ccc200-20261202`
- **本轮独立审核证据包**：`/Users/tangxingpeng/IdeaProjects/me/LumenCortex/bench/evidence/desktop-hb-s08-neon-independent-review-20261202`

---

## 1. 提交方证据包完整性与哈希核对

| 检查项 | 结果 | 详情 |
|---|---|---|
| Core 契约源文件哈希（`ACCEPTED_CONTRACT_SOURCE_SHA256SUMS`） | **PASS（146/146 OK）** | 在干净的 `wt/core-hb-s08-consumer-9ccc200`（Commit `9ccc2007` / Tree `e5937582`）上独立校验通过（`logs/01-candidate-and-hash-verification.log`）。 |
| Core 交接包 `SHA256SUMS` | **PASS（4/4 OK）** | `CORE_CONSUMER_ACCEPTANCE_RULING.{json,md}`、`CORE_CONSUMER_HANDOFF.md`、`ACCEPTED_CONTRACT_SOURCE_SHA256SUMS` 均 OK。 |
| Desktop 证据包 `SHA256SUMS` | **PASS（703/703 OK）** | `desktop-hb-s08-dt04-9ccc200-20261202/SHA256SUMS` 全部 703 项文件哈希校验通过。 |
| `go.mod` 与 Core 9ccc200 模块解析 | **PASS** | `01-module-resolution.log` 与本轮独立 `go list -m -json` 一致：`Replace.Dir` 为 `wt/core-hb-s08-consumer-9ccc200`，执行后 `go.mod`/`go.sum` 自动恢复无脏改动。 |

---

## 2. `1d3a1dd..255cba5` 差异与日志可追溯性审计

独立核对 `git diff --stat 1d3a1ddbded109c8e2d4b956c5f8a8d5b12a19ab..255cba5cc290209cf37c757feecffb7b1b5c0643` 确认该增量仅触及 11 个文件，**零 Go/TS 生产代码改动**：
- 文档 5 份：`DT04_IMPLEMENTATION_RECORD.md`、`ADAPTER_MIGRATION.md`、`CORE_REQUIREMENTS_REGISTER.md`、`REVIEW_LEDGER.md`、`DT_FINDING_DISPOSITION.md`
- 测试 2 份：`internal/backend/start_reconcile_test.go`（新增）、`frontend/visual-tests/home.spec.ts`（修复 Host 行形状）
- 探针脚本 4 份：`scripts/ui-probe/scenarios/m2-a1/11-archived.js`、`m2-a1b/04-pinned.js`、`07-archived.js`、`08-undone.js`

然而，核对 `desktop-hb-s08-dt04-9ccc200-20261202/logs/` 原始日志后发现以下**实质性证据缺口**（汇总记入 **`HBS08-NEON-F04`**）：

| 日志 / 证据项 | 提交方声明 | 实际原始日志核查结果 | 判定 |
|---|---|---|---|
| `20-final-tsc.log` ~ `29-final-probe-build.log` | `1d3a1dd` 全量回归通过 | 全部采集自 **`1d3a1dd`** 且头部记录 **`dirty=1`**；文档解释唯一改动是 Wails 构建删除 `frontend/dist/.keep`，但原始日志未附 `git status --short` 留痕证明无其他改动。 | 证据不完整（需干净工作树留痕） |
| `23-final-playwright.log` & `23b-final-playwright-rerun.log` | `23` 缺 Chromium headless shell（环境）；重跑 `23b` `259/260`，修正 `home.spec.ts` 后 `5/5` | `23` 确为浏览器二进制缺失；`23b` 确为 **`1 failed (home.spec.ts) / 259 passed, rc=1`**（在 `1d3a1dd` 上）。**但 `logs/` 中完全缺失 `home.spec.ts` 修复后 `5/5` 的原始日志**！绝不得将 `1d3a1dd` 的 `259/260` + 无日志的 `5/5` 口头表述视作 `255cba5` 的全量 `260/260` 通过。 | **缺失原始日志（F04）** |
| `15-start-reconcile-red-resend-mutation.log` 与 `start_reconcile_test.go` 绿跑 | "`TestStartLostAnswerReconcilesFromTheReceipt` 在该候选之后提交，单独 `-race` 通过" | `logs/` 中**只有红变异失败日志 `15-*`**，完全没有 `TestStartLostAnswerReconcilesFromTheReceipt` 通过的原始绿日志（所有绿 Go 日志 `26`–`28` 均在 `start_reconcile_test.go` 提交前的 `1d3a1dd` 上生成）。 | **缺失原始日志（F04）**（本轮已独立补跑验证 PASS） |
| 打包应用探针 `30-probe-*.log` 与 `probe/` | `smoke` 5/5、`m2-a3` 7/7、`dt07-thread` 4/4、`m2-a1` 13/13、`m2-a1b` 重跑 9/9 | 核查 6 份 `report.json` 属实（`m2-a1b` 首跑步骤 8 确为 macOS 通知中心横幅遮挡，属环境限制，重跑 9/9 通过）。**但 `scripts/ui-probe/scenarios/m1-s0/15-running-close-reopen.js` 未在 `9ccc200` 上执行**，致使 `TAB-01` 缺乏真实 Core 运行持续性证据。 | 既有 5 套探针属实；`TAB-01` 探针缺失（F04） |
| `28-final-host-focused.log` 中的 `1 SKIP` | "SES-04 子进程入口，设计如此" | 核查 `host_hbs08_scenarios_test.go` 属实：`TestHBS08_SES04_FirstProcess` 仅在环境变量 `LCX_HBS08_SES04_CHILD=1` 时由 `TestHBS08_SES04_ResumeAfterAProcessExit` 通过 `os/exec` 派生执行，顶级 `go test` 跳过该辅助入口是合理的。 | **PASS（SKIP 合理）** |

---

## 3. 本轮独立验证测试与隔离实测复现摘要

本轮在不修改 Desktop 生产代码、不修改 Core 代码、不干扰其他工作树（`wt/desktop-2.0-hb-s08-neon` 始终干净）的前提下，执行了 5 组独立验证并将全部原始日志归档至 `/Users/tangxingpeng/IdeaProjects/me/LumenCortex/bench/evidence/desktop-hb-s08-neon-independent-review-20261202/logs/`：

| 原始日志 | 测试内容与环境 | 结果 | 关键产出 |
|---|---|---|---|
| `01-candidate-and-hash-verification.log` | Desktop/Core SHA & Tree 核验、146 Core 契约哈希、4 交接包哈希、703 Desktop 证据哈希、`with-local-core.sh` 模块解析 | **PASS (`EXIT_CODE=0`)** | 全部哈希 OK；Go 4 个 Core 包均解析至 `wt/core-hb-s08-consumer-9ccc200`；`dirty_after=0`。 |
| `02-allowlist-baseline-wire.log` | 7 项契约/门禁测试（`TestHostDirectAllowlist`, `TestHostBaselineWailsBindings`, `TestHostBaselineEmitSites`, `TestWireTypesMatchGoDTOs`, `TestBridgeDeclaresExactlyTheBoundAppMethods`, `TestSchemaIdentityWithCore`, `TestFrontendStartRefusalsMatchTheBridge`） | **PASS (`EXIT_CODE=0`)** | 7/7 PASS，无未登记直连，DTO/Bridge/Schema 均对齐；`dirty_after=0`。 |
| `03-hbs08-and-host-race.log` | 干净 `255cba5` + Core `9ccc2007` 下全部 HB-S08、Host、V12-01、`start_reconcile_test.go`、Delete、ToolPolicy、HubStream、Worktree `-race` 回归 | **PASS (`EXIT_CODE=0`)** | **57 PASS + 1 设计 SKIP**（`TestHBS08_SES04_FirstProcess`），含 `TestStartLostAnswerReconcilesFromTheReceipt` `-race` PASS；`dirty_after=0`。 |
| `04-frontend-targeted-vitest.log` | 独立临时副本内以锁文件精确依赖运行 18 个前端 Host 消费者 Vitest 测试文件 | **PASS (`EXIT_CODE=0`)** | **18 files / 272 tests PASS**（覆盖 `useHubStream`, `TimelineView`, `useTimelineEvents`, `useAgentActions`, `useSessionMaintenanceActions`, `ToolPermissionsPanel`, `WorktreeCleanupDialog`, `PulseInbox`, `sessions-model`, `useSessionsPage`, `ThreadSignals`, `MessageItem`, `workflow-gate`, `session-phase`, `error-presentation`, `execution-tasks`, `useWorkspaceCommands`）。 |
| `05-independent-reproducers.log` | 隔离 `/tmp` 副本针对真实 Core `9ccc2007` 运行 3 组缺陷复现证明 + 4 项正反契约权限分离检查（运行后自动销毁临时目录） | **PASS (`EXIT_CODE=0`, 缺陷全部复现)** | ① **F01 实证**：`credential_missing`/`invalid_configuration`/`retired_configuration` 3/3 被 Desktop `StartAgent` 丢弃为裸 `INTERNAL`（对照 `unknown_model` 正常）；② **F02 实证**：别名重指后 `TrustWorkspace` 信任 `dirB`、`ConfigState` 读 `dirB`、`NormalizeContextPaths` 拒 `dirA` 纳 `dirB`、`RevealInFinder` 打开 `dirB/same.txt`、WS-01 重开杀死 `term-1`；③ **F03 实证**：`useAgentHub().cancelWorker` 对 `elsewhere:1` 与 `unknown:1,truncated:true` 均返回 `true` 且 `notice==""`, `error==""`；④ **权限分离 4/4 PASS**：`PatchPresentation` 写无读权限分离、`StartAgent` 无 `CapExecutionIntent` (`PERMISSION_DENIED`)、无 `CapStartRefusals` (`NOT_SUPPORTED`)、无 `sessions.read.v1`（启动 1 次并填 `ReadError`）。`neon_dirty=0`, `core_dirty=0`。 |
