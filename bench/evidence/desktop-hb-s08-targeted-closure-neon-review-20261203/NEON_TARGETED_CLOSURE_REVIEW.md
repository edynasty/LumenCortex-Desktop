# LumenCortex Desktop — HB-S08 Targeted Closure (`5fdc0525`) 独立消费者契约复验报告（Gemini 4 Neon）

- **复验日期**：2026-12-03
- **独立审核者**：Gemini 4 Neon（主审消费者契约、typed `stale`、Host 授权边界、生产调用链、Wails Binding/Allowlist 与证据真实性；只读，不修改任何生产代码或 Core）
- **最终冻结生产候选**：`5fdc0525262153ba3ccf74745d5287a61cfe3b41`（Tree `6a4184556bcfd6e448f7c25203a62e76b0c64359`；取代此前 `3170af81`）
- **对应最新证据提交**：`986645c53e3c25a2859a03aa50a68f1870cfae38`（实施分支 `feat/desktop-2.0-hb-s08-targeted-closure-opus`）
- **Core 基线（只读）**：`9ccc20075de0f07d472e2d250348a4cb66df616c`（Tree `e593758203bd14fa50c567178dd4fd956f8f8f9b`，`core_dirty=0`）
- **完整生产增量**：`git diff 975a1a51 5fdc0525 -- . ':!bench'`（16 files changed, +1051/-28；6 笔生产/记录提交；中间证据提交 `bf761709` 含 0 个生产路径）
- **正式独立裁决**：**`TARGETED_CLOSURE_NEON_CONSUMER_PASS_WITH_CORE_BLOCKERS`**

> **裁决边界声明**：本裁决严格绑定 `5fdc0525`，继承并延续 `83ffa057`（基线 `975a1a51`）中未改动部分的既有消费者契约验证，同时对 `975a1a51..5fdc0525` 的 D01/A01 全部生产增量进行了独立源码审查与独立探针复验。本裁决**保留** `PARTIAL_BLOCKED_BY_CORE_DT04_CR19` 与 `HB_S08_FINAL_GATE_BLOCKED_BY_CORE_DT04_CR18`；**不签署完整 HB-S08 PASS**；不开启 Round 6 / DT-05；不变更 HP-P2 授权。

---

## 1. D01（`OPUS-R5-D01`）10 项补充要求独立复验结论

经逐行审查 `internal/backend/worktree.go`、`frontend/src/components/worktree/WorktreeCleanupDialog.tsx`、`docs/desktop-2.0/host-integration/direct-allowlist.json` 与独立探针执行（`logs/01`、`logs/02`、`logs/03`），10 项要求全部验证通过：

| # | D01 复验要求 | 独立源码与行为核验 | 独立测试 / 探针证据 | 结论 |
|---|---|---|---|---|
| 1 | 每次 Delete 都需要有效的后续重读 | `issue("delete")` 初始化 `reread=false`；`InspectSessionWorktree` 先取 `observedAfter := r.worktreeObservationMark()` 再调 Core，仅当 `existing.issued <= observedAfter` 且无漂移才置 `reread=true`；`consumeRereadConfirmation` 无重读即返 typed `stale` | `TestR5DeleteRefusesConfirmationWithoutReread`、`TestR5DeleteRereadMustStartAfterTheConfirmationWasIssued`、`TestNeonTC_D01DistinguishesHostGrantRefusalFromPreDispatchStale`（`logs/02`） | **PASS** |
| 2 | 同一次重读不能被两次 Delete 重复使用 | `consumeRereadConfirmation` 在 `r.inspectionMu.Lock()` 内原子检查并清除 `rec.reread = false` | `TestR5DeleteRereadMatrixGrantRevokedAndEveryDeleteNeedsItsOwnRead`、`TestNeonTC_D01DistinguishesHostGrantRefusalFromPreDispatchStale`（`logs/02`） | **PASS** |
| 3 | Host 拒绝后，未经新重读的再次调用返回 typed `stale` | 首次 Delete 在调 Host 前已清除 `rec.reread=false`；Host 拒绝后恢复授权直接重试返回 `WorktreeRefusalStale`、`dispatch` 不增加 | `TestNeonTC_D01DistinguishesHostGrantRefusalFromPreDispatchStale` 步骤 2→3（`logs/02`） | **PASS** |
| 4 | 并发 Delete 不得重复消耗同一确认的重读资格 | `consumeRereadConfirmation` 读写全程受 `r.inspectionMu.Lock()` 保护 | 独立并发竞态探针 `TestNeonTC_D01ConcurrentDeletesConsumeOneRereadExactlyOnce`（6 协程并发 `-race`：`dispatched=1, permDenied=1, staleRefused=5`）（`logs/02`） | **PASS** |
| 5 | 迟到的旧读取不得复活已作废的确认 | 漂移发现即 `delete(r.worktreeInspections, key)`，已删确认不在表内；早于签发的旧读取因 `existing.issued > observedAfter` 被跳过 | `TestNeonTC_D01LateReadCannotResurrectInvalidatedConfirmation` + `TestR5DeleteRereadMustStartAfterTheConfirmationWasIssued`（`logs/02`） | **PASS** |
| 6 | 新增 ignored 文件、普通未跟踪文件、HEAD、checkout 变化被实际预检查拒绝 | `worktreeIdentityDrift` 对比 10 项身份字段（含 `StatusDigest` 覆盖 ignored/untracked/modified、`Head`、`Path`、`Role`、`Branch`） | `TestR5DeleteRefusesIgnoredFileSeenByRereadBeforeDispatch`、`TestR5DeleteRereadMatrixKeepBranch`（4 子项）、`TestR5DeleteRereadMatrixDefaultCleanup`、`TestR5DeleteRereadMatrixDiscard`、`TestR5DeleteRereadMatrixLocalToWorktree`/`WorktreeToLocal`（`logs/02`） | **PASS** |
| 7 | 合法未变化目标仍能正常执行 | KeepBranch、默认清理、Discard 经未变重读后均恰好派发 1 次并正确清理 | `TestR5DeleteKeepBranchAfterUnchangedRereadRemovesCheckoutAndKeepsBranch`、`TestNeonTC_D01DistinguishesHostGrantRefusalFromPreDispatchStale` 步骤 5、`TestR5AppRefusesOwnerRemovalWithoutInspectedIdentity`（`logs/02`） | **PASS** |
| 8 | Host 授权撤销仍正确到达授权边界并被拒绝（严格区分预派发 `stale` 与 Host grant 拒绝） | 撤销 `sessions.delete` 授权且重读未变时，请求到达 Host（`dispatch=1`）并返回 `PERMISSION_DENIED` 错误（`Refusal==nil`，绝不统计为零派发）；撤销 `sessions.read` 授权时于 `deleteTargetRuntimeDrift` 返回 `PERMISSION_DENIED` 错误（非 `stale`） | Go `TestNeonTC_D01DistinguishesHostGrantRefusalFromPreDispatchStale` 步骤 1/2/4 + `TestHostDeleteRefusesWithoutGrantAndNeverFallsBack`（`logs/02`）；前端实桥探针 #2 `PERMISSION_DENIED`（`logs/03`） | **PASS** |
| 9 | `stale` 后用户必须重新确认，不自动删除 | `WorktreeCleanupDialog.tsx:219-221,255-286` 收到 `outcome.refusal` 后调 `refused(...)` 展示 `worktreeRefusalChanged` 并重新 inspect，只更新视图等待用户再次点击，绝不自动重调 `deleteSession`；前端唯一 `deleteSession(` 调用点即 `WorktreeCleanupDialog.tsx:218` | 独立实桥探针 #1（`probes/neon-tc-consumer.review.test.tsx`，`logs/03`）+ `WorktreeCleanupDialog.test.tsx`（6/6 PASS） | **PASS** |
| 10 | `DeleteSession` 保持 `MIGRATED_HOST`，无新增 Engine 旁路 | `direct-allowlist.json` 中 `DeleteSession` 的 `coreCalls` 仍为 `[]`；重读由前端通过已登记的 `InspectSessionWorktree` 发起 | `TestHostDirectAllowlist` + `TestHostBaselineWailsBindings`（193 绑定）（`logs/01`） | **PASS** |

- **CR-19 残留窗口独立确认**：独立运行 `TestOpusTCResidualWindowAfterRereadIsCoreCR19`（`-race`，`logs/02`），按预期 FAIL（`EXIT=1`）：在 Desktop 最后一次重读与 Core 实际执行之间写入 `.env`，Core `9ccc2007` 仍删除了 `.env` 且未拒绝。因此 D01 **未端到端关闭**，继续保留 **`PARTIAL_BLOCKED_BY_CORE_DT04_CR19`**。

---

## 2. A01（`OPUS-R5-A01`）独立源码与生产组合复验结论

经逐行审查 `frontend/src/app/hooks/useWorkspaceController.ts`、`useSessionMaintenanceActions.ts:83` 及全部生产写入点（全局搜索 `setWorkspaceState(`、`beginWorkspaceUpdate(`、`readWorkspace(`），并独立执行组合回归与基线红绿对照（`logs/03`、`logs/05`）：

1. **生产写入边界完整性**：
   - 全仓库 `frontend/src` 唯一函数式 `setWorkspaceState(` 调用点确为 `useSessionMaintenanceActions.ts:83`（删除回执后即时剪除已删会话与 `activeRuns`）。
   - `useWorkspaceController.ts:144` 定义 `const setState = useCallback<Setter>((update) => { capture()(update); }, [capture])`，确认 `useSessionMaintenanceActions.ts:83` 确实经 controller `capture()` 分配新序号 `seq = ++clock.current`、记录当前 owner，并以补丁形式压入 `patches.current`。
   - 早于删除发出的在途 `GetState` 快照随后完成时，`install()`（`useWorkspaceController.ts:110-113`）按提交顺序重放所有 `patch.stamp >= seq` 的保留补丁，且 `keepNewerRows` 仅遍历 `next.sessions`（不会复活被删除剪除的行），已删会话绝不复活；一旦删除自身的后续 `GetState` 到达，`snapshotSeq` 越过该补丁后自动清理。
2. **核心机制核查**：
   - **完整快照与局部补丁分离**：快照仅受 `snapshotSeq` 与 `snapshotFloor` 约束，不再被先完成的单行补丁作废；局部补丁保持 `seq >= accepted.current` 规则。
   - **`updatedAt` 冲突解决**：`keepNewerRows`（`useWorkspaceController.ts:75-86`）按 `Date.parse(was.updatedAt) > Date.parse(row.updatedAt)` 保留 Core 较新行，未知日期（`NaN`）沿用补丁。
   - **64 补丁上限与 `snapshotFloor`**：第 65 个补丁触发 `patches.current.shift()` 并抬高 `snapshotFloor = max(snapshotFloor, shifted.stamp + 1)`，拒绝更早发出的快照以防漏补丁安装。
   - **Workspace owner 与 A→B→A**：普通 `readWorkspace`（`open=false`）严格检查 `sameOwner(owner, before) && sameOwner(next, before)`，绝不更换 owner；`open=true` 切换 owner 时清空 `patches.current`。
3. **独立红绿实证与生产组合矩阵**：
   - 同一份 `workspaceCommit.a01.composition.test.tsx` 在基线 `975a1a51` 上独立实测 **10/13 PASS、3 FAILED**（Stop 线程先完成、Stop 生命周期通知竞争、审批后启动；`logs/05`）；
   - 在候选 `5fdc0525` 上独立实测 **13/13 PASS**（覆盖 Stop 两种完成顺序、生命周期通知竞争、线程/快照反序完成、局部/完整读取部分失败、审批后新 Run 显示、删除与在途 State 两种顺序、A→B 同 Session ID、普通读取不换 owner、A→B→A、Stop 后 Continue/Retry/Review 恢复；`logs/03`）；
   - 原样 Opus A01 探针 **3/3 PASS** + 独立实桥探针 #3（验证 `useSessionMaintenanceActions.ts:83` + 64 补丁 `snapshotFloor`）**PASS**（`logs/03`）。

---

## 3. 非阻塞观察项（不构成修订阻塞）

| ID | 级别 | 位置 | 说明 |
|---|---|---|---|
| `NEON-TC-OBS-01` | Observation（非阻塞） | `internal/backend/worktree.go:784-797`（`consumeRereadConfirmation`） | `consumeRereadConfirmation` 清零 `rec.reread = false` 时未推进一次单调消费下限（例如 `rec.rereadAfter = ++r.inspectionSeq`）。在生产单一 `WorktreeCleanupDialog`（有 `inFlightRun` 互斥锁）下不可达；仅在极端并发双调用方场景下，若另一并发 `InspectSessionWorktree` 启动于 Delete #1 消耗重读之前并在 Host 拒绝 Delete #1 之后返回，可能再次将 `rec.reread` 置 `true`。鉴于单次重读复用、并发 Delete 竞态与漂移作废不复活均已确定性闭合，记录为非阻塞防御观察项，不退回候选。 |
| `NEON-R5-OBS-01/02/03` | Observation（延续自 `83ffa057`） | 见 Round 5 报告 | 维持非阻塞观察项，不纳入本轮定向闭环范围。 |
