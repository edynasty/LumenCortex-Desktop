# Remediation Evidence Authenticity & Independent Verification Report

- **待审整改证据包**：`/Users/tangxingpeng/IdeaProjects/me/LumenCortex/bench/evidence/desktop-hb-s08-remediation-20261202/`
- **本轮独立审核证据包**：`/Users/tangxingpeng/IdeaProjects/me/LumenCortex/bench/evidence/desktop-hb-s08-neon-remediation-review-20261202/`

---

## 1. Opus 整改证据包真实性审计（§9）

| 审计维度 | 核查结果 | 实证细节 |
|---|---|---|
| `SHA256SUMS` 完整性 | **PASS（974/974 OK）** | 独立运行 `shasum -a 256 -c SHA256SUMS` 全部 974 项匹配（`logs/01-candidate-hashes-and-module.log`）。 |
| Commit / Tree / Core SHA / `dirty` 绑定 | **PASS** | 抽查 `logs/01`–`11` 全部 18 份顶层日志，每份均以精确头部记录 `commit: d532569eb19ff530e9d13af68ff0b1bf2ba48787`、`tree: 65c1da3c8a174faaa04a51d123fb30ebd0c45106`、`core: 9ccc20075de0f07d472e2d250348a4cb66df616c`、`git status --short: <clean>`、`dirty: no` 及结尾 `# rc=0`（除 `11-probe-m2-a1b-run1.log` 如实保留 `# rc=1`）。唯一 `-dirty` 标记仅出现在 `10-probe-build.log` 内部 Wails 编译输出（因 Wails 编译删除并随后恢复被跟踪的 `frontend/dist/.keep`），构建前后工作树均干净。 |
| 首次失败日志保留（`first-run-953fb88/`） | **PASS** | 完整保留 `953fb88`（Tree `f90fc7d6`）首跑失败的 `06-go-test.log` & `07-go-race.log`（`# rc=1`），如实显示 `TestProgramDebugHostFollowsTheSettingAtOpen`（幂等重开令调试页重建失效）及 2 项 `files_test.go` 规范路径断言失败；后续 `d532569` 修复后全绿。 |
| Playwright 最终候选绑定 | **PASS（260/260）** | `09-playwright.log` 在干净 `d532569` 上运行 `npx playwright test --reporter=line`，实录 `260 passed (6.2m)`、`# rc=0`。 |
| 打包 WKWebView 探针与环境限制记录 | **PASS（7 套全过，环境干扰如实保留）** | 逐一抽查 8 份 `probe/*/artifacts/report.json`：`smoke` 5/5、`m1-s0` 26/26（含 `15-running-close-reopen` 与真实 OS 重启 `pid 86940 -> 87986`）、`m2-a3` 7/7、`dt07-thread` 4/4、`m2-a1` 13/13、`m3-panel` 14/14（含真实重启 `pid 95257 -> 97292`）、`m2-a1b` 重跑 9/9；首跑失败目录 `m2-a1b-run1-notification-covered`（macOS 通知中心横幅遮挡点击）原样保留未删改。 |
| 红→绿与变异证据诚实性核查 | **PASS（附诚实记录）** | `README.md:35-37` 诚实声明本次各单点修复的 red 运行是在提交前交互执行，未在 `desktop-hb-s08-remediation-20261202/logs/` 中逐项归档独立红日志；同时，① `first-run-953fb88/` 留存了真实回归失败日志，② 前轮 Neon `05-independent-reproducers.log` 与 Sol `10`/`11`/`13`/`20` 已留存 `255cba5` 上的真实红态复现日志，③ 本轮 Neon `logs/05` 在 `d532569` 上用同一组探针独立复验转绿。另注意到 `08-host-focused-race.log` 的 `-run` 正则未匹配 `TestStartLostAnswerReconcilesFromTheReceipt`（但全量 `06-go-test.log` 与 `07-go-race.log` 覆盖全部包内测试，且本轮 Neon `logs/03` 单独 `-v` 验证其 PASS）。 |

---

## 2. 12 项必查整改专题逐项原始证据抽查（§9）

| # | 必查专题 | 原始日志 / 源码 / 独立复验落点 | 证据充分性 |
|---|---|---|---|
| 1 | Workspace 同项目重开 | Opus `08-host-focused-race.log` (`TestHBS08R_WS01_ReopenKeepsTheRunStreamAndTerminal`, `TestReopenAppliesTheDebugSettingOnlyWithoutARun`) + Neon `logs/03`, `logs/05` Probe 2b | **充分** |
| 2 | 失败打开不切换 | Opus `08` (`TestHBS08R_FailedOpenKeepsTheOpenProject`) + `02-vitest.log` (`useProjectSwitch`, `useWorkspaceController`) + Neon `logs/03`, `logs/04` | **充分** |
| 3 | alias retarget | Opus `08` (`TestHBS08R_AliasRetargetKeepsDesktopPathsOnTheOpenProject`) + Neon `logs/03`, `logs/05` Probe 2（覆盖 `WorkspacePath`/`ConfigState`/`TrustWorkspace`/`NormalizeContextPaths`/`RevealInFinder`） | **充分** |
| 4 | Start 锁序 | Opus `07-go-race.log` & `08` (`TestHBS08R_StartProviderFactoryDoesNotDeadlockAQueuedWriter`) + Neon `logs/03`（0.45s 无死锁） | **充分** |
| 5 | 结构化拒绝 | Opus `08` (`TestHBS08R_ReconciledStartRefusalsKeepTheirTypedReason` 3 子用例 + 丢答对照) + Neon `logs/03`, `logs/05` Probe 1（3/3 实测通过） | **充分** |
| 6 | 事件游标 | Opus `02-vitest.log` + Neon `logs/04` (`useHubStream.test.ts` 12 例、`useAgentHub.recovery.test.ts` 10 例) + `03` (`TestHostEventsHistoryRefusesANewerEventSchema`) + Neon `logs/05` Probe 4 | **充分** |
| 7 | CAS | Opus `02-vitest.log` + Neon `logs/04` (`ToolPermissionsPanel.test.tsx` 7 例) + Neon `logs/05` Probe 6（撤权拒绝无回落） | **充分** |
| 8 | Delete 异步目标 | Opus `02-vitest.log` + Neon `logs/04` (`WorktreeCleanupDialog.test.tsx` 4 例，反序 Promise 防串目标) + `logs/03` & `05`（Delete 撤权/过期丢弃/重删） | **充分** |
| 9 | StopOutcome | Opus `02-vitest.log` + Neon `logs/04` (`useAgentHub.recovery.test.ts`, `TaskDetail.test.tsx`, `useAgentActions.test.ts`) + Neon `logs/05` Probe 3 | **充分** |
| 10 | Child Resume | Opus `02-vitest.log` + Neon `logs/04` (`PageBar.test.tsx` 2 例、`ThreadOutcome.test.tsx` 12 例) + 历史 Core fail-closed 负例 | **充分** |
| 11 | Retry 限制 | Opus `08` (`TestHubControlPlaneDrivesARealRun` 仅证顶层 Hub Retry 被 `retry_in_thread` 拒绝) + `AgentDetail.test.tsx`（仅证跳转对话）；**Neon `logs/05` Probe 5 实证对话内 Retry 使用当前窗口默认 `buildAgentConfig`，不保留原失败 Run 限额** | **安全拒绝充分；原限额保持无证据 -> 判 `PARTIALLY_FIXED`** |
| 12 | Session 分页 | Opus `02-vitest.log` + Neon `logs/04` (`sessions-model.test.ts` 23 例、`useAllSessions.test.ts` 3 例) + `logs/03` (`TestHBS08R_ComposerCreateRefusesWhatCoreCannotCarry`、`TestHBS08R_CreatedSessionKeepsItsIdentityWhenTheRowReadFails`) | **充分** |

---

## 3. 本轮 Neon 独立验证日志索引

所有日志位于 `/Users/tangxingpeng/IdeaProjects/me/LumenCortex/bench/evidence/desktop-hb-s08-neon-remediation-review-20261202/logs/`，全部基于干净 `d532569` × Core `9ccc2007` 执行（`wt_dirty=0`, `core_dirty=0`, `EXIT_CODE=0`）：

1. `logs/01-candidate-hashes-and-module.log` — 候选 SHA/Tree、146 Core 契约哈希、974 Opus 证据哈希与 `go list` 模块解析验证。
2. `logs/02-manifests-allowlist-wire-schema.log` — 10 项契约/清单/allowlist/Wire DTO/Core schema/limits/refusal 同步门禁测试（10/10 PASS）。
3. `logs/03-targeted-contract-and-remediation-go.log` — 24 PASS + 1 设计 SKIP（覆盖全部 `TestHBS08R_*`、`TestHBS08_*`、`start_reconcile_test.go`、`EventsHistory` schema 校验、`HubControlPlane`、`V12`、`ReopenApplies`、Capability 撤权测试）。
4. `logs/04-targeted-frontend-remediation-vitest.log` — 隔离临时副本运行 15 个整改前端 Vitest 文件（**15 files / 136 tests PASS**）。
5. `logs/05-independent-negative-and-revalidation-probes.log` — 隔离临时副本运行 6 组独立复验与负例探针（F01 3/3 恢复、F02 别名重指隔离 + WS-01 保留终端、F03 `cancelWorker` `StopOutcome`、HB-D03 7/7 安全降级不变量、HB-D14 对话重试限额反例、Capability 6 项撤权零回落矩阵，全绿 `EXIT_CODE=0`）。
