# Desktop HB-S08 Round 5 定向整改报告 · Opus（OPUS-R5-D01 / OPUS-R5-A01）

**结论：`DT04_HB_S08_TARGETED_CLOSURE_READY_FOR_REVIEW`，同时保留 `PARTIAL_BLOCKED_BY_CORE_DT04_CR19` 与 `HB_S08_FINAL_GATE_BLOCKED_BY_CORE_DT04_CR18`。** 两项 Desktop 缺陷中 Desktop 能控制的部分已修复，并按正式授权逐项补齐了回归矩阵，全部为实施者自验。D01 没有端到端完整关闭：Desktop 最后一次检查与 Core 执行变更之间仍有窗口，在这个窗口里写入的被忽略文件仍会被删除，只有 Core CR-19 能关闭（`CORE_CR19_SUPPLEMENTAL_EVIDENCE.md`）。本报告不是独立 PASS，也不签署 HB-S08 PASS。

| 对象 | Commit | Tree |
|---|---|---|
| 整改基线（Round 5 生产候选） | `975a1a511c2420198286374a3168296fa3e19a2b` | `094a7f7ea516328849d321050b7c7be18fbb9c55` |
| **本轮生产候选** | `5fdc0525262153ba3ccf74745d5287a61cfe3b41` | `6a4184556bcfd6e448f7c25203a62e76b0c64359` |
| 上一版候选（被取代，见下文） | `3170af81d405e6759393d28a1433185f511e779c` | `2a0a5f732fc0933d363223be7a20c203cf4545d2` |
| Core（未修改） | `9ccc20075de0f07d472e2d250348a4cb66df616c` | `e593758203bd14fa50c567178dd4fd956f8f8f9b` |
| Finding 来源（Opus Round 5 独立审核） | `02f1d28da205f7493ce410d4b6d500e1cd96b4c3` | — |

## 提交与范围

生产提交共 6 笔，生产差异 `git diff 975a1a51 5fdc0525 -- . ':!bench'` 为 16 个文件，+1051/−28：

1. `92658142` fix：Host-only Delete 前重读 worktree（D01）。
2. `87379aea` fix：完整 State 快照与单行补丁分开提交（A01）。
3. `3170af81` docs：`DT04_IMPLEMENTATION_RECORD.md` §4.25（上一版候选）。
4. `e4c7041a` fix：每次 Delete 消耗一次重读，并补齐 D01 回归矩阵。
5. `a6beefbc` test：A01 生产组合回归矩阵。
6. `5fdc0525` docs：§4.25 补记（本轮候选）。

`975a1a51..5fdc0525` 中间还夹着 `bf761709`。它是上一版候选的证据提交，只改了 `bench/evidence/`，不包含任何生产路径（`logs/11-candidate-identity.log`：`NON_EVIDENCE_PATHS=0`）。分支已推送，不改写历史，所以它留在原位置。复验请以上面的 `git diff` 作为生产差异。本次的证据提交同样在候选之后单独提交。

**为什么取代 3170af81。** 对照正式授权复查时发现两处缺口。第一，一次重读可以被多次 Delete 重复使用：Host 拒绝之后，同一个确认无须再读就能再次发送。第二，§4.3 和 §5.3 要求的真实回归矩阵当时只覆盖了一部分。两处都在 `e4c7041a`、`a6beefbc` 补齐，上一版候选的结论因此不再单独成立。

## OPUS-R5-D01（P1）：破坏性删除的目标漂移

**缺陷。** 用户按检查 I 确认「保留分支并删除」之后，owner checkout 里出现了一个被忽略的文件（`.env`）。Host-only `DeleteSession` 只能从 Host 行读到运行时种类和 branch，看不到 HEAD 和状态摘要，于是确认原样到达 Core。Core 的清理矩阵接受带被忽略文件的 KeepBranch，删除了目录和 `.env`。基线复现见 `logs/01-baseline-975a1a51-repro.log`：1 项失败，3 项对照通过。

**实际生产调用链。**

- 检查：`WorktreeCleanupDialog` → `bridge.inspectSessionWorktree` → `App.InspectSessionWorktree` → `Runtime.InspectSessionWorktree`（已登记的 Embedded 读取缝）→ `bindWorktreeInspection`。
- 删除：`WorktreeCleanupDialog.run` 先重读，再 `bridge.deleteSession` → `App.DeleteSession` → `Runtime.DeleteSessionBound` → `deleteSession`。依次经过 `validateWorktreeTargetLocked`（Workspace、generation、Session、operation、checkout path、检查凭证）、`deleteTargetRuntimeDrift`（Host 行记录的运行时种类和 branch）、`consumeRereadConfirmation`，最后才调用 Host `DeleteSession`。`DeleteSession` 仍不直连 Engine，`TestHostDirectAllowlist` 通过。
- Remove 走已登记的 Embedded 缝，派发前由 Desktop 自己再检查一次，比较 10 个身份字段，本轮未改。

**修复。**

- 对话框在每次 Delete 前重读 Core 的检查。重读失败就报错，什么也不删。重读期间 Workspace 已切换就关闭对话框。发送的始终是用户确认的那份凭证，不是重读结果。
- `bindWorktreeInspection` 把每次检查与「这次读取开始之前」已签发的同 owner 记录比较（`worktreeIdentityDrift`：role、owner、path、branch、目录存在、git 登记、branch 存在、HEAD、状态摘要、确定性）。目标变了就删除那条记录，这个确认从此无法到达破坏性调用；没变就标记为已重读。开始时间早于记录签发的读取不计入，因为它可能比确认还旧。
- `consumeRereadConfirmation` 只接受「仍存在且已被这样一次读取验证过」的凭证，并在接受时消耗这次重读。同一个确认要再次发送（例如 Host 拒绝之后），必须再读一次。否则返回既有的 `stale` 拒绝，Host 派发 0 次。
- `stale` 之后对话框显示 Core 的最新检查，等用户重新选择，不会自动重发。

**§4.3 真实回归矩阵**（真实 Embedded Core、临时 Git 仓库；每个拒绝都核对 0 次派发，并核对会话、目录和分支保持不变）：

| 场景 | 测试 |
|---|---|
| 检查后新增被忽略文件（`.env`） | `TestR5DeleteRefusesIgnoredFileSeenByRereadBeforeDispatch`；Opus D01 原探针 |
| 检查后新增未跟踪文件、修改已跟踪文件、HEAD 改变 | `TestR5DeleteRereadMatrixKeepBranch`（3 个子用例） |
| 同 branch、不同 checkout（`git worktree move`） | `TestR5DeleteRereadMatrixKeepBranch/checkout_moved,_branch_unchanged` |
| local → worktree、worktree → local | `TestR5DeleteRereadMatrixLocalToWorktree`、`TestR5DeleteRereadMatrixWorktreeToLocal`；以及只检查不重读的 `TestR5RemoveRefusesLocalToWorktreeDriftBeforeDispatch`、`TestR5DeleteRefusesWorktreeToLocalDriftBeforeDispatch` |
| KeepBranch、默认清理、Discard、Remove | `TestR5DeleteKeepBranchAfterUnchangedRereadRemovesCheckoutAndKeepsBranch`、`TestR5DeleteRereadMatrixDefaultCleanup`、`TestR5DeleteRereadMatrixDiscard`、`TestR5RemoveRefusesChangedHeadBeforeDispatch` |
| operation 混用 | `TestR5RefusesOperationMismatchBeforeDispatch`、`TestR4DeleteRemoveRejectsCheckoutDriftAndOperationMismatch`（均已加入重读步骤） |
| A/B 同一个 Session ID、A→B→A | `TestR4DeleteRemoveRejectsStaleWorkspaceSameSessionID`、`TestR4DeleteRemoveRejectsABAGenerationMismatch`（重读在新 owner 下进行，既不能验证、也不能复活旧确认） |
| Host 授权被撤销 | `TestR5DeleteRereadMatrixGrantRevokedAndEveryDeleteNeedsItsOwnRead`：重读未变时请求到达 Host，以 `PERMISSION_DENIED` 被拒，fixture 不变 |
| 一次重读只用一次 | 同上：Host 拒绝后，在同一次重读上第二次 Delete 返回 `stale` 且 0 次派发；重新读取后恰好派发一次并成功 |
| 合法的当前确认 | 默认清理、Discard、KeepBranch 在用户确认当前状态后各恰好派发一次并成功 |
| 对话框 | `WorktreeCleanupDialog.test.tsx`：Delete 前重读、重读失败不删除、`stale` 后显示新读到的 `.env` 并要求重新确认、第二次 Delete 携带新凭证 |

**协议变化。** 检查凭证必须先经过一次之后开始的 `InspectSessionWorktree` 验证，才能用于 Delete，而且每次 Delete 消耗一次重读。只检查一次就删除、或在一次重读上发送第二次 Delete，现在都返回 `stale`。生产中唯一的调用方是清理对话框，它每次都会先重读。Round 4 原样探针 `delete-round4.review.go.txt` 第 37 行（单次检查后直接删除应到达授权边界）因此不再成立，记为失败，不计 PASS。同一场景加上重读后仍恰好一次到达授权边界（`TestR5DeleteRefusesChangedCheckoutBeforeDispatch`）。

**Desktop 关不掉的部分（CR-19）。** 用户思考期间（分钟级）的漂移已被拦截，但重读不是 Core 的锁。`logs/07-go-original-probes.log` 的残留窗口探针在 Desktop 全部检查之后、Host 请求之前写入 `.env`，Core 仍然删除了它，返回结果还报告 `IgnoredFiles:[]`。`hostapi.DeleteSessionRequest` 只携带 `KeepBranch` 和可选的 `Discard`，KeepBranch 删除没有任何可交给 Core 比较的身份，所以这个窗口不可能由 Desktop 侧任何检查关闭。`Runtime.mu.RLock` 也不是 Core 的清理锁。零派发只说明已知的过期目标被拒绝，不说明检查与 Core 变更之间没有 TOCTOU。这部分归 CR-19。

## OPUS-R5-A01（P2）：完整快照被单行补丁作废

**缺陷。** 所有 `WorkspaceState` 写入共用一个提交序号。Stop 时 `reconcileAuthoritative` 并行发出 State 读取和线程读取；线程读取先完成，它的单行补丁（`interrupted`）抬高了序号，更早发出的权威快照（`activeRuns: []`）随后被丢弃。窗口显示 `interrupted`，`activeRuns` 却仍是 `[r1]`，线程看起来还在运行，Continue、Retry 和 Review 都被 `running` 挡住。基线复现：2 项失败，1 项对照通过。

**修复（`useWorkspaceController`）。**

- 完整快照（值写入，来自 `bridge.state()`）与局部补丁（函数写入）分开提交边界。快照只会被更新发出的快照取代。补丁保持原规则：任何更晚的提交都会取代它。
- 迟到的快照照样安装，再把它发出之后才提交的补丁按提交顺序叠加上去。删除剪除、新建会话行和行补丁因此都保留，已确认的删除不会因迟到快照恢复。
- 同一行发生冲突时，按 Core 的 `updatedAt` 保留较新的行，不拿请求完成顺序冒充数据版本。版本未知时沿用补丁。
- 最多保留 64 个补丁。超出时抬高快照下限：更早发出的快照会被拒绝，不会缺补丁安装。Owner 切换清空补丁。普通读取依旧不能更换 owner。

**§5.2 生产写入方核对。** 只有 `useWorkspaceController` 发布 `WorkspaceState`，所有写入都经过它的 `capture()`。写入方式有三种：`readWorkspace`（`useRuntimeEvents` 的生命周期通知、`reconcileAuthoritative`、Start 之后），`beginWorkspaceUpdate`（`useSessionRuntimeState.refreshCurrent` 的行补丁、新建会话、`updateSessionUI`、OMP 导入、Debug 会话、`completeWorktreeCleanup` 的权威回读），以及对 controller `setState` 的直接调用。审批、Stop、Continue、Retry、Review 都经过同一个 `reconcileAuthoritative`。

**`useSessionMaintenanceActions.ts:83` 判定：不是绕过。** 这是生产中唯一一处函数式 `setWorkspaceState`，即删除回执到达后立即剪除已删行。它调用的是 controller 的 `setState`，而 `setState` 就是 `capture()(update)`：取一个新序号，记录当前 owner，按补丁提交，并保留下来，叠加到任何更早发出的快照上。剪除函数本身只在 `current.workspace === project` 时生效，对其他 Workspace 返回原状态。组合矩阵中「删除与在途 State」两个用例证明了这一点：快照在删除之前发出，无论在删除自身的回读之前还是之后完成，已删行都不复活。

**§5.3 生产组合回归矩阵**（`workspaceCommit.a01.composition.test.tsx`，13 项）。controller、线程读取、运行时通知、Agent 操作与会话维护按 App/useConversation 的方式组合，`busy` 与 `error` 用真实状态，只有 Wails bridge 是替身：

- Stop，线程补丁先完成 / State 先完成；两种情况下 Stop 之后 Continue、Retry、Review 都能再次发出。
- 生命周期通知与 Stop 同时到达：三个 State 读取都晚于线程补丁完成。
- 同一线程两次读取反序完成，较旧的行不覆盖较新的行。
- 多个 State 读取反序完成，较旧的快照不会让已结束的 run 回来。
- State 成功、线程读取失败：快照生效，显示错误。
- State 失败、线程读取成功：行被补丁更新，不凭空编造 run 状态，下一次 State 读取收敛。
- 删除与在途 State（两种完成顺序）。
- A→B，同一个 Session ID：A 迟到的 State 失败、线程补丁和已入队的旧通知都碰不到 B，B 不显示 A 的错误。
- 由另一个 Workspace 应答的普通 State 读取不更换 owner，只有 Open 能更换。
- A→B→A：A 第一代发出的读取写不进 A 第三代。
- 审批后启动：线程读取先完成，State 读取仍然显示新的 run。

同一个测试文件放到 `975a1a51` 源码上运行，3 项失败（Stop 线程补丁先完成、生命周期通知竞争、审批），其余 10 项通过；在候选上 13/13（`logs/09-a01-matrix-red-green.log`）。

`useWorkspaceProjection.r5.test.ts` 原先断言删除前发出的迟到快照「被拒绝」（`toBe(false)`），这正是本修复替换掉的机制。断言改为「被安装」，并新增断言：live 投影与分页投影都不含已删行，原有的消费者不变量保留。

## 验证摘要

详见 `VALIDATION_RESULTS.md`。以下都在候选内容上运行（`logs/06`–`11`）：`go vet` 通过；根包全量 race 65/65（含 Binding、allowlist、manifest 共 11 项）；backend 定向 race 40/40；`tsc` 通过；受影响前端套件 105 个文件 747/747；调用清单生成器零差异，193 个 Binding。原样探针：Opus 两份 7/7，历史六份 18/18，Round 4 三份 10/12。两个失败与基线同一处，另有上文所述的第 37 行协议变化，均不计 PASS。CR-19 残留窗口探针按预期失败。

## 未做

未修改 Core，未运行 TB2、付费模型、WKWebView/原生包，也未运行全量 Vitest/Playwright。未合并 main，未打 tag 或发布，未开启 Round 6，HP-P2 授权不变。三条 `NEON-R5-OBS` 保持非阻塞观察项，不在本轮范围内。
