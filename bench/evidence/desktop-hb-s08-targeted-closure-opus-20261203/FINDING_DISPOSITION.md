# Finding 处置 · Round 5 定向整改（Opus）

Finding Owner：Opus（同时是这两项 Finding 的发现者）。下表状态全部是实施者自验，独立 PASS 须由其他审核者给出。候选 `5fdc0525`（tree `6a418455`），基线 `975a1a51`。

| Finding | 级别 | 状态 | 修复提交 | 红（基线 975a1a51） | 绿（候选 5fdc0525） | 回签条件 |
|---|---|---|---|---|---|---|
| `OPUS-R5-D01` 删除时检查后才出现的被忽略文件被删除 | P1 | `DESKTOP_FIXED_RESIDUAL_CORE_CR19`：Desktop 可控部分已修复；重读到 Core 执行变更之间的窗口仍会丢数据，归 CR-19 | `92658142`、`e4c7041a` | 原 Opus 探针 1 项失败（`.env` 被删，派发 1 次） | 原探针 4/4；`r5_delete_reread_test.go` 4 项、`r5_delete_reread_matrix_test.go` 6 项；R4/R5 绑定测试加入重读；对话框 `stale` 后重新确认 | 独立审核者确认：重读观察到漂移时确认作废且 0 次派发；未变时合法 Delete 恰好派发一次；一次重读只能用于一次 Delete；开始早于确认签发的读取不计入；新 owner 下的读取不能验证旧确认；Delete 不直连 Engine。残留窗口不在 Desktop 回签范围内 |
| `OPUS-R5-A01` Stop 后完整快照被单行补丁作废，线程显示仍在运行 | P2 | `FIXED_PENDING_INDEPENDENT_REVIEW` | `87379aea`；回归 `a6beefbc` | 原 Opus 探针 2 项失败（`activeRuns` 停在 `[r1]`）、1 项对照通过；生产组合矩阵在基线源码上 3 项失败 | 原探针 3/3；`useWorkspaceController.a01.test.ts` 3 项；`useWorkspaceProjection.r5.test.ts`；`workspaceCommit.a01.composition.test.tsx` 13/13 | 独立审核者确认：迟到快照被安装，其后提交的补丁重新叠加；已删行不复活；行冲突按 Core `updatedAt`；64 个补丁上限与快照下限；owner 切换和旧 owner 读取仍被拒绝；`useSessionMaintenanceActions.ts:83` 经 `capture()` 提交 |

## 原样探针中的失败（不计 PASS）

| 探针 | 失败项 | 基线是否同样失败 | 原因 |
|---|---|---|---|
| `hub-round4.review.test.ts` | 字符串 `NOT_SUPPORTED` 的旧接口断言 | 是 | Round 5 改为结构化拒绝（Opus Round 5 审核已核实安全不变量保留） |
| `delete-round4.review.go.txt` 第 30 行 | 裸 `ErrDeleteTargetStale` 的旧接口断言 | 是 | Round 5 改为 typed `stale` 拒绝（同上） |
| `delete-round4.review.go.txt` 第 37 行 | 单次检查后直接删除应到达授权边界 | 否，本轮新增 | D01 协议变化：凭证须经重读验证，且每次 Delete 消耗一次重读。同一场景加重读后恰好一次到达边界（`TestR5DeleteRefusesChangedCheckoutBeforeDispatch`） |

## Finding 编号对照（§6）

正式编号以 Sol Round 4 独立审核 `8ca6d8c0` 的 `FINDING_REVALIDATION.md` 为准，历史 ID、发现者和严重度都不改。Gemini Neon 的 Round 5 复验 `83ffa057` 对 Round 4 项目重新编了号，与正式台账不一致，并出现了正式台账中不存在的 `R4-SOL-06`。Neon 把各项都标为 P1，严重度仍以正式台账为准，本表不重新定级。

| Neon `83ffa057` 编号 | Neon 描述 | 正式编号（`8ca6d8c0`） | 正式级别 |
|---|---|---|---|
| `R4-SOL-01` | Hub Stream 重放续期循环 | `R3-SOL-01`（Round 4 局部：消费者已丢弃的重复批次仍计作进展） | P1 |
| `R4-SOL-02` | 历史拒绝按文本分类 | `R4-SOL-03` | P2 |
| `R4-SOL-03` | Steer / 持久事件去重 FIFO 逐出 | `R3-SOL-05` | P2 |
| `R4-SOL-04` | 更新的 Live 游标跳过失败的历史页 | `R4-SOL-02` | P2 |
| `R4-SOL-05` | Workspace 投影竞争、`runtime:event` 无代次、AllSessions 复活 | `R4-SOL-01`（旧 State 回读让 UI 回到 A）与 `R4-SOL-04`（墓碑复活）；分属 `R3-SOL-02`、`R3-SOL-06` | P1 / P2 |
| `R4-SOL-06` | Delete/Remove 目标身份漂移与 local Discard 缺口 | `R4-SOL-05`（属 `R3-SOL-07`）；local Discard 缺口是 Sol Round 5 工作包 D 新增的子项（`wpd-local-discard-gap`），没有单独的 Round 4 编号 | P2（高风险） |
| `R4-SOL-O1` | Review 草稿被旧回执清空 | `R4-SOL-O1`（相同） | 观察 |
| `R4-SOL-O2` | 调用清单 4 处不同步 | `R4-SOL-O2`（相同） | 治理漂移 |
| `R3-SOL-03` | `DT04-CR-18` | `R3-SOL-03` / `DT04-CR-18`（相同） | P1，Core 阻塞 |

本轮的两项是 Opus Round 5 审核 `02f1d28d` 新增的 Finding，不重用旧编号：`OPUS-R5-D01` 属于破坏性目标身份一族（`R3-SOL-07` / `R4-SOL-05`，Core 侧 `DT04-CR-19`）；`OPUS-R5-A01` 属于 Workspace 归属与提交一族（`R3-SOL-02` / `R4-SOL-01`）。`NEON-R5-OBS-01/02/03` 是 Neon 的观察项，不对应任何 Finding。

## Core 阻塞（保持）

- `DT04-CR-19`（Gate A）：破坏性目标身份的原子前提。本轮补充证据见 `CORE_CR19_SUPPLEMENTAL_EVIDENCE.md`，建议追加验收条件：KeepBranch 与默认清理也要在 Core 自身租约内比较确认时的 HEAD 与状态摘要（含被忽略条目），不能只比较 Discard。
- `DT04-CR-18`（Gate B）：Scheduler 候选启动副作用，本轮未涉及。

## 观察项

`NEON-R5-OBS-01/02/03` 维持非阻塞观察项，不在本轮实施范围内。
