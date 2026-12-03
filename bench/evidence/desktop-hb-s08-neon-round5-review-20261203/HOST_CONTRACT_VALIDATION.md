# HB-S08 Round 5 — Host Contract 消费合规性独立核验（Gemini 4 Neon）

- **Desktop 候选**：`975a1a511c2420198286374a3168296fa3e19a2b`（Tree `094a7f7ea516328849d321050b7c7be18fbb9c55`）
- **Core 基线（只读）**：`9ccc20075de0f07d472e2d250348a4cb66df616c`（Tree `e593758203bd14fa50c567178dd4fd956f8f8f9b`，状态 `HB_S08_CORE_CONSUMER_INDEPENDENT_PASS`，`core_dirty=0`）

---

## 1. Wails Binding、Wire DTO、Emit 与 Allowlist 合规性

全部契约门禁已由 Neon 在隔离工作树独立执行通过（`logs/01-bindings-allowlist-callmap.log`、`logs/06-bridge-wire-contract.log`）：

| 契约检查项 | 验证命令 / 测试 | 独立核验结果 |
|---|---|---|
| Wails Binding 数量与清单对齐 | `TestHostBaselineWailsBindings`、`TestHostBaselineManifestsListTheSameBindings` | **193 方法不变**，PASS |
| Wails Bridge TS 声明与 Go DTO 线格式一致 | `TestBridgeDeclaresExactlyTheBoundAppMethods`、`TestWireTypesMatchGoDTOs` | PASS（仅增量加性字段：`HostEventsHistoryResult`、`WorktreeCleanup.expectedHead/expectedStatusDigest`、`WorktreeInspection.removeInspectionToken`） |
| Emit 站点基线 | `TestHostBaselineEmitSites` | PASS（`"runtime:event"` 载荷增加 `workspaceGeneration` 字段，不新增未登记事件名） |
| `frontend-call-map.json` 一致性 | `node scripts/host-baseline/frontend-call-map.mjs` + `git diff` | **0 行差异**（193 bindings，0 notInBridge） |
| `direct-allowlist.json` 零未登记直连 | `TestHostDirectAllowlist` | **PASS**（0 未登记 Core 直连调用） |

### `direct-allowlist.json` Round 5 增量专项审查

核对 `git diff 21904818..975a1a51 -- docs/desktop-2.0/host-integration/direct-allowlist.json`：

1. **`DeleteSession`（`MIGRATED_HOST`）**：
   - `coreCalls` 维持为空（`[]`），**未引入任何 Core Engine 直连旁路**。
   - `hostCalls` 新增 `(*hostclient.Client).GetSessionRow`（已接受的 `sessions.read` Host 契约），并明确写明“该读回不是原子 compare-and-swap”。
2. **`RemoveSessionWorktree`（`DEFERRED_P3`，`embeddedOnly: true`）**：
   - 原本即属 HP-P3 延后迁移的 Embedded 路径；Round 5 显式登记 `(*runtime.Engine).InspectSessionWorktree` 用于派发前已知漂移检测，无隐式未登记直连。

---

## 2. Host 错误与历史拒绝契约核验（`events.history`）

核对 Core `9ccc2007` 的 `hostapi/errors.go:115-125` 与 Desktop `internal/backend/host_events.go`、`app_runtime_events.go`、`frontend/src/lib/host-events-history-error.ts`：

| 拒绝场景 | Core 契约 (`hostapi.Error`) | Desktop Go 转换 | Wails Wire 返回 | 前端消费行为 |
|---|---|---|---|---|
| 未知必填事件类型 | `NOT_SUPPORTED` / `RetryNever` | `hostRefusal` 同时 unwrap `ErrEventTypeUnsupported` 与 `*hostapi.Error` | `HostEventsHistoryResult{Refusal: {code:"NOT_SUPPORTED", retry:"never"}}`, `err=nil` | `bridge.eventsHistory` 抛 `HostEventsHistoryError`；`useAgentHub` 首读即终态停机（`eventsLost=true`）；`useTimelineEvents` fail-closed 不回落搜索 |
| 更高事件信封版本 | `SCHEMA_TOO_NEW` / `RetryNever` | `hostRefusal` 同时 unwrap `ErrEventSchemaUnsupported` 与 `*hostapi.Error` | `Refusal: {code:"SCHEMA_TOO_NEW", retry:"never"}`, `err=nil` | 同上，终态停止且零文本匹配 |
| 权限/作用域拒绝 | `PERMISSION_DENIED` / `RetryNever` | 透传 `*hostapi.Error` | `Refusal: {code:"PERMISSION_DENIED", retry:"never"}`, `err=nil` | 同上，终态停止 |
| 暂态服务不可用（即便文案含 `"permission denied"`） | `UNAVAILABLE` / `RetryAfterReconcile` | 透传 `*hostapi.Error` | `Refusal: {code:"UNAVAILABLE", retry:"after_reconcile"}`, `err=nil` | `useAgentHub` 不误判为终态，保持原游标重试并恢复 |
| 游标过期/不匹配 | `CURSOR_EXPIRED` | `HostEventsPage{Reset: &CursorReset}` 正常返回（非拒绝） | `Refusal=nil`, `Reset!=nil`, `err=nil` | 触发结构化重置而非错误分类 |
| 非 Host 错误（超时/取消/未打开） | 契约映射 `DEADLINE_EXCEEDED`/`CANCELLED`/`INTERNAL`（均为 `after_reconcile`） | `hostEventsHistoryRefusal` 统一映射 | `Refusal: {code, retry:"after_reconcile"}`, `err=nil` | 统一经结构化 `HostEventsHistoryError` 决策 |

---

## 3. Core 契约缺口独立核验（`DT04-CR-18` 与 `DT04-CR-19` 严格分列）

### 3.1 Gate A 剩余部分阻塞：`DT04-CR-19`（`PARTIAL_BLOCKED_BY_CORE_DT04_CR19`）

本审核者直接查验只读 Core `9ccc2007` 源码，独立确认以下三项事实：

1. **`hostapi.DeleteSessionRequest`（`hostapi/types.go:196-211`）**：仅包含 `Scope`、`KeepBranch`、`Discard`，不接受调用方期望的 checkout `Path`、非 discard 路径的 `Head` / `StatusDigest`、或 `Runtime.Kind` / `Branch` 原子前提。
2. **`hostapi.SessionRuntimeView`（`host/consumer.go:146-168`）**：Host `sessions.read` 仅暴露 `Kind` 与 `Branch`（且 `Provisioning == true` 时返回 `nil`），不暴露 `Path`、`Head`、`StatusDigest`。
3. **`planCleanup`（`runtime/worktree_safety.go:332-395`）**：当 `Role == ""`（local 会话）时在第 332–335 行直接返回 `Action: "none"`，早于对 `opts.Discard` 的检查；对非 discard 的 owner 移除也不比较 `Head`/`StatusDigest`/`Path`。
4. **独立实证**：`TestProbeWPDLocalDiscardIsSilentlyIgnored`（`-race`，`logs/04-independent-go-consumer-race.log`）输出：`CORE_GAP: local target accepted a Discard it cannot honor: action="none" discarded=false (no refusal, no ErrDiscardStale)`。

**结论**：Desktop Round 5 已在既有公开/已登记边界内做到了最大诚实度（拆分 Delete/Remove 凭证、校验 role/head/digest、Remove 重检 10 字段、Delete 核对 Host `Kind/Branch`、明确标注非原子性），但 **TOCTOU 窗口与普通清理原子前提只能由 Core 解决**。`DT04-CR-19` 必须保持 `PARTIAL_BLOCKED_BY_CORE_DT04_CR19`。

### 3.2 Gate B 阻塞：`DT04-CR-18`（`BLOCKED_BY_CORE_DT04_CR18`）

- 独立复跑 `TestR3A3_Core9ccc200_OpenStartsSchedulerBeforeReturn`（`-race`，`logs/06-bridge-wire-contract.log`）再次实证：`Core 9ccc200 lcx.Open one-shot shell marker exists before commit/supervisor: true`。
- Desktop 无法在不破坏 Core 边界的前提下阻止 `lcx.Open` 返回前的 `applyMissed`；该阻塞属于独立 Gate B 门禁，须待 Core 侧提供 `DeferScheduler` + `StartScheduler` 或等价零副作用机制后方能解除。

---

## 4. 受影响冻结消费者场景独立复验汇总

全部受影响冻结消费者场景均由本审核者携带 `-race` 独立复跑通过（`logs/04`、`logs/05`、`logs/06`）：

- **Workspace & Lifecycle**：`WS01_OpenWorkspaceState`、`HBS08R_WS01_ReopenKeepsTheRunStreamAndTerminal`、`HBS08R_SwitchToAnotherProjectStillStopsTheRun`、`HBS08R_FailedOpenKeepsTheOpenProject`、`HBS08R_AliasRetargetKeepsDesktopPathsOnTheOpenProject`、`LIFE01_ProjectSwitchStopsTheRun`、`LIFE02_ShutdownStopsTheRun`、`R3A1`、`R3A5` — **全部 PASS**。
- **Session & Run**：`SES01`、`SES02`、`SES03`、`SES04` — **全部 PASS**。
- **Approval & Permissions & Capability Fail-Closed**：`APR01_HumanGateWaitsForApproval`、`PERM01_DisabledToolIsNotRun`、`PERM02_ReadOnlyPolicyRefusesWrites`、`TestHostRevokedGrantRefusesWithoutFallback`、`TestHostUnsupportedCapabilityIsRefused`、`TestHostDeleteRefusesWithoutGrantAndNeverFallsBack` — **全部 PASS**。
- **Events History & Hub & Timeline**：`TestHostEventsHistoryIsCoresHistory`、`TestHostEventsHistoryRefusesANewerEventSchema`、`TestHostEventsHistoryIsScopedToTheSession`、`TestR5History*`、前端 `useTimelineEvents`（19/19）+ `useHubStream`（12/12）+ `useAgentHub.r5.stream`（8/8）+ Neon 实桥探针 #1–#3 — **全部 PASS**。
- **Delete / Worktree**：`TestWorktreeCleanupOutcomes`（8 subtests）、`TestR4DeleteRemove*`、`TestR5Delete*`、`TestR5Remove*`、Neon 跨操作伪造与脏工作区漂移探针、前端 `WorktreeCleanupDialog` + `worktree-cleanup` + Neon 实桥探针 #5 — **全部 PASS**。
