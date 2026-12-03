# 工作包 D：破坏性目标身份（Round 5）

- **冻结候选**：Desktop `21904818ac0744692dc7589853943030f40f1e48`（Tree `e7e058cd2568045eac726d9f9d961bf4df64efe8`）× Core `9ccc20075de0f07d472e2d250348a4cb66df616c`（Tree `e593758203bd14fa50c567178dd4fd956f8f8f9b`）
- **范围**：`internal/backend/worktree.go`（+ `WorktreeInspection`/`WorktreeCleanup`/inspection 记录）、`app.go` 的 `InspectSessionWorktree`/`DeleteSession`/`RemoveSessionWorktree` 定义、前端 `types.ts`/`lib/worktree-cleanup.ts`/`components/worktree/WorktreeCleanupDialog.tsx`。
- **状态**：实现者自验。不自签独立 PASS。

---

## 1. Core `9ccc200` 的实际事实（决定 Desktop 能承诺什么）

| 事实 | 位置 | 后果 |
|---|---|---|
| `hostapi.DeleteSessionRequest` 只有 `KeepBranch` 与可选 `WorktreeDiscard{ExpectHead, ExpectStatusDigest}` | `hostapi/types.go:196-211` | 请求不携带会话身份、运行时种类或 checkout 身份；Host 边界没有身份 CAS |
| `planCleanup` 只在 `Discard != nil` 且 `Role == WorktreeOwner` 时比较 head/digest | `runtime/worktree_safety.go:332-395` | 非 discard 的移除**不**比较任何目标状态 |
| `planCleanup` 的 `case ""`（local 会话）在比较 digest **之前**返回 `Action "none"` | 同上 | 对 local 目标携带 `Discard` 被静默忽略，不拒绝（探针 `probes/wpd-local-discard-gap.review.go.txt` + `logs/wp-d-probe-core-gap.log`：`action="none" discarded=false`，无 `ErrDiscardStale`） |
| 真正的目标重新检查发生在 Core 的 run lock / worktree lease 之内 | `cleanupOwnedWorktree`（`worktree_safety.go:500-580`） | Core 的租约与清理矩阵是唯一权威前提；Desktop 的检查只是「已知过期即停止」 |

## 2. 生产修复

1. **`WorktreeCleanup` 增加 Desktop 自有确认字段** `expectedHead`、`expectedStatusDigest`（`internal/backend/worktree.go`、`frontend/src/types.ts`）。它们不是 Core 契约字段，只用于在派发前把「用户确认的目标」与「Desktop 签发的检查」对齐。
2. **`validateInspectedCleanup`**（同文件）在 `Runtime.mu.RLock()` 内、派发前拒绝：
   - `discard` 只允许 `role == owner`，且 `ExpectHead`/`ExpectStatusDigest` 必须等于 Desktop 签发的检查（否则 `ErrDeleteTargetStale`）；
   - 移除**仍存在**的 owner checkout 必须携带 `expectedHead`+`expectedStatusDigest` 且等于检查值（非 discard 的破坏性移除也受约束）；
   - `keepBranch` 与 `discard` 互斥。
3. **inspection 记录保存整份 Core 检查**（`worktreeInspectionRecord.inspection`），使派发前可以逐字段比较。
4. **Embedded `Remove` 缝的派发前重新检查**：`worktreeIdentityDrift` 比较 `role`/`owner`/`path`/`branch`/`exists`/`registered`/`branchExists`/`head`/`statusDigest`/`uncertain`；任一差异即 `ErrDeleteTargetStale`，`deleteDispatchHook` 计数为 0。`TargetHead`/`UnappliedCommits` 是主 checkout 的上下文而非目标身份，不参与比较（Core 在自身租约内重新评估）。
5. **Host-only `Delete` 的可观察漂移**：`deleteTargetRuntimeDrift` 在带 `inspectionToken` 时经 `sessions.read`（`GetSessionRow`）把 Host row 的**权威运行时身份**与检查时的目标比较（`deleteRuntimeDrift`）：
   - `Runtime.Kind` 与检查时的 `local`/`worktree` 相反即拒绝（local → worktree、worktree → local 均拒绝）；
   - worktree 目标再比较 **`Runtime.Branch`**：这是 Host 投影里唯一能证明「是哪个 checkout」的权威字段（`host/consumer.go` 的 `sessionRuntimeView` 只在 `RuntimeWorktree` 且 path 非空时投影 branch，并做 `consumerID` 约束）。branch 已知不同即拒绝；**owner 目标的 branch 读不到时 fail-closed**（破坏性移除不可证明即不做）。borrower / uncertain 目标不触碰磁盘，branch 不可读不阻断会话删除；
   - 「是否 worktree」按检查中的 `path`/`branch` 判定，而不是 `role`：`Role` 尚未确立的 provisioning 绑定仍是 worktree；
   - `NOT_FOUND` 交由 Host 自身删除（`cleanup_pending` 必须可续），其他读失败即停止；**不引入任何 Engine 直连**，`DeleteSession` 仍为 `MIGRATED_HOST`（`coreCalls: []`）。
6. **前端**：`InspectedWorktreeOwner` 携带 `role`/`head`/`statusDigest`；`buildBoundWorktreeCleanup` 附带 `expectedHead`/`expectedStatusDigest`；新增 `discardAllowedForRole`，非 owner 目标既不展示 discard（`worktreeCleanupChoices`）也不发送 discard（`WorktreeCleanupDialog.run`）。

6. **预派发停止的对外处置（fail-closed 且可操作）**：`staleTargetRefusal` 只把 Desktop 自己的 `ErrDeleteTargetStale` 转成既有的 `WorktreeRefusal{Code: "stale"}`（`WorktreeRefusalStale`）**outcome**，不再作为不透明错误抛给页面；其他错误（`ErrNoWorkspace`、`ErrWorkspaceChanged`、Host 读失败等）保持为错误。理由：陈旧停止没有尝试任何变更、也没有待续工作，属于「拒绝」而非「失败」；对话框对 `stale` 走既有回退文案（`worktreeRefusalChanged`：「Worktree 已不是刚才显示的状态，没有删除任何内容。请查看当前状态后再选择。」）并**重新 inspect**，用户不必关闭重开。`ErrDeleteTargetStale` 仍是 Runtime 内部的判定哨兵（`validateWorktreeTargetLocked` / `worktreeIdentityDrift` / `deleteRuntimeDrift` 均返回它），单元测试直接断言该哨兵与映射边界。

## 3. 回归（全部在冻结候选上以本地 Core `9ccc200` 运行）

| 测试 | 断言 |
|---|---|
| `TestR5DeleteRefusesChangedCheckoutBeforeDispatch` | 原 Round 4 场景：local → worktree 后旧确认返回 `WorktreeRefusalStale`，派发 0；当前确认恰好派发 1 次，由撤销的 Host 授权拒绝；fixture 完好。原探针仍期待裸 Go error，保留原样及结果。 |
| `TestR5DeleteRefusesDiscardForNonOwnerBeforeDispatch` | local 目标的 discard 在派发前拒绝，0 派发 |
| `TestR5DeleteRefusesDiscardDigestNotFromInspectionBeforeDispatch` | 伪造 status digest 的 discard 在派发前拒绝，草稿文件仍在 |
| `TestR5DeleteRequiresInspectedHeadAndDigestForOwnerRemoval` | 缺 head/digest、错误 digest 均 0 派发；正确身份经 Host 成功删除 |
| `TestR5RemoveRefusesChangedHeadBeforeDispatch` | 检查后提交的 commit 使 HEAD 变化 → 0 派发，新文件仍在 |
| `TestR5RemoveRefusesLocalToWorktreeDriftBeforeDispatch` | local → worktree 漂移 → 0 派发，新 checkout 仍在 |
| `TestR5DeleteRefusesWorktreeToLocalDriftBeforeDispatch` | worktree → local 漂移（直接 Core 移除）→ 0 派发 |
| `TestR5RefusesOperationMismatchBeforeDispatch` | 确认的操作与调用的操作不符（`delete` 确认用于 `remove`，反之亦然）→ 0 派发 |
| `TestR5AppRefusesOwnerRemovalWithoutInspectedIdentity`、`TestR5AppRefusesDiscardForLocalSession` | Wails `App` 边界同样 fail-closed，且以 `stale` refusal outcome 返回 |
| `TestR5DeleteRuntimeDriftComparesHostBranch`（11 例 + 映射边界） | Host row 的 kind/branch 比较：owner 改 branch → stale；owner branch 不可证明 → stale；borrower branch 不可证明 → 放行（不触盘）；local↔worktree 反向漂移 → stale；runtime 缺失/未知 → stale；只有 `ErrDeleteTargetStale` 被映射为 refusal |
| `TestR5DeleteRefusesHostBranchNotNamedByInspectionBeforeDispatch` | 确认的检查与 Host row 的 branch 不一致 → 0 派发、fixture 完好（用真实 `SetGrants` 授权作为「是否到达边界」的探针，不伪造授权） |
| `worktree-cleanup.test.ts`（11 项）、`WorktreeCleanupDialog.test.tsx`（4 项）、`WorktreeCleanupDialog.sr04.test.tsx`（4 项）、`r4_delete_binding.test.tsx`（载荷断言已按新契约更新） | 前端确认面与既有行为 |

日志：`logs/wp-d-green-r5-backend.log`、`logs/wp-d-green-r5-app.log`、`logs/wp-d-green-r5-race.log`、`logs/wp-d-vitest-worktree.log`、`logs/wp-d-go-vet.log`、`logs/wp-d-go-test-backend-all.log`、`logs/wp-d-go-test-root.log`、`logs/wp-d-probe-core-gap.log`，以及本轮补充的 `logs/wp-d-r5-green-target-binding.log`（33 项 PASS）、`logs/wp-d-r5-red-branch-identity.log`（移除 branch 比较即 RED）、`logs/wp-d-r5-red-stale-disposition.log`（回退为裸 error 即 RED，含 Wails `App` 包）。

**RED 依据**：`logs/02-red-r4-git.log`（Round 4 保存的 Sol 探针在修复前候选上失败：`want stale before dispatch, got err=PERMISSION_DENIED ... dispatch=1`），即本工作包修复的正是「旧确认被派发到已变化的 checkout」这一路径。

## 4. 真实限制（不夸大）

1. **不是锁。** Desktop 的检查与 Core 的变更之间仍有窗口；窗口内发生的变化由 Core 的 run lock、worktree lease 与（对 discard 的）head/digest 比较裁决。Desktop 不声称能阻止，也不声称「Desktop 锁保护 Core」。
2. **`Delete` 只能证明 Host 投影里的运行时身份（kind + branch），不能证明 checkout 身份。** `session.delete` 请求不含 checkout 身份；Host row 不携带 checkout 路径、HEAD 或 status digest（`SessionRuntimeView` 只有 `kind` 与受 `consumerID` 约束的 `branch`）。因此同一会话仍是 worktree、branch 未变、但目录内容在检查后变化的情况，Host 路径**无法**在派发前证明；此时由 Core 的清理矩阵（dirty/unapplied/ignored 拒绝）兜底，而不是 Desktop 的 CAS。反过来，owner 目标的 branch 若被 Host 投影省略，Desktop 会一直拒绝（fail-closed）；合法出路是先走 `RemoveSessionWorktree`（Embedded 缝，以 Core 检查的 path/head/digest 重新证明目标），再把已变成本地的会话删除。这是刻意的保守取舍，已登记于 `DT04-CR-19`。
3. **`Remove` 的重新检查是 best-effort 读取。** 它发生在 `r.mu.RLock()` 内但在 Core 租约之外；Core 在租约内会再次 inspect 并重新 plan。
4. **`Discard` 对 local 目标的语义仍由 Core 决定**（当前：静默忽略）。Desktop 的拒绝是客户端侧的保守策略，不是 Core 契约。
5. **不证明 Host grant 语义。** 测试只使用真实 Host 授权（`SetGrants`）作为「已到达边界」的探针，不伪造授权、不绕过授权。
6. **检查 token 绑定操作。** 集成阶段从同一检查分别签发 Delete、Remove token。Runtime 比较记录中的 operation 与实际调用，单改请求字段不能使旧凭证用于另一操作。该绑定只防止消费端使用错误的确认，不替代 Host grant 或 Core 原子前提。
7. **同 branch 的普通清理没有原子身份比较。** Core `9ccc200` 的 `planCleanup` 对非 discard 的 owner 移除不比较任何 path/head/status；Desktop 的 `expectedHead`/`expectedStatusDigest` 只是**自己的**确认字段，不进入 `DeleteSessionRequest`（Host 契约没有该字段）。branch 未变、目录内容在检查与派发之间变化的窗口，Host 路径无法证明，只能由 Core 的清理矩阵兜底。因此本工作包**不声称**原子性，`DT04-CR-19` 保持未关闭，Gate A 该条目只能按 partial 接受。

## 5. 契约缺口

`DT04-CR-19`（P2 / **未关闭，登记为 HB-S08 Gate A 的剩余部分阻塞项 `PARTIAL_BLOCKED_BY_CORE_DT04_CR19`**）已登记于 `docs/desktop-2.0/CORE_REQUIREMENTS_REGISTER.md`，实现记录见 `docs/desktop-2.0/host-integration/DT04_IMPLEMENTATION_RECORD.md` §4.24：Core 需要 `DeleteSessionRequest` 的原子目标身份比较（会话 id + 运行时种类 + checkout 路径 + head + status digest，并在 local 目标上显式拒绝 `Discard`），或明确 local 目标的 `Discard` 语义并返回可区分错误。
