# HB-S08 Round 5 — Finding 独立复验矩阵（Gemini 4 Neon）

- **审核基线**：Desktop `21904818..975a1a51`（Tree `094a7f7e`）+ Evidence `5b1b7dc1` + Read-only Core `9ccc2007`（Tree `e5937582`）
- **原样探针原则**：所有历史探针（R1–R3 共 6 个）与 Round 4 探针（3 个）均直接从原始审核提交 Git Blob 原样提取执行，**零修改**；对因 Round 5 刻意变更外部接口而产生预期 RED 的 2 个原样 Round 4 断言，**绝不计作 PASS**，而是通过独立编写的 Round 5 消费者探针（`probes/neon-r5-consumer.review.go.txt`、`probes/neon-r5-consumer.review.test.tsx`）验证新契约。

---

## 1. Round 4 Finding 与历史核心阻塞项复验总表

| Finding ID | 原严重度 / 来源 | Round 5 修复摘要（`21904818..975a1a51`） | 独立源码与契约核查 | 独立探针与测试证据 | Neon 独立处置状态 |
|---|---|---|---|---|---|
| `R4-SOL-01` | P1（Hub Stream 重放续期死循环） | `useHubStream.ts` 区分 `applied` 与 `taken`；`useAgentHub.applyNotice` 返回实际新应用事件数，重放 / 已丢弃 / 去重饱和均返回 `0` | `useHubStream.ts` + `useAgentHub.ts` 核查通过；`hubMounts` 与 `MAX_HELD_NOTICES=256` 完备 | 原样 `hub-round4.review.test.ts` 用例 1&2 PASS（`logs/03`）；`useAgentHub.r5.stream.test.ts`（8/8）+ `useHubStream.test.ts`（12/12）PASS（`logs/05`） | **`CLOSED_INDEPENDENTLY_VERIFIED`** |
| `R4-SOL-02` | P1（历史拒绝靠文本匹配分类） | `backend/host_events.go` 保留 `*hostapi.Error`；`app_runtime_events.go` 以 `HostEventsHistoryResult{Refusal}` 返回结构化 `Code/Retry`；`bridge.ts` 抛 `HostEventsHistoryError`；`useAgentHub` 与 `useTimelineEvents` 仅据 `instanceof + retry==="never"` 判定 | 核查 `host_events.go:116-168`、`app_runtime_events.go:54-114`、`host-events-history-error.ts`、`bridge.ts:335-339`、`useAgentHub.ts:410,474`、`useTimelineEvents.ts:119,156-167`，零文本解析 | 原样 `hub-round4.review.test.ts` 用例 4 PASS、用例 3 **维持预期 RED**（mock 原始字符串 `'NOT_SUPPORTED: ...'` 绕过 `bridge.ts`，不计 PASS，`logs/03`）；独立实桥探针 #1/#2/#3（`logs/05`）与 Go 探针 `TestNeonR5_AppGetEventsHistoryReturnsStructuredRefusalNotProseError`（`logs/04`）均 PASS | **`CLOSED_INDEPENDENTLY_VERIFIED`** |
| `R4-SOL-03` | P1（未识别 steer / 持久事件去重 FIFO 逐出导致重放） | `pendingSteers` 封顶 20 且解决即删；`seenUnidentifiedSteerApplied` 与 `seenDurableEvents` 封顶 4096 禁止 FIFO 逐出，饱和后置 `eventsLost=true` / `steerDedupSaturated=true` / 标 `"unknown"` 且停续期 | `useAgentHub.ts` 逐行核查通过；`DT04-CR-16` 诚实延后，不靠顺序猜关联 | 原样 `hub-round4.review.test.ts` 用例 5 PASS（`logs/03`）；`useAgentHub.r5.stream.test.ts` + `useAgentHub.r3.test.ts` PASS（`logs/05`） | **`CLOSED_INDEPENDENTLY_VERIFIED`** |
| `R4-SOL-04` | P1（更新 Live 游标跳过失败历史页） | `useAgentHub.ts` 钉扎 `historyPageCursor` 与 `historyChainApplied`，`viewRead(historyPageCursor.current ? undefined : token)` 禁止未结历史恢复前跨页 | `useAgentHub.ts` 核查通过，失败历史页 `c6` 不会因 Live `c20` 或 `hubView` 被跳过 | 原样 `hub-round4.review.test.ts` 用例 6 PASS（`logs/03`）；`useAgentHub.r5.stream.test.ts` PASS（`logs/05`） | **`CLOSED_INDEPENDENTLY_VERIFIED`** |
| `R4-SOL-05` | P1（Workspace 投影竞争 / `runtime:event` 无代际 / `AllSessions` 启发式复活） | `app.go:77-82,153` 给 `"runtime:event"` 附加 `workspaceGeneration`；`useWorkspaceController` 区分 `open=true/false` 并导出 WeakMap 同步代际；`useRuntimeEvents` 同步丢弃旧代际并经 `readWorkspace` 回读；`useAllSessions` 改为 `liveRevision` + `fences` 模型 | 核查 `app.go`、`useWorkspaceController.ts`、`useRuntimeEvents.ts`、`useAllSessions.ts`、`App.tsx`、`WorkspaceRouteContent.tsx` 全部接线一致 | 原样 `projection-round4.review.test.tsx` **5/5 PASS**（`logs/03`）；独立实桥探针 #4 & #6（`logs/05`）与 Go 探针 `TestNeonR5_AppRuntimeEventStampsWorkspaceGenerationAndDropsStaleOwner`（`logs/04`）均 PASS | **`CLOSED_INDEPENDENTLY_VERIFIED`** |
| `R4-SOL-06` | P1（Delete/Remove 目标身份漂移与局部 Discard 缺口） | `worktree.go` 拆分 `InspectionToken`(delete) 与 `RemoveInspectionToken`(remove)；校验 role/head/digest/keepBranch+discard；Remove 经登记的 `Engine.InspectSessionWorktree` 对比 10 字段；Delete 经 Host `GetSessionRow` 对比 `Runtime.Kind/Branch`；预派发陈旧映射为 `WorktreeRefusalStale`；Core 缺口正式登记 `DT04-CR-19` | Desktop 侧源码与 `direct-allowlist.json` 核查通过；Core `9ccc200` 源码（`hostapi/types.go:196-211`、`host/consumer.go:146-168`、`runtime/worktree_safety.go:330-405`）独立证实 Core 缺失原子目标 CAS 且 local 静默忽略 Discard | 原样 `delete-round4.review.go.txt` **维持预期 RED**（旧断言要求 `errors.Is(err, ErrDeleteTargetStale)`，实测 `err=<nil> dispatch=0` 且 fixture 未改动，不计 PASS，`logs/03`）；独立 Go 探针 `TestNeonR5_AppDeleteAndRemoveRejectCrossOperationTokensAndStaleDigest` + `TestProbeWPDLocalDiscardIsSilentlyIgnored` + 全部 `TestR5*` `-race` PASS（`logs/04`）；独立前端实桥探针 #5 PASS（`logs/05`） | **`PARTIAL_BLOCKED_BY_CORE_DT04_CR19`**（Desktop 预检查闭环已独立验证；Core 原子 CAS 阻塞 Gate A 完整关闭） |
| `R4-SOL-O1` | Observation（Review 同线程新编辑被旧发送回执误清） | `ReviewWorkspace.tsx:42-62,245-256` 改为每会话唯一 `{ text }` 对象引用（上限 64），仅当 `current.get(sessionId) === submitted` 时清空 | `ReviewWorkspace.tsx` 源码核查通过 | `src/lib/r4_thread_isolation.test.tsx`（5/5 PASS，`logs/05`）+ 原样 `projection-round4.review.test.tsx` PASS（`logs/03`） | **`CLOSED_INDEPENDENTLY_VERIFIED`** |
| `R4-SOL-O2` | Observation（`frontend-call-map.json` 4 处不同步） | 同步 `DeleteSession`、`RemoveSessionWorktree`、`GetEventsHistory`、`GetState` 映射 | `git diff 21904818..975a1a51 -- frontend-call-map.json` 核查通过 | 独立运行 `node scripts/host-baseline/frontend-call-map.mjs` 产物 **0 行差异**（`logs/01`） | **`CLOSED_INDEPENDENTLY_VERIFIED`** |
| `R3-SOL-03` (`DT04-CR-18`) | P1 Core Blocker（`lcx.Open` 返回前无条件启动 Scheduler 并执行 `applyMissed`） | Desktop 维持前置校验与 `BLOCKED_BY_CORE_DT04_CR18` 登记，未篡改 Core，未引入绕过 | Core `9ccc2007` 只读未变更（`core_dirty=0`） | 独立复跑 `TestR3A3_Core9ccc200_OpenStartsSchedulerBeforeReturn` `-race`（`logs/06`）：确认 `marker exists before commit/supervisor: true` | **`BLOCKED_BY_CORE_DT04_CR18`**（独立 Gate B 阻塞，与 `DT04-CR-19` 严格分列） |

---

## 2. 6 个历史原样探针回归复验（R1–R3）

全部 6 个历史原样探针直接从 `f82c38ce`、`9d580491`、`155d59b5` 提取执行（`logs/02-historical-6-probes.log`），**18/18 全部 PASS，无回归**：

| 轮次 | 探针文件（Git Blob 来源） | 执行方式 | 独立结果 |
|---|---|---|---|
| R1 Go | `creation.review.go.txt` (`f82c38ce`) | `go test -race -overlay` | 1/1 PASS |
| R1 TS | `frontend-state.review.test.ts` (`f82c38ce`) | `vitest run` | 5/5 PASS |
| R2 Go | `app-round2.go.txt` (`9d580491`) | `go test -race -overlay` | 2/2 PASS |
| R2 TS | `state-round2.review.test.ts` (`9d580491`) | `vitest run` | 4/4 PASS |
| R3 TS | `reconnect-reset.review.test.ts` (`155d59b5`) | `vitest run` | 1/1 PASS |
| R3 TS | `round3-boundaries.review.test.ts` (`155d59b5`) | `vitest run` | 5/5 PASS |

---

## 3. 2 项原样 Round 4 探针 RED 处置说明（严禁粉饰为 PASS）

1. **`hub-round4.review.test.ts` 用例 3**（`logs/03-round4-3-probes-verbatim.log`）：
   - 原样探针第 91 行向 mock 后的 `bridge.eventsHistory` 注入原始字符串 `'NOT_SUPPORTED: the operation or capability is not supported by this Host'`，绕过了真实 `bridge.ts` 与 `HostEventsHistoryError`。
   - Round 5 刻意移除了字符串解析（正是 `R4-SOL-02` 的整改要求），因此原样用例保持 **RED**（`reads=6, lost=false`）。
   - 本审核者不修改原样探针，也不将该 RED 计为 PASS；改以独立真实 `bridge.ts` 探针 #1（`probes/neon-r5-consumer.review.test.tsx`，mock `window.go.main.App.GetEventsHistory` 返回结构化 `refusal: { code: "NOT_SUPPORTED", retry: "never", ... }`）独立证伪字符串依赖并验证 `reads=1, eventsLost=true` PASS（`logs/05`）。
2. **`delete-round4.review.go.txt`**（`logs/03-round4-3-probes-verbatim.log`）：
   - 原样探针第 29–30 行断言 `errors.Is(err, ErrDeleteTargetStale)`。
   - Round 5 将预派发陈旧拒绝统一为结构化 `DeleteSessionOutcome{Refusal: &WorktreeRefusal{Code: "stale"}}, nil`（使对话框无需报错弹窗即可自动重新 inspect），实测输出 `got err=<nil> dispatch=0` 且临时 fixture 未受任何修改，原样断言保持 **RED**。
   - 本审核者不修改原样探针，也不将该 RED 计为 PASS；改以独立 Go Wails 边界探针 `TestNeonR5_AppDeleteAndRemoveRejectCrossOperationTokensAndStaleDigest`（`logs/04`）和独立前端 `WorktreeCleanupDialog` 实桥探针 #5（`logs/05`）验证新结构化 `stale` 拒绝及重新绑定闭环 PASS。
