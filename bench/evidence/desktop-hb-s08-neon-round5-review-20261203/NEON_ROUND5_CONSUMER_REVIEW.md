# LumenCortex Desktop — HB-S08 Round 5 独立消费者契约审核报告（Gemini 4 Neon）

- **审核日期**：2026-12-03
- **独立审核者**：Gemini 4 Neon（Host Contract Consumer Reviewer，只读，不修改任何生产代码）
- **审核范围**：GPT-6.2 Sol Round 5 增量 `21904818..975a1a51`（49 files changed, +2460/-635）
- **正式独立裁决**：**`ROUND5_NEON_CONSUMER_PASS_WITH_CORE_BLOCKERS`**

> **独立性声明**：本审核者曾参与 Round 4 生产实施，因此本轮独立审核严格限定于 GPT-6.2 Sol 完成的 Round 5 增量（`21904818..975a1a51`）及其与只读 Core `9ccc2007` 之间的消费者契约边界，不将 Round 4 历史实施重新计为独立审核成果；不签发 HB-S08 全量 PASS；不开辟 Round 6；不变更 HP-P2 授权状态。

---

## 1. 冻结基线核验结果

全部冻结基线已由本轮独立命令核实（完整日志见 `logs/00-baseline-and-provenance.log`）：

| 实体 | 预期 / 核验 Commit | 预期 / 核验 Tree | 核验状态 |
|---|---|---|---|
| Desktop Round 5 生产候选 | `975a1a511c2420198286374a3168296fa3e19a2b` | `094a7f7ea516328849d321050b7c7be18fbb9c55` | 一致，`dirty_prod=0` |
| Desktop Round 5 证据提交 | `5b1b7dc145cf670db29699d9d1cd456de39720c8` | 父提交为 `975a1a51`，非证据文件数 `0` | 一致，`SHA256SUMS` 51/51 OK |
| Desktop Round 4 生产基线 | `21904818ac0744692dc7589853943030f40f1e48` | `e7e058cd2568045eac726d9f9d961bf4df64efe8` | 一致 |
| Desktop Round 4 Sol 审核 | `8ca6d8c0782dfcea407845fa5d894aef529620e9` | `SHA256SUMS` 22/22 OK | 一致，3 个 Round 4 探针 Blob SHA 与 `5b1b7dc1` 逐字节相同 |
| Core（只读，未修改） | `9ccc20075de0f07d472e2d250348a4cb66df616c` | `e593758203bd14fa50c567178dd4fd956f8f8f9b` | 一致，`core_dirty=0` |

---

## 2. 聚焦审核结论（Focus A–E）

### Focus A — Host Contract 消费、Workspace 所有权与事件身份（PASS）

- **真实 Wails 事件代际戳**：`app.go:77-82,153` 在通过 `ctx != nil && !a.isClosed() && a.backend.Generation() == ownerGen` 门禁后，为真实 Wails `"runtime:event"` JSON 载荷封装 `WorkspaceGeneration uint64`（`json:"workspaceGeneration"`）。独立 Go 探针 `TestNeonR5_AppRuntimeEventStampsWorkspaceGenerationAndDropsStaleOwner`（`logs/04-independent-go-consumer-race.log`）已验证代际单调递增与顶层 JSON 字段输出。
- **前端唯一所有权与读回隔离**：`frontend/src/app/hooks/useWorkspaceController.ts:44-94` 通过 WeakMap 导出 `currentWorkspaceGeneration`、`beginWorkspaceUpdate`、`readWorkspace`：
  - 普通读回（`open=false`）严格校验 `sameOwner(owner, before) && sameOwner(next, before)`，绝不安装新的 workspace 所有者；
  - 仅启动 `state()`、`pickWorkspace()`、`openWorkspace()` 携带 `open=true` 并强制单调 `workspaceGeneration` 与请求序号 `seq`。
- **事件同步丢弃与跨线程草稿隔离**：
  - `useRuntimeEvents.ts:31-32` 通过 `currentWorkspaceGeneration(setWorkspaceState)` 同步读取控制器最新代际，在 React 重渲染之前即丢弃旧代际事件，并统一经 `readWorkspace` 回读。
  - `WorkspaceRouteContent.tsx` 对 `WorkspaceReviewRoute` 使用 `key={`${workspace}\0${workspaceGeneration ?? 0}`}`；`ReviewWorkspace.tsx:42-62,245-256` 使用每会话独立 `{ text }` 对象引用（有界 64 条），迟到的发送回执仅在 `current.get(sessionId) === submitted` 时清空草稿，不再覆盖同线程后续新编辑（`R4-SOL-O1`）。
  - 独立前端实桥探针 #4（`probes/neon-r5-consumer.review.test.tsx`，`logs/05-independent-frontend-consumer.log`）与原样 Round 4 `projection-round4.review.test.tsx`（5/5 PASS，`logs/03-round4-3-probes-verbatim.log`）均验证通过。

### Focus B — 结构化历史拒绝语义（PASS）

- **Go 后端保留双错误语义**：`internal/backend/host_events.go:116-168` 定义 `hostRefusal` 实现 `Unwrap() []error`，同时暴露既有 Go 哨兵错误（`ErrEventSchemaUnsupported` / `ErrEventCursorSchemaUnsupported` / `ErrEventTypeUnsupported`）与 Core `*hostapi.Error`（`CodeSchemaTooNew`、`CodeNotSupported`，在 Core `hostapi/errors.go:119-120` 均为 `RetryNever`）。`CodeCursorExpired` 保持结构化 `HostEventsPage{Reset: ...}` 正常返回。
- **Wails 跨桥不降级为纯文本**：`app_runtime_events.go:54-114` 使 `App.GetEventsHistory` 返回 `(HostEventsHistoryResult, nil)`，嵌入 `HostEventsPage` 并附带 `Refusal *HostEventsHistoryRefusal{Code, Retry, Message, Details}`；非 Host 错误分别映射为 `DEADLINE_EXCEEDED` / `CANCELLED` / `INTERNAL`（均为 `after_reconcile`），Wails 错误通道不再把结构化拒绝压扁为 `error.Error()` 文本。
- **前端 100% 脱离文本/字符串匹配**：`frontend/src/lib/host-events-history-error.ts` + `bridge.ts:335-339` 在检测到 `result.refusal` 时抛出 `HostEventsHistoryError`；`isTerminalHostEventsHistoryError` 仅检查 `cause instanceof HostEventsHistoryError && cause.retry === "never"`。
- **两个生产调用方全覆盖**：
  - `useAgentHub.ts:410,474` 仅以 `HostEventsHistoryError` + `retry === "never"` 判定终态停止；
  - `useTimelineEvents.ts:119,156-167` 对 Host 历史拒绝 fail-closed，绝不回落至 `ResumeRuntimeEvents` 搜索入口。
- **独立验证**：真实 `bridge.ts` 端到端探针 #1/#2/#3（`logs/05-independent-frontend-consumer.log`）与 Go 边界探针（`logs/04-independent-go-consumer-race.log`）确认：`NOT_SUPPORTED/never` 在第 1 次读取后终态停止（`reads=1, eventsLost=true`）；携带 `"permission denied"` 文案的 `UNAVAILABLE/after_reconcile` 仍从保留游标 `c5` 重试并恢复（`eventsLost=false`）；`SCHEMA_TOO_NEW/never` 在时间线 fail-closed 且 0 次调用 `ResumeRuntimeEvents`。

### Focus C — 事件可靠性、Hub Stream、Steer 与 AllSessions（PASS）

- **真实消费才续期重连预算（`R4-SOL-01`）**：`useHubStream.ts` 区分 `applied` 与 `taken`、`appliedSeq` 与 `epoch`；`useAgentHub.applyNotice` 仅对新应用的持久事件返回计数（已回放、`seenDurableEvents` 饱和或已展示输出均计 0），彻底杜绝死循环重放续期。`MAX_HELD_NOTICES=256`、`MAX_REMEMBERED_DELIVERIES=4096`、`hubMounts` 防止旧卸载杀死新流。
- **失败历史页游标钉扎（`R4-SOL-04`）**：`useAgentHub.ts` 维护 `historyPageCursor` 与 `historyChainApplied`，且 `viewRead(historyPageCursor.current ? undefined : token)` 在未结历史页恢复完成前绝不因更晚 Live 游标跳过失败页 `c6`。
- **Steer 与持久事件去重有界不逐出（`R4-SOL-03`）**：`pendingSteers`（上限 `MAX_STEERS=20`）与 `steerTexts` 在终结时释放；`seenUnidentifiedSteerApplied` 与 `seenDurableEvents` 上限均为 4096 且禁止 FIFO 逐出，溢出时进入 fail-closed 降级（置 `steerDedupSaturated=true`、`eventsLost=true`、待确认 steer 标为 `"unknown"`、不再续期 `applied`）。`WorkerMessage` ACK 原地刷新保持正常；`DT04-CR-16` 诚实延后。
- **AllSessions 确定性发布修订围栏（`R4-SOL-05`）**：`useAllSessions.ts` 以 `liveRevision`（来自 `useWorkspaceController` 单调 `accepted.current`）+ `fences` 取代启发式比较，仅当 `!reading.current && liveRevision > fence.through` 才释放删除围栏；未携带 `liveRevision` 的消费者在 `TOMBSTONE_MAX=2000` 溢出时保持 `invalidLive=true`（跨失败重载不失效）。

### Focus D — Delete / Remove 目标绑定与 Core `DT04-CR-19` 真实边界（DESKTOP PASS / CORE PARTIAL BLOCKER）

- **操作隔离凭证与预派发校验**：`internal/backend/worktree.go` 为 `DeleteSession`（`InspectionToken`，`operation="delete"`）与 `RemoveSessionWorktree`（`RemoveInspectionToken`，`operation="remove"`）签发独立凭证，`validateWorktreeTargetLocked:431` 拒绝跨操作混用；`validateInspectedCleanup` 拒绝非 owner `Discard`、拒绝 `KeepBranch && Discard`、拒绝缺失或失配的 `ExpectedHead`/`ExpectedStatusDigest`。
- **派发前已知漂移停止（无未登记旁路）**：
  - `RemoveSessionWorktree`（`DEFERRED_P3`）在 `direct-allowlist.json` 透明登记 `(*runtime.Engine).InspectSessionWorktree`，通过 `worktreeIdentityDrift` 对比 10 项字段，已知漂移返回 `WorktreeRefusalStale`（`dispatch=0`）。
  - `DeleteSession` 保持 `MIGRATED_HOST`（`coreCalls: []`），仅增加 Host `sessions.read`（`GetSessionRow`）通过 `deleteTargetRuntimeDrift` 核对 `Runtime.Kind` 与 `Runtime.Branch`（owner 分支不可证明时 fail-closed；`NOT_FOUND` 放行至 Host 以保留 `cleanup_pending` 可续删）。
  - 预派发 `ErrDeleteTargetStale` 映射为结构化 `WorktreeRefusal{Code: "stale"}`（`staleTargetRefusal`），`WorktreeCleanupDialog` 展示 `worktreeRefusalChanged` 并自动重新 inspect 绑定新凭证/head/digest。独立 Go 探针（`logs/04-independent-go-consumer-race.log`）与前端实桥探针 #5（`logs/05-independent-frontend-consumer.log`）均验证通过。
- **Core `DT04-CR-19` 缺口独立确证**：本审核者直接审阅只读 Core `9ccc200` 源码（`hostapi/types.go:196-211`、`host/consumer.go:146-168`、`runtime/worktree_safety.go:330-405`）并独立运行 `TestProbeWPDLocalDiscardIsSilentlyIgnored`（`logs/04-independent-go-consumer-race.log`），确证 Core 当前缺少清理目标身份原子 CAS 且 local 分支静默将 `Discard` 归约成 `action="none"`。因此 Desktop 预检查属于**非原子已知陈旧停止**，`DT04-CR-19` 必须保持 **`PARTIAL_BLOCKED_BY_CORE_DT04_CR19`**，不得包装为 Core 原子保证。

### Focus E — Binding、调用清单、Allowlist 与证据真实性（PASS WITH RECORDED ARTIFACT LIMITATION）

- 193 项 Wails Binding 基线、Emit 站点、清单对齐、`Bridge` 声明与 Go DTO 线格式全部独立复跑通过（`logs/01-bindings-allowlist-callmap.log`、`logs/06-bridge-wire-contract.log`）。
- 独立重跑 `node scripts/host-baseline/frontend-call-map.mjs` 与已提交 `frontend-call-map.json` **0 字节差异**（`R4-SOL-O2` 关闭）。
- `direct-allowlist.json` 0 项未登记直连调用（`TestHostDirectAllowlist` PASS）。
- `5b1b7dc1` 证据包 51/51 `SHA256SUMS` 校验通过，原生探针日志的锁文件哈希、Mach-O 哈希及 `go version -m` 溯源链完整；但临时目录生成的 `.app` 与截图未归档，本报告在 `EVIDENCE_VALIDATION.md` 中明确标注其未独立复验边界。

---

## 3. 非阻塞观察项（不构成修订阻塞）

| ID | 级别 | 位置 | 说明 |
|---|---|---|---|
| `NEON-R5-OBS-01` | Observation（非阻塞） | `frontend/src/components/timeline/useHubStream.ts:372-374` | `if (typeof outcome === "number") ... else if (outcome === true) ... else appliedNow = countNewDeliveries(next.events)`：若未来有调用方显式返回布尔 `false`（当前生产调用方 `useAgentHub` 恒返回 `number`，历史单测返回 `undefined`），会落入 `else` 的 legacy `countNewDeliveries` 分支。建议后续顺手补 `else if (outcome === false) appliedNow = 0` 防御分支。 |
| `NEON-R5-OBS-02` | Observation（非阻塞） | `docs/desktop-2.0/host-integration/DT04_IMPLEMENTATION_RECORD.md:397`（§4.8 末条） | §4.8 末句仍写作“§4.23（`bff7f82..` Round 4 候选）全部为实现者自验，待 GPT-6.2 Sol 独立复验”，尚未补充 §4.24 Round 5 索引；不影响生产代码或契约登记正确性。 |
| `NEON-R5-OBS-03` | Evidentiary Boundary（非阻塞） | `5b1b7dc1` `logs/20-frozen-macos-probe.log` | Sol 在临时目录 `/var/folders/.../tmp.yKP7BsRO4i` 构建并运行了 WKWebView 原生探针；日志、锁文件哈希、Mach-O 前后哈希与两份 JSON 报告已归档核验，但 `.app` 二进制与截图未归档且 Neon 未独立重建运行，详见 `EVIDENCE_VALIDATION.md`。 |

---

## 4. 关联分报告索引

- Finding 逐项复验矩阵：`FINDING_REVALIDATION.md`
- Core Host Contract、Allowlist、CR-18/CR-19 边界核验：`HOST_CONTRACT_VALIDATION.md`
- 证据链、SHA256、探针完整性与独立执行清单：`EVIDENCE_VALIDATION.md`
- 最终门禁区分与验收建议：`ACCEPTANCE_RECOMMENDATION.md`
