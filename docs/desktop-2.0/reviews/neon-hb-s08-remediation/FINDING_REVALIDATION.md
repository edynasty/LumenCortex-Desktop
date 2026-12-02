# HB-S08 All 21 Original Findings Revalidation Ledger (Neon)

- **复核候选**：Desktop `d532569eb19ff530e9d13af68ff0b1bf2ba48787`（Tree `65c1da3c8a174faaa04a51d123fb30ebd0c45106`）× Core `9ccc20075de0f07d472e2d250348a4cb66df616c`
- **状态集合**：`FIX_CONFIRMED` | `PARTIALLY_FIXED` | `NOT_FIXED` | `NEW_FINDING` | `BLOCKED_BY_CORE` | `EVIDENCE_INSUFFICIENT`
- **覆盖完整度**：全部 **21 项**原始 Finding（Neon 6 项 + Sol 15 项）逐一映射，零遗漏；重复根因交叉标注但保留全部独立 ID。

---

## 一、Neon 原始 Finding（6 项：`HBS08-NEON-F01` – `F06`）

### 1. `HBS08-NEON-F01`（原 P1）— **`FIX_CONFIRMED`**
- **原始缺陷**：`(*hostAdapter).start` 对 `RetryAfterReconcile` 调用 `CommandReceipt` 时直接覆盖原 `err`，导致 Host API 1.2 全部 3 类 `CodeInternal` 拒绝原因（`credential_missing`、`invalid_configuration`、`retired_configuration`）丢失 `StartRefusalDetails` 退化为裸 `INTERNAL`。
- **Opus 实际修复**：保留首次 `StartIntent` 错误为 `startErr`；经 `CommandReceipt` 证实 `PhaseRejected` 后通过 `rejection(receipt.Error, startErr)` 在错误码、重试策略与消息三元组一致且回执无 `Details` 时保留 `startErr` 的 `StartRefusalDetails`；丢答后回执拒绝仍保持裸 `INTERNAL`。
- **生产代码位置**：`internal/backend/start_intent.go:178-227`（`(*hostAdapter).start`、`rejection`）。
- **对应测试**：`internal/backend/hbs08_remediation_test.go:76-153`（`TestHBS08R_ReconciledStartRefusalsKeepTheirTypedReason` 覆盖 3 类原因的 Start/Continue + 丢答回执对照）；`frontend/src/lib/error-presentation.test.ts`。
- **真实消费者证据**：Opus `08-host-focused-race.log` PASS；Neon 独立 `logs/03-targeted-contract-and-remediation-go.log` 与隔离复验 Probe 1 `logs/05-independent-negative-and-revalidation-probes.log`（真实 Core `9ccc2007` 3/3 返回精确 `*StartRefusal`，`requests=0`）。
- **当前结论**：**`FIX_CONFIRMED`**。

### 2. `HBS08-NEON-F02`（原 P1；与 Sol `HB-D01` / `HB-D12` 同根因）— **`FIX_CONFIRMED`**
- **原始缺陷**：`Runtime.OpenWorkspace` 将未解析的 `filepath.Abs(alias)` 存入 `r.workspace`，导致别名重指后 `ConfigState`/`TrustWorkspace`/`NormalizeContextPaths`/`RevealInFinder`/`TerminalStart` 漂移至新目录，且 WS-01 别名幂等重开时 `state.Workspace != previous` 误杀活跃终端。
- **Opus 实际修复**：`Runtime.OpenWorkspace` 存入 Core `state.Workspace`（规范路径），新增 `sameDirectory` + `generation` 实现同项目幂等重开（仅在无活跃 run 且调试器设置变化时重建，`d532569`）；`App.OpenWorkspace` 在 `Generation()` 不变时直接返回保留全部流与终端。
- **生产代码位置**：`internal/backend/runtime.go:234-391`、`app.go:116-135`、`frontend/src/app/hooks/useProjectSwitch.ts:30-42`。
- **对应测试**：`host_hbs08_remediation_test.go:50-97,200-261`（`TestHBS08R_WS01_ReopenKeepsTheRunStreamAndTerminal`、`TestHBS08R_AliasRetargetKeepsDesktopPathsOnTheOpenProject`）；`internal/backend/dap_debugger_test.go`（`TestReopenAppliesTheDebugSettingOnlyWithoutARun`）。
- **真实消费者证据**：Neon 独立 `logs/03` 及 Probe 2 / Probe 2b（`logs/05-independent-negative-and-revalidation-probes.log`）：实测重指 `alias -> dirB` 后 `WorkspacePath`/`ConfigState`/`TrustWorkspace`/`NormalizeContextPaths`/`RevealInFinder` 全部坚守 `dirA`，WS-01 别名重开保持 `term-1` 存活。
- **当前结论**：**`FIX_CONFIRMED`**。

### 3. `HBS08-NEON-F03`（原 P2；与 Sol `HB-D06` 同根因）— **`FIX_CONFIRMED`**
- **原始缺陷**：Timeline `useAgentHub.ts:cancelWorker` 经通用 `act(...)` 丢弃 `CancelSubtree` 返回的 `StopOutcome` 并清空 `notice`/`error`，且 `TaskDetail.tsx` 不显示停止结果。
- **Opus 实际修复**：`useAgentHub.ts` 新增独立 `stopNotice` 状态，`cancelWorker` 调用 `stopOutcomeNotice(labels, await bridge.cancelSubtree(sessionId))` 写入 `stopNotice`；`TimelineView.tsx` 将 `stopNotice` 与 `error` 传入 `TaskDetail.tsx` 就地渲染（`danger` 用 `role="alert"`，`info` 用 `role="status"`）。
- **生产代码位置**：`frontend/src/components/timeline/useAgentHub.ts:80,319-324`、`TaskDetail.tsx:18-50`、`TimelineView.tsx:129-130`。
- **对应测试**：`useAgentHub.recovery.test.ts:104-120`（5 类 `StopOutcome` + 纯 `requested` 对照）、`TaskDetail.test.tsx:11-17`。
- **真实消费者证据**：Neon 独立 `logs/04-targeted-frontend-remediation-vitest.log` 与 Probe 3（`logs/05` 实测 `elsewhere` -> `info`、`unknown+truncated` -> `danger`）。
- **当前结论**：**`FIX_CONFIRMED`**。

### 4. `HBS08-NEON-F04`（原 P2）— **`FIX_CONFIRMED`**
- **原始缺陷**：前轮 `255cba5` 证据包缺 `start_reconcile_test.go` 绿日志与 `home.spec.ts` `5/5` 日志；日志采集自 `1d3a1dd` 且 `dirty=1` 无 `git status` 留痕；`TAB-01` 缺失真实 Core 运行持续性探针。
- **Opus 实际修复**：在干净 `d532569`（`dirty: no`、`git status --short: <clean>`）上重新采集全套 18 份日志（含 `06-go-test.log`、`07-go-race.log`、`08-host-focused-race.log`、`09-playwright.log` 260/260），并补跑真实 Core `9ccc2007` 打包 WKWebView 探针 `m1-s0`（含 `15-running-close-reopen` 与真实 OS 重启 `pid 86940 -> 87986`），974 项 `SHA256SUMS` 全通过。
- **生产代码位置**：证据与测试工程交付（`bench/evidence/desktop-hb-s08-remediation-20261202/`、`DT04_IMPLEMENTATION_RECORD.md` §4.20）。
- **对应测试**：`01`–`11` 全量日志 + `probe/m1-s0/artifacts/report.json` + Neon `logs/01`–`05`。
- **真实消费者证据**：`probe/m1-s0/artifacts/report.json` step `15-running-close-reopen`（`dialogs: 0`, `stillRunning: true`, `finished: "completed"`, `replyTail: " part 37 part 38 part 39"`）；Playwright `260/260` 绑定精确 `d532569`。注：各单点修复的红跑为交互执行未逐项单存红日志（已如实记录于 `EVIDENCE_VALIDATION.md`，前轮 Neon/Sol 红日志及 `first-run-953fb88/` 覆盖核心红态基线）。
- **当前结论**：**`FIX_CONFIRMED`**。

### 5. `HBS08-NEON-F05`（原 P3）— **`FIX_CONFIRMED`**
- **原始缺陷**：`frontend-call-map.json` 缺 `GetHealth`（192 vs 193）；`DT04_IMPLEMENTATION_RECORD.md` §4.15 误称 `temperature` 由 Core 拒绝；`UpdateSessionUI` 的 `RUN_HELD` 未经映射导致前端未命中本地化文案。
- **Opus 实际修复**：刷新 `frontend-call-map.json` 至 193 项（含 `GetHealth` -> `useStorageHealth.ts`）并新增 `TestHostBaselineManifestsListTheSameBindings` 强校验；修正 §4.15 `temperature` 归因；`session_rows.go:205-215` 将归档 `RUN_HELD` 映射为 `ErrArchiveActive`、其他补丁映射为 `ErrRunHeld`，新增 `desktop-errors.json` 与 `error-presentation.ts` 本地化。
- **生产代码位置**：`docs/desktop-2.0/host-integration/frontend-call-map.json`、`host_baseline_bindings_test.go:546-596`、`internal/backend/session_rows.go:205-215`、`frontend/src/lib/desktop-errors.json`、`frontend/src/lib/error-presentation.ts:80-112`。
- **对应测试**：`TestHostBaselineManifestsListTheSameBindings`、`TestV12ArchiveOfARunningSessionWritesNothing`、`error-presentation.test.ts`。
- **真实消费者证据**：Neon `logs/02`、`03`、`04` 全部 PASS，三清单均为 193/193/193。
- **当前结论**：**`FIX_CONFIRMED`**。

### 6. `HBS08-NEON-F06`（原 P3 Observation）— **`FIX_CONFIRMED`**（含约定后置至 HP-P4 的子项 ④）
- **原始缺陷**：① `host_allowlist_test.go` 静态分析未追踪间接调用；② `EventsHistory` 未校验事件 `SchemaVersion`；③ `useAgentHub` 断流态单次读失败后停止轮询；④ `execution-capability.ts` 永久缓存（HP-P4 范围）。
- **Opus 实际修复**：① 在 `host_allowlist_test.go:9-16` 显式写明盲区与人工审计清单；② `host_events.go:88-106` 新增 `knownEventSchemas` 与 `ErrEventSchemaUnsupported` 对超版本事件页整体 fail-closed 拒绝；③ `useAgentHub.ts:22-36,166-225` 改为 3 s 翻倍至 30 s 封顶的指数退避重读；④ `execution-capability.ts` 维持约定后置 HP-P4。
- **生产代码位置**：`host_allowlist_test.go:9-16`、`internal/backend/host_events.go:88-106`、`frontend/src/components/timeline/useAgentHub.ts:22-36,166-225`。
- **对应测试**：`TestHostEventsHistoryRefusesANewerEventSchema`、`useAgentHub.recovery.test.ts:123-141`。
- **真实消费者证据**：Neon `logs/03` & `04` PASS；另手查确认 `runtime.go:72` 新增测试钩子 `providerHook` 生产态为 `nil`（零旁路，注释补列记入 `HBS08-NEON-R-F01`）。
- **当前结论**：**`FIX_CONFIRMED`**（④ 维持 HP-P4 后置）。

---

## 二、Sol 原始 Finding（15 项：`HB-D01` – `HB-D15`）

### 7. `HB-D01`（原 P1；与 `HBS08-NEON-F02` 关联）— **`FIX_CONFIRMED`**
- **原始缺陷**：WS-01 同项目经本名或别名重复打开会无条件重建 Engine/Supervisor/Host 并取消在途运行与 Hub 流。
- **Opus 实际修复**：`Runtime.OpenWorkspace` 在 `sameDirectory(abs, current)` 命中时直接返回 `r.State(ctx)`，保留 Engine/Supervisor/Host/运行/流/终端（唯一例外：`d532569` 允许调试器设置变化且 `len(state.ActiveRuns) == 0` 时重建，有 run 时绝不中断）；前端 `useProjectSwitch.ts` 同路径不弹确认框、同规范项目不调 `onSwitched()`；跨不同项目仍保持 LIFE-01 停止语义。
- **生产代码位置**：`internal/backend/runtime.go:295-357`、`app.go:116-135`、`frontend/src/app/hooks/useProjectSwitch.ts:30-45`。
- **对应测试**：`TestHBS08R_WS01_ReopenKeepsTheRunStreamAndTerminal`、`TestHBS08R_SwitchToAnotherProjectStillStopsTheRun`、`TestReopenAppliesTheDebugSettingOnlyWithoutARun`、`useProjectSwitch.test.ts`。
- **真实消费者证据**：Neon `logs/03`、`04`、`05`（Probe 2b）及 Opus `probe/m1-s0` step 16–18 全 PASS。
- **当前结论**：**`FIX_CONFIRMED`**。

### 8. `HB-D02`（原 P1）— **`FIX_CONFIRMED`**
- **原始缺陷**：Hub 流出现缺号/消费失败/溢出空洞时仅重读 `GetHubView`（不含 steers/output 状态）却将 `taken` 升为 `applied`，导致后续重连跳过仅由事件维护的 Steer/Output 状态。
- **Opus 实际修复**：`useHubStream.ts` 引入 `hole()` + `broken` 守卫，发生缺号/apply 抛错/held 溢出时拒绝继续接收当前流通知，按 `applied || taken` 游标发起有界历史重放（60 s 内最多 3 次 `MAX_RESYNCS`）；达到上限、无前序游标或收到 `reset` 时触发 `onLost()`，设置 `eventsLost=true`（`TimelineView.tsx:138` 展示丢失提示）并将排队 Steer 标为 `unknown`；`useAgentHub.ts` 对重放的 steer 与 output（按 `event.id` 去重）保持幂等。
- **生产代码位置**：`frontend/src/components/timeline/useHubStream.ts:10-18,81-214`、`useAgentHub.ts:132-160`、`TimelineView.tsx:138`。
- **对应测试**：`useHubStream.test.ts`（12 例）、`useAgentHub.recovery.test.ts:50-101`。
- **真实消费者证据**：Neon `logs/04`（12 + 10 例全 PASS），已覆核 Sol `10-cursor-negative` 同型故障注入序列（缺 seq 2 后重连游标停在 `c1` 并完整补回 `agent.steer.applied`）。
- **当前结论**：**`FIX_CONFIRMED`**。

### 9. `HB-D03`（原 P2）— **`BLOCKED_BY_CORE`**（Desktop 安全 `unknown` 降级已确认，精确关联需 Core `DT04-CR-16`）
- **原始缺陷**：真实 Host 投递的持久 `agent.steer.applied` 被 Core `journalPayloadStrings` 去掉 `commandId`，仅剩 `steerSeq`/`requestSeq`，UI 无法将排队 Steer 更新为已应用。
- **Opus 实际修复**：在 Core `9ccc2007` 上复现确认属 Core 契约缺口并正式登记 `DT04-CR-16`（P2）；Desktop 侧在 `useAgentHub.ts:121-128` 收到无 `commandId` 的 `agent.steer.applied` 时，将该 `sessionId` 下所有 `queued` 行安全降级为 `status: "unknown"`（`AgentDetail.tsx:139` 显示 `hubSteerUnknown`）。
- **生产代码位置**：`frontend/src/components/timeline/useAgentHub.ts:121-128`、`AgentDetail.tsx:139`、`docs/desktop-2.0/CORE_REQUIREMENTS_REGISTER.md`（`DT04-CR-16`）。
- **对应测试**：`useAgentHub.recovery.test.ts:81-88`；Neon Probe 4（`logs/05` 验证全部 7 项 §7 不变量）。
- **真实消费者证据**：Probe 4 实证不按顺序/时间/文本猜测、不跨 session 误更新、不把 `unknown` 显作 `applied`、不自动重发、新 Steer 使用全新 UUIDv4。精确单条关联仍需 Core 交付 `DT04-CR-16`。
- **当前结论**：**`BLOCKED_BY_CORE`**（Desktop 侧安全降级路径合规，不阻塞当前 HB-S08）。

### 10. `HB-D04`（原 P1）— **`FIX_CONFIRMED`**
- **原始缺陷**：`WorktreeCleanupDialog.tsx` 拒绝分支的异步 `inspectSessionWorktree` 回调无实例守卫，会话 A 迟到检查结果会覆写会话 B 的对话框状态与删除选项。
- **Opus 实际修复**：引入单调递增 `instance = useRef(0)`，每次 `sessionId` 变化或清理递增实例号，`useEffect`、`run()`、`refused()` 三个异步路径均以 `instance.current === mine` 守卫状态写入。
- **生产代码位置**：`frontend/src/components/worktree/WorktreeCleanupDialog.tsx:54-149`。
- **对应测试**：`WorktreeCleanupDialog.test.tsx`（可控 Promise 反序完成两次检查，验证 B 仅展示并提交自身选项）。
- **真实消费者证据**：Neon `logs/04`（4/4 PASS）。
- **当前结论**：**`FIX_CONFIRMED`**。

### 11. `HB-D05`（原 P1）— **`FIX_CONFIRMED`**
- **原始缺陷**：`ToolPermissionsPanel.tsx` 保存时使用最新 `saved.revision` 而非草稿编辑时的基线 revision，离开返回或冲突重读后会将旧草稿整包覆盖并发限制（解除他人禁用项）。
- **Opus 实际修复**：`PermissionsDraft` 绑定编辑时的 `revision` 与 `base` 禁用列表；`save()` 发送 `permissions.revision`（草稿自有 token）；新增 `loaded === workspace` `ready` 门禁阻止首读前编辑/保存；读到新策略时由 `rebasePermissions(draft, saved)` 执行三方集合重放，完整保留他人禁用项。
- **生产代码位置**：`frontend/src/components/extensions/ToolPermissionsPanel.tsx:131-234`。
- **对应测试**：`ToolPermissionsPanel.test.tsx`（7 例，含返回重放、冲突拒绝后重放、首读前禁保存、`rebasePermissions` 规则）。
- **真实消费者证据**：Neon `logs/04`（7/7 PASS），完整覆盖 Sol 冻结反例（r3 禁 `bash` + r4 禁 `lsp_rename` -> 保存同时提交 `["bash","lsp_rename"]` @ r4）。
- **当前结论**：**`FIX_CONFIRMED`**。

### 12. `HB-D06`（原 P2；与 `HBS08-NEON-F03` 同根因）— **`FIX_CONFIRMED`**
- **原始缺陷**：Timeline `useAgentHub.ts:cancelWorker` 丢弃 `StopOutcome` 并清空提示。
- **Opus 实际修复 / 代码 / 测试 / 证据**：同 `HBS08-NEON-F03`（`useAgentHub.ts:319-324`、`TaskDetail.tsx`、`TimelineView.tsx`；`useAgentHub.recovery.test.ts`、`TaskDetail.test.tsx`；Neon `logs/04` & `05` Probe 3）。
- **当前结论**：**`FIX_CONFIRMED`**。

### 13. `HB-D07`（原 P2）— **`FIX_CONFIRMED`**
- **原始缺陷**：审批已成立但后续 Start 出现 `StartOutcomeUnknown` 时，PulseInbox 误显“运行没有继续”，对话入口未走 `startFailed` 的工作区状态对账。
- **Opus 实际修复**：`useGateApprovals.ts:101-122` 独立识别 `unknown = left !== null && isStartOutcomeUnknown(String(err))`，经 `NeedsYouRow.tsx:22-26` 显示 `labels.gateStartUnknown`（说明运行可能已开始）并重读 `workflowSummary`，不重发审批或 Start；`useAgentActions.ts:219-225` 在对话审批入口命中 `isStartOutcomeUnknown` 时走 `startFailed` 重读 `bridge.state()` 与 `refreshCurrent`。
- **生产代码位置**：`frontend/src/components/sessions/useGateApprovals.ts:100-123`、`NeedsYouRow.tsx:22-26`、`frontend/src/app/hooks/useAgentActions.ts:219-225`。
- **对应测试**：`PulseInbox.test.tsx:173-187`、`useAgentActions.test.ts:322-336`。
- **真实消费者证据**：Neon `logs/04`（11/11 + 16/16 PASS）。
- **当前结论**：**`FIX_CONFIRMED`**。

### 14. `HB-D08`（原 P2）— **`FIX_CONFIRMED`**
- **原始缺陷**：已结束的 owned child 会话在 `PageBar` 与 `ThreadOutcome` 仍显示普通 Start/Resume/Retry 按钮（违反 `HB-RC3-05`）。
- **Opus 实际修复**：`session-ui.ts:15-22` 新增 `isChildSession`（判断 `parentSessionId` 或 `kind === "child"`）；`PageBar.tsx:86` 对子会话禁用 `startable`；`ThreadOutcome.tsx:59-66` 对子会话隐藏 Retry 按钮并渲染 `childRestartHint`（提示从父会话任务重跑），顶层会话不变，Core fail-closed 负例保留。
- **生产代码位置**：`frontend/src/lib/session-ui.ts:15-22`、`PageBar.tsx:86`、`ThreadOutcome.tsx:59-66`、`ThreadWorkspace.tsx:91`。
- **对应测试**：`PageBar.test.tsx`（2 例）、`ThreadOutcome.test.tsx`（12 例）。
- **真实消费者证据**：Neon `logs/04` PASS。
- **当前结论**：**`FIX_CONFIRMED`**。

### 15. `HB-D09`（原 P1）— **`FIX_CONFIRMED`**
- **原始缺陷**：`StartAgent` 持 `r.mu.RLock` 调用 Host，Core 同步回调 `providerFactory` -> `credentialResolver()` 二次请求 `r.mu.RLock`，当写者（`Close`/`OpenWorkspace`）在两次读锁间排队时因 Go `RWMutex` 公平策略发生确定性死锁。
- **Opus 实际修复**：`r.credentials` 固定在 `OpenWorkspace` 前初始化且生命周期内不可变，`credentialResolver()` 移除 `r.mu.RLock()`（完全无锁）；并新增 `r.lifecycle` 互斥锁串行化 `OpenWorkspace`/`Close`。
- **生产代码位置**：`internal/backend/runtime.go:53-56,156-164`。
- **对应测试**：`internal/backend/hbs08_remediation_test.go:26-63`（`TestHBS08R_StartProviderFactoryDoesNotDeadlockAQueuedWriter`，利用 `providerHook` 精确制造 `Close()` 写者排队交错）。
- **真实消费者证据**：Opus `07-go-race.log`/`08-host-focused-race.log` 与 Neon `logs/03` 均在 0.45s 内无死锁完成。
- **当前结论**：**`FIX_CONFIRMED`**。

### 16. `HB-D10`（原 P1）— **`FIX_CONFIRMED`**
- **原始缺陷**：`Runtime.OpenWorkspace` 先替换 `r.engine`/`r.host` 并关闭旧项目，后读 `r.State(ctx)`，导致打开不可读项目失败（如 `PAYLOAD_TOO_LARGE`）时仍切走并破坏原打开项目。
- **Opus 实际修复**：候选 `next`/`nextSupervisor`/`nextHost` 打开后先执行 `state, err := nextHost.state(ctx)`；失败时仅释放候选资源（`release(nextHost)`），原项目、运行、流与终端丝毫未动；仅成功时才持锁提交并递增 `r.generation`；前端 `useWorkspaceController`/`useProjectSwitch` 失败返回 `null` 不清路由与选中态。
- **生产代码位置**：`internal/backend/runtime.go:244-279`、`app.go:118-123`、`useWorkspaceController.ts:144-175`、`useProjectSwitch.ts:30-35`。
- **对应测试**：`TestHBS08R_FailedOpenKeepsTheOpenProject`（种子 5 MiB 超大行触发真实 `PAYLOAD_TOO_LARGE`）、`useWorkspaceController.test.ts`、`useProjectSwitch.test.ts`。
- **真实消费者证据**：Neon `logs/03` & `04` 全 PASS。
- **当前结论**：**`FIX_CONFIRMED`**。

### 17. `HB-D11`（原 P1）— **`FIX_CONFIRMED`**
- **原始缺陷**：`CreateSessionWithRuntime` 写入 4 MiB 超大文本后因 `GetSession` 返回 `PAYLOAD_TOO_LARGE` 报错且未返回 ID，并毒化后续 `GetState`。
- **Opus 实际修复**：`context.go:93-115` 新增 `composerFits(goal, input)` 按 `json.Marshal([2]string{goal, input}) + 64 KiB <= hostapi.MaxRequestBytes`（1 MiB < Core 4 MiB `MaxPageBytes`）在写入前拦截并返回 `ErrGoalTooLarge`（覆盖 `CreateSession`、`CreateSessionWithContext`、`CreateSessionWithRuntime`，前端本地化显示限制）；新增 `createdRow` 在写入成功后若回读行失败仍返回 `{ID, Kind: "thread", Goal}` 保留创建身份，防止前端重复创建。
- **生产代码位置**：`internal/backend/context.go:79-115`、`runtime.go:25-27,375-387`、`worktree.go:43,55`、`frontend/src/lib/core-limits.json`、`desktop-errors.json`、`error-presentation.ts`。
- **对应测试**：`TestHBS08R_ComposerCreateRefusesWhatCoreCannotCarry`、`TestHBS08R_CreatedSessionKeepsItsIdentityWhenTheRowReadFails`、`TestFrontendCoreLimitsMatchCore`、`error-presentation.test.ts`。
- **真实消费者证据**：Neon `logs/02`、`03`、`04` 全 PASS。
- **当前结论**：**`FIX_CONFIRMED`**。

### 18. `HB-D12`（原 P2；与 `HBS08-NEON-F02` 同根因）— **`FIX_CONFIRMED`**
- **原始缺陷**：别名重指后 Desktop 本地 `WorkspacePath()` / `SessionCheckoutRoot` 与 Host 项目分离。
- **Opus 实际修复 / 代码 / 测试 / 证据**：同 `HBS08-NEON-F02`（`runtime.go:388` 存 `state.Workspace` 规范路径；`TestHBS08R_AliasRetargetKeepsDesktopPathsOnTheOpenProject` + `files_test.go` 同步规范路径断言 + Neon Probe 2）。
- **当前结论**：**`FIX_CONFIRMED`**。

### 19. `HB-D13`（原 P2）— **`FIX_CONFIRMED`**
- **原始缺陷**：byte-short 且未完的 live window（`sessionsMore=true` 但行数 `<100`）被 `sessions-model.ts` 误判为完整窗口，从而将窗口外未删的旧会话错误剔除。
- **Opus 实际修复**：将 `state.sessionsMore` 从 `App.tsx` -> `useWorkspacePages.tsx` -> `useSessionsPage.tsx` -> `useAllSessions.ts` -> `mergeSessions(..., liveMore)` 全链路透传，`sessions-model.ts:46-55` 以 `const full = liveMore || live.length >= LIVE_WINDOW` 判定边界。
- **生产代码位置**：`App.tsx:258`、`useWorkspacePages.tsx:18,66`、`useSessionsPage.tsx:72`、`useAllSessions.ts:24,92`、`sessions-model.ts:46-55`。
- **对应测试**：`sessions-model.test.ts`（"in a short window Core says is incomplete…"）。
- **真实消费者证据**：Neon `logs/04`（23/23 PASS）。
- **当前结论**：**`FIX_CONFIRMED`**。

### 20. `HB-D14`（原 P2）— **`PARTIALLY_FIXED`**（安全拒绝已确认；原限额自动保持未实现，需 Core 后续契约）
- **原始缺陷**：Timeline Hub `Retry` 经 `ControlHub("retry")` 重跑顶层会话时丢弃原 Host Start 的 `HostIntentLimits`（`maxSteps`/`maxToolCallsPerStep`）。
- **Opus 实际修复**：后端 `hub.go:191-203` 读 Host 会话行并在 Core 之前拒绝顶层会话 Hub `retry`（返回 `Code: "retry_in_thread"`，零 run/journal/会话变更）；前端 `AgentDetail.tsx:105-107` 隐藏顶层 Hub `retry`，改为 `hubRetryInThread` 按钮（点击执行 `onOpenSession(id)` 跳转至对话 Tab）。
- **生产代码位置**：`internal/backend/hub.go:36-41,110-124`、`frontend/src/components/timeline/AgentDetail.tsx:105-110`、`useAgentHub.ts:61`、`app-copy.ts:1754-1755,3743-3744`。
- **对应测试**：`internal/backend/hub_test.go:218-246`（验证 `retry_in_thread` 拒绝与零副作用）；`AgentDetail.test.tsx`（仅验证点击调用 `onOpenSession("root")`）；Neon Probe 5（`logs/05` 实证 `retryCurrent()` 发送当前全局 `buildAgentConfig`：`maxSteps=24`, `maxToolCallsPerStep=8`, `policy="workspace"`, 无 `maxTokens`/单次 `toolDenylist`）。
- **真实消费者证据与为何不能标 `FIX_CONFIRMED`**：
  - ✅ 安全拒绝成立：不再发生经 Hub Retry 静默放开限额的越界执行。
  - ❌ 对话内重试**并未保留原失败 Run 的执行限制**（`maxSteps`、`maxToolCallsPerStep`、`maxTokens`、`policy`、`effort`、单次 `toolDenylist` 均未从原 Run 恢复，仅按当前窗口设置发起新 `ContinueAgent`）；且无任何测试证明原限额得以保持。
  - ⚠️ 产品能力损失与恢复路径：顶层会话失去 Timeline 一键原限额重试；用户需跳转对话后手动确认当前步数/策略设置再点重试；完整保留 `HostIntentLimits` 的忠实 Retry 属 **Core 后续契约需求**。
- **当前结论**：**`PARTIALLY_FIXED`**（安全拒绝可接受，不阻塞 HB-S08，但不得标记为 `FIX_CONFIRMED`；见 `HBS08-NEON-R-F01` 修正文案并登记 Core 需求）。

### 21. `HB-D15`（原 P2）— **`FIX_CONFIRMED`**
- **原始缺陷**：`useAllSessions.ts` 在最后一页跨过 5,000 显示上限且无 `nextPageToken` 时，`capped: more` 为 `false`，静默截断尾部会话。
- **Opus 实际修复**：`useAllSessions.ts:74` 改为 `capped: more || sessions.length > SESSIONS_MAX`。
- **生产代码位置**：`frontend/src/components/sessions/useAllSessions.ts:74`。
- **对应测试**：`useAllSessions.test.ts`（恰好 5,000、跨界无下一页、有下一页 3 种边界）。
- **真实消费者证据**：Neon `logs/04`（3/3 PASS）。
- **当前结论**：**`FIX_CONFIRMED`**。

---

## 三、本轮新增非阻塞发现（`NEW_FINDING`）

### `HBS08-NEON-R-F01`（P3 / 非阻塞文案与文档准确性记录）— **`NEW_FINDING`**
- **位置**：`frontend/src/lib/i18n/app-copy.ts:1755,3744`、`internal/backend/hub.go:200`、`docs/desktop-2.0/CORE_REQUIREMENTS_REGISTER.md`、`docs/desktop-2.0/host-integration/DT04_IMPLEMENTATION_RECORD.md:305,309`、`host_allowlist_test.go:9-16`。
- **具体问题**：
  1. `hubRetryInThreadHint`（`app-copy.ts:1755,3744`）与 `hub.go:200` 声称对话内重试“保留这次运行的步数与工具调用上限 / keeps the run's step and tool-call limits”，与 Probe 5 实测的“按当前窗口设置重试”存在文案过度承诺；
  2. `HB-D14` 依赖的 Core 忠实 Retry 合同尚未在 `CORE_REQUIREMENTS_REGISTER.md` 分配正式 `DT04-CR-*` 编号（而 `HB-D03` 已登记 `DT04-CR-16`）；
  3. `DT04_IMPLEMENTATION_RECORD.md:309` 引用 `见 §4.21`，但文件末行（L318）不存在 §4.21 小节；
  4. `host_allowlist_test.go:10` 注释枚举了间接函数钩子但漏列本次新增的测试钩子 `providerHook`（`runtime.go:72`，生产态恒为 `nil`，无安全风险）。
- **是否阻塞 HB-S08**：**否（P3 非阻塞）**，建议在后续治理/文档清理或 HP-P2 准备提交中顺带修正。
