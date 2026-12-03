# Finding 台账 · Opus Round 5 独立审核

候选 Desktop `975a1a511c2420198286374a3168296fa3e19a2b`，Core `9ccc20075de0f07d472e2d250348a4cb66df616c`。

本轮任务明确禁止修改生产代码（"本轮不修改生产代码……完成后停止，不自动修改生产代码，不开启下一轮整改"）。按 `docs/rules/review-and-subagent-policy.md`，在显式只读审核边界内，发现者登记最小复现、影响、源码位置与回签条件，整改排期由规划线与 Owner 决定。

| ID | 级别 | 归属 | Gate | 状态 |
|---|---|---|---|---|
| OPUS-R5-D01 | P1 | Desktop | A | OPEN |
| OPUS-R5-A01 | P2（Round 5 回归） | Desktop | A | OPEN |
| DT04-CR-19 | 既有 | Core | A | 保持阻塞 |
| DT04-CR-18 | 既有 | Core | B | 保持阻塞 |

## OPUS-R5-D01 · Delete 不拦截可观察的 checkout 漂移；"保留分支删除"会删掉对话框从未展示的被忽略文件

**最小复现**：`probes/opus/opus-r5-delete-keepbranch-drift.review.go.txt`（真实 Embedded Core、临时 Git，日志 `logs/04-opus-go-probes.log`）。
1. 建 worktree 会话，提交一笔未合入的 commit，使对话框出现"保留分支"选项。检查结果：owner、存在、`unapplied=1`、`dirty=0`、`ignored=0`。
2. 检查之后，在 checkout 中写入 `.env`（夹具的 `.gitignore` 忽略该文件）。
3. 按对话框 `buildBoundWorktreeCleanup` 的形状发送 `DeleteSessionBound(KeepBranch, expectedHead, expectedStatusDigest, token)`。

**观察**：派发前 Desktop 自己的检查 seam 已经能看到 `statusDigest changed=true ignored=[.env]`。Delete 仍然 `dispatch=1`，Core 返回 `removed, DirectoryRemoved=true, BranchKept=true`，checkout 与 `.env` 都不存在。同一场景走 Remove 得到 `stale`、`dispatch=0`、`.env` 完好。对照：默认清理、迟到的未跟踪文件都被 Core 自己拒绝（`PRECONDITION_FAILED`）。

**生产路径**：`WorktreeCleanupDialog.run()`（`frontend/src/components/worktree/WorktreeCleanupDialog.tsx:154-206`）用对话框打开时的检查结果直接调用 `bridge.deleteSession`，派发前不重新检查（`:262` 的重新检查只在收到 refusal 后执行）。`App.DeleteSession` 调用 `Runtime.DeleteSessionBound`（`internal/backend/worktree.go:666-711`）。`validateWorktreeTargetLocked` 只把确认内容与不可变的检查记录对比，`deleteTargetRuntimeDrift` 只对比 Host 投影的 kind/branch，之后就发送 `hostapi.DeleteSessionRequest{KeepBranch}`，不带任何目标身份。

**影响**：不可逆地删除用户文件（如 `.env`、本地配置、缓存数据库）。用户的确认是针对一个"没有被忽略文件"的状态给出的。暴露窗口等于对话框打开的整个时长。会话需处于空闲（Core 有 run lock），但用户自己的进程、编辑器、包管理器都可能在这段时间写入被忽略文件。Round 5 声称"已知目标漂移预派发拒绝"，对 Delete 只在 kind/branch 范围内成立。

**归因**：
- Desktop 能独立解决的部分：已知漂移检查。Remove 已经通过已登记的 Embedded seam 重新检查；前端 `inspectSessionWorktree` 也是已登记 binding，Delete 可以在派发前做同等检查。
- Core 部分（CR-19）：检查与 mutation 之间的原子前提。Core `9ccc2007` 的 `planCleanup` 只在 Discard 时比较 head/digest，并接受"保留分支加被忽略文件"的移除。

**回签条件**：
1. 生产 Delete 路径（对话框 → `App.DeleteSession`）在派发前拒绝通过已登记检查 seam 能看到的 HEAD、status digest、checkout path 漂移，返回 typed `stale`，`session.delete` 派发 0 次，与 Remove 行为一致。
2. 修复放在 Go 的 `DeleteSessionBound` 时，`TestOpusR5DeleteKeepBranchIgnoredFileAfterInspection` 不经修改转绿。修复放在前端时，需要一个使用相同夹具的对话框级探针，证明 `stale`、`deleteSession` 调用 0 次、`.env` 完好；Go 探针的失败则登记为 Go API 的剩余项。
3. `DeleteSession` 当前登记为 MIGRATED_HOST。若在 Go 中加入 Engine 调用，会改变 binding 分类与 allowlist，需要显式决定；在前端通过现有 `inspectSessionWorktree` 重新检查不会改变 193 binding。
4. 报告不得宣称原子性。剩余 TOCTOU 继续登记为 CR-19。
5. 现有对照保持通过：Remove `stale`、默认清理与未跟踪文件由 Core 拒绝、grant 撤销保持为 `PERMISSION_DENIED` 错误。

## OPUS-R5-A01 · 单行补丁推高整体快照序号；Stop 后的权威 State 被丢弃，窗口停在"仍在运行"

**最小复现**：`probes/opus/opus-r5-workspace-commit.review.test.tsx`。组合生产 Hook：`useWorkspaceController`、`useRuntimeEvents`、`useSessionRuntimeState`、`useAgentActions`，只把 bridge 换成夹具（日志 `logs/05-opus-frontend-probes.log`）。
1. 启动时 State 为 `s1 running`，`activeRuns=[r1]`。
2. 用户点 Stop。`reconcileAuthoritative` 先发 `readWorkspace`（序号 a），再发 `refreshCurrent`（序号 b>a）。
3. 线程读取（getSession 等）先完成，`refreshCurrent` 把 session 行改为 `interrupted`，`accepted=b`。
4. 随后 State 返回 Core 的权威快照 `activeRuns=[]`，因 `a < accepted` 被拒。

**观察**：最终 `status=interrupted`，同时 `activeRuns=[r1]`，是 Core 从未发布过的混合状态。带两条已入队生命周期通知的变体同样失败（3 次 State 读取全部被拒）。对照组（State 先返回）通过。**同一探针在 `21904818` 上 3/3 通过**（`logs/06-baseline-21904818-workspace-commit.log`），因此这是 Round 5 引入的回归。

**源码位置**：
- `frontend/src/app/hooks/useWorkspaceController.ts:71-92`：`install`/`capture` 用一个 `accepted` 同时决定完整快照和函数式补丁是否提交。
- `frontend/src/app/hooks/useSessionRuntimeState.ts:274,297-302`：`refreshCurrent` 在请求开始时捕获序号，只提交一行 session 补丁。
- `frontend/src/app/hooks/useAgentActions.ts:146-157`：`reconcileAuthoritative` 并发发出这两个读取（调用点 162/215/298/322/337/364/391）。
- [INFERENCE，未独立复现] `useSessionMaintenanceActions.ts:83` 在删除完成后直接 `setWorkspaceState` 剪行，序号在调用时捕获，机制相同。之后的重新读取一旦失败，更早发出的 State 中的其他更新也会丢失。

**影响**：`running` 一直为真，Continue、Retry、Review 指令被静默拦截（`useAgentActions.ts:201/349/374`），`ThreadOutcome` 不显示 interrupted 结果。状态持续到下一个生命周期通知触发新的 State 读取为止；若生命周期通知已在 Stop 应答之前到达，且它们的读取也晚于补丁完成，就没有后续触发。Wails v2.16.0 对每个调用单独起 goroutine，调用之间的完成顺序没有保证。没有数据丢失，用户可以靠再次 Stop 或切换 Workspace 恢复。

**回签条件**：
1. 部分行补丁不得导致更早发出的完整快照中其他字段（`activeRuns` 等）被丢弃。可选做法：快照和行补丁分别排序；或在迟到的快照上重新叠加更新的行补丁；或让行补丁不推高快照序号。
2. `opus-r5-workspace-commit.review.test.tsx` 的两项失败不经修改转绿，对照项保持绿。
3. 现有同 Workspace 读取反序完成、A→B→A、旧事件代次相关测试保持绿。
4. 同时处理或说明 `useSessionMaintenanceActions.ts:83` 的同类写入。

## 保持的 Core 阻塞

- **DT04-CR-19（Gate A）**：破坏性目标身份的原子前提。D01 中 Core 接受"保留分支加未展示的被忽略文件"的移除，即其表现之一。原子部分不能由 Desktop 补齐。
- **DT04-CR-18（Gate B）**：Scheduler 候选启动的副作用，本轮未变。

## Round 4 原样探针中的两项旧接口失败

| 原断言 | 原样结果 | 新接口 | 改编探针 | 处置 |
|---|---|---|---|---|
| Hub：字符串 `NOT_SUPPORTED: …` 应视为终止 | FAIL（读 6 次、未丢失） | Host 拒绝以 `HostEventsHistoryError{code, retry}` 到达页面；裸字符串属于传输失败，有限重试 | 经真实 bridge：结构化 `never` 只读 1 次且标记丢失；transient 保持 `c1` 重试 | 不计绿；接口变更合理，fail-closed 保留 |
| Go：Delete 返回 `errors.Is(err, ErrDeleteTargetStale)` | FAIL（err=nil、派发 0） | 同一哨兵错误转为 `Refusal{Code: stale}`，Message 保留哨兵文本 | stale、派发 0、fixture 完好、授权边界恰好一次 | 不计绿；接口变更合理，安全不变量保留 |
