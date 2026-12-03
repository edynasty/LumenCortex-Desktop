# HB-S08 定向独立复验 · Sol

**`HB_S08_DESKTOP_ROUND5_REVISE_REQUIRED`（Sol）。** `OPUS-R5-D01` 的 Desktop 可控部分已独立确认；`OPUS-R5-A01` 原反例已修复，但权威行合并仍有可复现的退化，不能签署 `PASS_WITH_CORE_BLOCKERS`。

| 对象 | Commit | Tree |
|---|---|---|
| Desktop 冻结候选 | `5fdc0525262153ba3ccf74745d5287a61cfe3b41` | `6a4184556bcfd6e448f7c25203a62e76b0c64359` |
| 定向整改基线 | `975a1a511c2420198286374a3168296fa3e19a2b` | `094a7f7ea516328849d321050b7c7be18fbb9c55` |
| Opus 证据（候选之后，不含生产差异） | `986645c53e3c25a2859a03aa50a68f1870cfae38` | `f77f2c3e5a9181ab5b18830baf880f1a66f56b18` |
| Core 冻结合同 | `9ccc20075de0f07d472e2d250348a4cb66df616c` | `e593758203bd14fa50c567178dd4fd956f8f8f9b` |

只审核 `975a1a51..5fdc0525` 排除 `bench/` 的 **16 个文件**；`3170af81` 已被取代，`bf761709` 是范围内的纯证据提交。Core 既有 `HB_S08_CORE_CONSUMER_INDEPENDENT_PASS` 不变；本报告不是 Neon 的裁决。

## A01：Stop 原反例转绿，快照合并仍会把旧行当成新行

`useWorkspaceController.ts:101–142` 分开完整快照与局部补丁：普通 State 校验捕获的 owner 和应答 owner，拒绝落在 `snapshotSeq` / `snapshotFloor` 之前的读取；符合条件时安装快照，并按提交顺序叠加其发出后提交的补丁。64 个补丁时还可重放；第 65 个使无法安全合并的在途快照失效。切换 owner 清空旧补丁，A→B→A 按 generation 隔离。`useSessionMaintenanceActions.ts:83` 不是旁路：App 传入 controller `setState`，函数式剪除通过 `capture()` 提交，迟到 State 重放该剪除；维护动作自己的权威回读另行捕获。组合矩阵在 `975a1a51` 为 10/13，在候选为 13/13：补丁先返回的 Stop、生命周期通知与 Stop 竞争、审批后新 run 三条由红转绿；反序、部分失败、删除和 owner 控制仍绿。

但 `keepNewerRows`（`useWorkspaceController.ts:75–85`）用 `Date.parse` 比较 Core `updatedAt`。Core 保存 RFC3339Nano（`internal/session/agent.go:50–56`），Desktop `Session.UpdatedAt` 透传 Go `time.Time`（`internal/backend/session_rows.go:24–28,84–91`）；JS 比较精度只有毫秒。不同且有效的时间 `.1231Z` 和 `.1239Z` 被比较为相等，旧补丁覆盖已安装的较新行。独立生产 hook 探针观测到 `activeRuns=[r2]` 与 `session.status=interrupted` 同时存在，而权威快照的 r2 行是 `running`。不同毫秒对照通过。只模拟 Wails 响应与顺序；未声明真实机器上的发生率、临时 UI 不一致以外的影响、或持久状态损坏。

**最小回签条件：**在 Desktop 版本比较中保留 Core 提供的完整有效时间精度；对真实相等/无法判定的版本明确处理，不能把不同可比较版本折叠成平局。原样独立探针 2/2，且保留 13 项组合、64/65 容量、删除与代次隔离。发新冻结候选后由未参与修复者复验；本轮只读，不实施。

## D01：确认可观察的漂移及同一确认的单次消费

`WorktreeCleanupDialog.run` 先重读，守住 dialog instance 和 workspace generation，发送用户原确认而非重读凭证。`Runtime.InspectSessionWorktree` 在读前取观察标记，回读后复核 owner；`bindWorktreeInspection` 只用合格的同 owner/session 读确认目标，观测漂移即删记录；之前开始的读无权验证之后签发的记录，迟到也不能复活已删记录。`DeleteSessionBound` 先验证目标及 Host 行，再在 `inspectionMu` 下检查并清除重读资格；同一确认的并发请求只一次派发，另一次 typed `stale`。派发方仍通过 Host 鉴权：撤销 grant 返回 `PERMISSION_DENIED`，**是一次真实派发，不是零次派发**。stale 后对话框只更新检查，须用户再选，不自动重发。Delete 保持 `MIGRATED_HOST`，已登记 Engine 检查 seam 没有变成 Delete 回退。

**Gate A：`PARTIAL_BLOCKED_BY_CORE_DT04_CR19`。** Desktop 的最后一次重读不是 Core 清理锁。冻结请求对默认/KeepBranch 不传确认时的目标身份；只有 Discard 的 owner 分支检查 head/digest。Opus `logs/07` 在候选上的真实临时 Git/Core 证据保留：最后保护点之后的变化可丢用户数据。本线检查了源码/记录，未另行执行该残留窗口探针。Desktop 预检通过不能作为端到端删除安全证明。

**Gate B：`HB_S08_FINAL_GATE_BLOCKED_BY_CORE_DT04_CR18`。** 冻结 Core 候选的 Scheduler 提前启动仍是独立阻塞；本轮不改、不重跑既有 Core 验收。未签完整 HB-S08 PASS、不开启 Round 6 / DT-05、不改 HP-P2 授权、不合并或发布。

附：[Finding 台账](FINDING_REVALIDATION.md) · [验证、复现及证据分层](VALIDATION_RESULTS.md)。
