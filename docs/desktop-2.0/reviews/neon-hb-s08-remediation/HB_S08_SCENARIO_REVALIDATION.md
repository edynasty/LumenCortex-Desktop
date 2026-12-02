# HB-S08 Frozen Consumer Scenarios & HP-P1C Boundary Revalidation (d532569)

- **复核候选**：Desktop `d532569eb19ff530e9d13af68ff0b1bf2ba48787`（Tree `65c1da3c8a174faaa04a51d123fb30ebd0c45106`）× Core `9ccc20075de0f07d472e2d250348a4cb66df616c`
- **原则**：有效历史独立证据明确标注继承；本轮整改触及的所有场景均经实证复验；严格区分真实 Core / 真实 OS 进程 / 真实 WKWebView 与 Vitest / Playwright 模拟覆盖。

---

## 1. HB-S08 冻结消费者场景复核矩阵

| 场景 ID | 前轮状态（Neon / Sol） | 本轮复验裁决 | 复验依据与真实性（真实 Core / OS 进程 / WKWebView vs Mock） | 残余边界 / 说明 |
|---|---|---|---|---|
| **WS-01** | FAIL (`NEON-F02`) / REVISE (`HB-D01`, `HB-D10`) | **PASS** | 真实 Core `9ccc2007` + 真实 App：`TestHBS08_WS01_AliasOpensTheCanonicalProjectIdempotently`、`TestHBS08R_WS01_ReopenKeepsTheRunStreamAndTerminal`、`TestHBS08R_FailedOpenKeepsTheOpenProject`、`TestReopenAppliesTheDebugSettingOnlyWithoutARun` + Neon Probe 2b（`logs/03`, `logs/05`）：别名/规范路径重开保持在途 run、Hub 流与终端，失败打开不切换原项目，调试器设置变更仅在无活跃 run 时重建。 | 无 |
| **SES-01** | PASS / REVISE (`HB-D11`, `HB-D13`, `HB-D15`) | **PASS** | 真实 Core `9ccc2007` + 真实 App：`TestHBS08_SES01_PresentationPersistsAcrossApps`、`TestHBS08R_ComposerCreateRefusesWhatCoreCannotCarry`、`TestHBS08R_CreatedSessionKeepsItsIdentityWhenTheRowReadFails`、`TestV12ArchiveOfARunningSessionWritesNothing`（`logs/03`）；前端 `sessions-model.test.ts`（23 例）与 `useAllSessions.test.ts`（3 例）（`logs/04`）证实 byte-short `sessionsMore` 合并与 5,000 跨界截断上报。 | 无 |
| **SES-02** | FAIL (`NEON-F01`) / REVISE (`HB-D09`, `HB-D14`, `HB-D07`) | **PASS（附 `HB-D14` 能力说明）** | 真实 Core `9ccc2007`：`TestHBS08_SES02_StartReceiptHistoryAndRow`、`TestStartLostAnswerReconcilesFromTheReceipt`、`TestHBS08R_StartProviderFactoryDoesNotDeadlockAQueuedWriter`、`TestHBS08R_ReconciledStartRefusalsKeepTheirTypedReason` + Neon Probe 1（`logs/03`, `logs/05`）：3 类 `CodeInternal` 结构化拒绝全部恢复，Start 锁序无死锁，丢失回执对账安全。 | `HB-D14`：顶层 Hub Retry 已在后端安全拒绝（`retry_in_thread`），不静默放开限额；对话内重试按当前窗口设置发起新 `ContinueAgent`（非自动继承原 Run 限额），完整忠实 Hub Retry 属 Core 后续契约需求。 |
| **SES-03** | FAIL (`NEON-F03`) / REVISE (`HB-D06`) | **PASS** | 真实 Core `9ccc2007`：`TestHBS08_SES03_ExactStopNeverStopsAReplacementRun`、`TestHostStopWithoutGrantLeavesTheRunRunning`（`logs/03`）；前端 `useAgentActions.test.ts`、`useAgentHub.recovery.test.ts`、`TaskDetail.test.tsx` + Neon Probe 3（`logs/04`, `logs/05`）：全部 3 个 `CancelSubtree` 入口均正确消费并呈现 `StopOutcome`。 | 诚实注明：单 Run 精确 Stop 仍经 `DEFERRED_P3` `ControlHub`，子树 Stop 走 Host `CancelSubtree`。 |
| **SES-04** | PASS / PASS | **PASS（真实跨 OS 进程）** | 真实 Core `9ccc2007` + 真实 OS 子进程（`os/exec` 重入不同 PID 且子进程退出后重开）：`TestHBS08_SES04_ResumeAfterAProcessExit`（`logs/03`）独立复跑 PASS；`TestHBS08_SES04_FirstProcess` 的 `SKIP` 属子进程入口设计如此，未以同进程重建冒充跨进程恢复。另打包探针 `m1-s0`（`pid 86940 -> 87986`）与 `m3-panel`（`pid 95257 -> 97292`）亦证实真实重启。 | 无 |
| **APR-01** | PASS / REVISE (`HB-D07`) | **PASS** | 真实 Core `9ccc2007`（继承 + 复跑）+ 打包探针 `m2-a3`（7/7，`d532569`）+ 前端 `PulseInbox.test.tsx` & `useAgentActions.test.ts`（`logs/04`）：收件箱与对话两条审批入口在 `StartOutcomeUnknown` 时均清晰说明“运行可能已开始”、重读状态、不重发审批或 Start。 | 无 |
| **PERM-01 / PERM-02** | PASS / REVISE (`HB-D05`) | **PASS** | 真实 Core `9ccc2007`（Opus `08-host-focused-race.log` + Neon Probe 6 撤权无回落）+ 前端 `ToolPermissionsPanel.test.tsx`（7/7，`logs/04`）：草稿绑定编辑时 revision/base，`rebasePermissions` 三方集合重放保住并发限制，首读前禁止编辑与保存。 | 无 |
| **TAB-01** | EVIDENCE_GAP (`NEON-F04`) / PASS | **PASS（真实 WKWebView + Core 实证）** | 打包 WKWebView 真实 Wails/Embedded + Core `9ccc2007` 探针 `probe/m1-s0/artifacts/report.json`（step `15-running-close-reopen`）：关闭运行中会话 Tab 无弹窗（`dialogs: 0`）、1.5 s 后仍运行（`stillRunning: true`）、自然完成（`finished: "completed"`）、重开可见完整回复（`replyTail: " part 37 part 38 part 39"`）；另 Playwright `09-playwright.log` 260/260 绑定精确 `d532569` 覆盖壳层切换零写调用。 | 如实记录：探针为 WKWebView DOM 驱动输入，非 macOS 全局系统键盘 UAT；原生 Accessibility 限制与通知中心横幅干扰已如实归档（`m2-a1b-run1-notification-covered`）。 |
| **HB-UNK-01** | PASS / PASS | **PASS（继承 + 复验）** | `sessions-model.test.ts`（23/23，`logs/04`）+ 历史独立证据 + `02-vitest.log`（1435/1435 on `d532569`）：未知会话状态独立中性，不归入 `completed`/`idle`/`review-ready`。 | 无 |
| **LIFE-01 / LIFE-02** | PASS / PASS | **PASS（Embedded 现状）** | 真实 Core `9ccc2007`：`TestHBS08R_SwitchToAnotherProjectStillStopsTheRun`（`logs/03`）+ Opus `08-host-focused-race.log`（`LIFE01`/`LIFE02` PASS）+ 打包探针 `m1-s0` step 16–18（跨项目切换询问 -> 取消保留 -> 确认停止 `interrupted`、`activeRuns: 0`）。未套用未来 Daemon detach 语义。 | 无 |
| **HB-RC3-01..05** | PASS / REVISE (`HB-D08`) | **PASS** | 真实 Core `9ccc2007`：`logs/02` 全部 10 项基线/allowlist/manifest/DTO/schema/limits/refusal 门禁 PASS；`HB-RC3-05` 前端 `PageBar.test.tsx` & `ThreadOutcome.test.tsx`（`logs/04`）证实子会话已移除普通 Start/Resume/Retry 并提示从父任务重跑，Core fail-closed 负例保留。 | 无 |

---

## 2. 受影响 HP-P1C 消费者侧安全边界复核

| HP-P1C 安全域 | 前轮状态 | 本轮复验裁决 | 复验依据与残余边界 |
|---|---|---|---|
| **Delete** | PASS / REVISE (`HB-D04`) | **PASS** | 真实 Core `TestHostDeleteRefusesWithoutGrantAndNeverFallsBack`、`TestHostDeleteStaleDiscardAndRedelete` + Neon Probe 6（`logs/03`, `logs/05`）+ `WorktreeCleanupDialog.test.tsx`（`logs/04`，异步实例守卫防跨会话覆写）。Active Job Guard 与 `cleanup_pending` 崩溃恢复诚实继承 Core `9ccc2007` 证据。 |
| **Canonical Workspace** | FAIL (`NEON-F02`) / REVISE (`HB-D12`) | **PASS** | 真实 Core `TestHBS08R_AliasRetargetKeepsDesktopPathsOnTheOpenProject` + Neon Probe 2（`logs/03`, `logs/05`）：别名重指后 Host 与全部 Desktop 本地路径（`WorkspacePath`/`ConfigState`/`TrustWorkspace`/`NormalizeContextPaths`/`RevealInFinder`/`SessionCheckoutRoot`/`TerminalStart`）均坚守原规范目录 `dirA`。Core 内部 checkout/lease 保护继承 Core 证据。 |
| **Scoped Stream / History** | PASS / REVISE (`HB-D02`, `HB-D03`) | **PASS（附 `DT04-CR-16` 声明）** | 真实 Core `TestHubStream*` + `TestHostEventsHistoryRefusesANewerEventSchema`（`logs/03`）+ 前端 `useHubStream.test.ts`（12 例）& `useAgentHub.recovery.test.ts`（10 例）+ Neon Probe 4（`logs/04`, `logs/05`）：流空洞触发有界历史重放不再越过 Steer/Output 状态，超限/reset 诚实报告 `eventsLost` + `unknown`；无法关联的真实 `agent.steer.applied` 安全降级为 `unknown`（7/7 不变量通过）。**精确缺口**：单条 Steer 的 `applied` 精确关联受 Core `9ccc2007` 限制，已登记 `DT04-CR-16`（P2）。 |
| **V12-01 会话展示写安全** | PASS / PASS | **PASS** | `TestV12PresentationPatchesNeverLandInsideADelegationWrite`（7 子用例 `-race` PASS，Opus `08`）+ `TestV12ArchiveOfARunningSessionWritesNothing`（`logs/03`，验证 `ErrArchiveActive` & `ErrRunHeld` 映射）。同进程互斥边界诚实记录，不冒充 Core 跨进程原子写。 |
