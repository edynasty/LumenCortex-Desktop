# Desktop HB-S08 Round 5 独立工程审核（Opus）

**结论：`ROUND5_OPUS_DESKTOP_REVISE_REQUIRED`。** Desktop 能独立完成的范围里还有两项可复现缺陷：OPUS-R5-D01 是破坏性删除漏检已知漂移，造成数据丢失；OPUS-R5-A01 是 Round 5 引入的 State 提交顺序回归。Core 阻塞 CR-19（Gate A）、CR-18（Gate B）保持不变。本报告不签署 HB-S08 PASS，不修改生产代码，不开启 Round 6，不改变 HP-P2 授权。

| 冻结对象 | Commit | Tree |
|---|---|---|
| Desktop 生产候选 | 975a1a511c2420198286374a3168296fa3e19a2b | 094a7f7ea516328849d321050b7c7be18fbb9c55 |
| Desktop 实施者证据提交（只含 bench/evidence） | 5b1b7dc145cf670db29699d9d1cd456de39720c8 | — |
| Core | 9ccc20075de0f07d472e2d250348a4cb66df616c | e593758203bd14fa50c567178dd4fd956f8f8f9b |
| Round 4 独立审核 | 8ca6d8c0782dfcea407845fa5d894aef529620e9 | — |
| 对照基线（Round 4 候选） | 21904818ac0744692dc7589853943030f40f1e48 | e7e058cd2568045eac726d9f9d961bf4df64efe8 |

审核范围 `21904818..975a1a51`。审核分支 `review/desktop-2.0-hb-s08-opus-round5` 以 `975a1a51` 为父提交，只新增本目录。执行者为 Claude Opus 5.5 XHigh（本会话模型 `local-anthropic/combo/claude-opus-5-5`），未派生子 agent，未使用付费评测模型，未运行 TB2。

## 方法

- 候选检出到独立工作树。Go 用临时 modfile 把 `github.com/edynasty/LumenCortex` 替换到干净的 Core `9ccc2007` 工作树，不改动候选的 `go.mod`/`go.sum`。前端用锁文件离线执行 `npm ci`。
- Go 探针通过 `go test -overlay` 注入，前端探针放在被 gitignore 的 `frontend/test-results/`，都不进入候选 tree。原始探针按 Git blob 原样取出，SHA256 与来源一致（logs/01-03）。
- 破坏性实验只用临时 Git 仓库加真实 Embedded Core，不碰用户工作区。前端组合探针使用生产 Hook 本身，只把 Wails bridge 换成确定性夹具。
- 没有重跑全量 Go/Vitest/Playwright 和原生包。实施者的 67/476/3/9/193/51 仍是实施者结果，不计入本报告。

## 四项不变量

### A. Workspace Ownership：部分成立，存在 A01

成立：
- Go Runtime 每次 Open/Close 都递增 `generation`；`runtime:event` 附带 `WorkspaceGeneration`（`app.go` 的 `emitRuntimeEvent`）。`useRuntimeEvents` 丢弃代次不等于当前 owner 的事件，已进入 Wails 队列的旧事件不会触发提交。
- 启动、Pick、Open 走 `install(open=true)`，按 generation 单调安装，同代次再按序号。普通读取走 `open=false`，必须同时满足 `sameOwner(owner, before)` 与 `sameOwner(next, before)`，因此 State 回读不能更换 owner。Round 4 的 B(gen 2)→A(gen 1) 回滚已关闭。A→B→A 由 generation 1/2/3 区分。
- 搜索全部 WorkspaceState 写入方（`setState`、`beginWorkspaceUpdate`、`readWorkspace`）：都经过同一个 `capture()`，没有发现绕过 owner 检查的生产路径。
- 线程数据（消息、Workflow、子线程、checkpoint）按 `(workspace, generation, sessionId, selectionEpoch)` 分别提交，同一 Session ID 跨 Workspace 不会串数据。

不成立（**OPUS-R5-A01，Round 5 回归**）：统一提交入口用一个序号 `accepted` 同时管完整快照和单行补丁。`refreshCurrent` 只改一行 session，它在请求开始时捕获序号；补丁先完成时会把 `accepted` 推高，导致更早发出、内容更完整的 State（含 `activeRuns`）全部被拒。Stop 之后，Core 已经给出 `activeRuns: []` 的权威快照，窗口却停在一个 Core 从未发布过的混合状态：session 行为 `interrupted`，`activeRuns` 仍含 `r1`。之后 Continue、Retry、Review 指令都因 `running` 被拦截（`useAgentActions.ts:201/349/374`）。同一探针在 `21904818` 上 3/3 通过，在 `975a1a51` 上两项失败（logs/05、06）。详见 FINDING_LEDGER。

### B. Asynchronous State Commit：除 A01 外成立

- 删除回执立即剪除 live 投影并建立墓碑，墓碑使此前的快照与分页读取失效。`useAllSessions` 每个 Workspace 最多 2000 条墓碑，最多 16 组（总量上限 32,000 个 ID），超过 16 组时淘汰非活动 owner。容量溢出时 live 投影视为不可信，直到出现更新的修订号。重载失败不会恢复不可信投影。`SESSIONS_MAX = 5000` 不变。
- Review 草稿按 owner、session、提交时的修订号认领回执，旧发送回执不会清空新输入。
- 证据：Round 4 原样投影探针 5/5 通过（logs/03，属于 10/11 中的通过部分），加上源码阅读。没有对墓碑容量做新的模糊测试。
- A01 同时违反 B 的"部分结果不得取代权威快照"：这里是部分补丁压制了权威快照。

### C. Event Progress and Recovery：成立（跨 Core 实例回放无证据，不下结论）

- Round 4 原样 Hub 探针 4/5 通过，涵盖：已丢弃的重放不恢复重连预算、Opened/Resync/Close/Gap 共用有限预算、c6 失败后即使 Live 到达 c20 仍从 c6 续读、稳定错误码优先于展示文本、同 owner reset 后 Steer 重放保护仍在。唯一失败项是旧接口断言，见下文。
- 源码阅读：`hubMounts` 保证旧挂载卸载时不会停掉后继流。`MAX_REMEMBERED_DELIVERIES = 4096` 饱和后不再记进展。Steer 辅助表受 `MAX_STEERS = 20` 限制，`ControlHub` 应答后删除；去重表各 4096；饱和时标记为 `unknown`。Round 4 提到的"辅助记录未整体封顶"已关闭。
- opaque event cursor 只做赋值和相等比较。`useAgentHub.ts:585/591` 的大小比较作用于 WorkerMessage 的数值 `seq`，不是事件 cursor。
- 未知 required 事件在 Go 边界同时保留哨兵错误与 `NOT_SUPPORTED`/`never`（logs/04）。经真实 `bridge.eventsHistory` 时只读一次即判终止，并报告事件丢失；transient 拒绝保持 `c1` 并重试（logs/05）。
- 没有取得跨 Core 实例回放的证据，对此不下结论。

### D. Destructive Target Identity：Remove 成立；Delete 存在 D01；CR-19 归因只部分准确

Desktop 已知漂移检查成立的部分（logs/02、04）：
- operation 错配、workspace/generation 错配、未知或失效 token、local→worktree 切换：都在派发前得到 typed `stale`，派发次数 0，fixture 完好。
- Host grant 撤销：`PERMISSION_DENIED` 保持为错误，不转成 refusal；当前目标恰好到达授权边界一次，fixture 完好。
- Remove 在检查后发生 status digest 漂移：Embedded seam 重新检查后返回 `stale`，派发 0，`.env` 完好。
- discard digest：Desktop 校验确认内容与检查记录一致，Core 自己再比较 head/digest。

不成立（**OPUS-R5-D01**）：Delete 只核对 Host 投影中的 kind/branch，不核对 Desktop 自己能观察到的 HEAD/status/path 漂移。用户在检查结果里没有任何被忽略文件的状态下选择"保留分支删除"，此后 checkout 中出现被忽略的 `.env`。Desktop 的检查 seam 能看到 digest 已变（`statusDigest changed=true ignored=[.env]`），但 Delete 仍然派发；Core 接受"保留分支加被忽略文件"的移除，目录连同 `.env` 一起删除。同一场景下 Remove 被拒。对照：默认清理和迟到的未跟踪文件都由 Core 自己拒绝（`PRECONDITION_FAILED`），所以损失只发生在"保留分支加迟到的被忽略条目"这一组合。

CR-19 归因：
- 原子性归 Core 是准确的。探针直接显示：Core `9ccc2007` 对非 discard 的移除不比较目标身份，`DeleteSessionRequest` 不携带检查身份。`Runtime.mu.RLock` 不是 Core 清理锁；零派发只证明已知过期目标被拒，不能证明检查到 mutation 之间没有 TOCTOU。这些与实施者表述一致。
- 把 Delete 的**已知漂移**也整体算到 Core 不准确。Desktop 已经为 Remove 注册了检查 seam，前端 `inspectSessionWorktree` 也是已登记的 binding，所以 Delete 可以在派发前做同等的已知漂移检查，把暴露窗口从"对话框打开的整个时长"缩到一次往返。这部分单独登记为 Desktop 问题；剩余的检查与 mutation 之间的 TOCTOU 仍是 CR-19。

## 原始探针复验

| 探针 | 结果 | 处置 |
|---|---|---|
| 六份历史探针（Go 3 + Vitest 15） | **18/18 PASS**，exit 0（logs/02、03） | 独立复现 |
| Round 4 原样 Hub、投影（Vitest 11） | 10/11，exit 1 | 保留失败：`NOT_SUPPORTED` 字符串断言 |
| Round 4 原样 Delete（Go 1） | 0/1，exit 1 | 保留失败：Go 裸 `ErrDeleteTargetStale` 断言 |

两项旧接口失败**不计为 PASS**。对新接口的独立判断：
1. **结构化 NOT_SUPPORTED。** 生产路径中，Host 拒绝不再以裸字符串到达页面。Go 侧把拒绝包装成带 code 和 retry 的 `hostapi.Error`（`refuse`、`hostEventsHistoryRefusal`），bridge 抛出 `HostEventsHistoryError`，Hook 只按 `retry === "never"` 判断终止。裸字符串的 rejection 现在属于传输失败，在保留 cursor 的前提下有限重试（最多 5 次）。改编探针经真实 bridge：只读一次，事件标记为丢失；正文里写着 "NOT_SUPPORTED" 的文本在 Wails 边界归为 `INTERNAL`/`after_reconcile`，不会被当成终止。**接口变更合理，fail-closed 不变量保留。**
2. **typed stale。** 同一个哨兵错误经 `staleTargetRefusal` 转成 `Refusal{Code: stale}` 加 nil error，Message 保留哨兵文本。改编探针（只改第一条断言，其余步骤逐字不变）：stale、派发 0、fixture 完好、新检查恰好到达授权边界一次，全部 PASS。**接口变更合理，安全不变量保留。**

## Core 阻塞（保持）

- **DT04-CR-19（Gate A）**：破坏性目标身份的原子前提。D01 修复后仍需要它。
- **DT04-CR-18（Gate B）**：Scheduler 候选启动的副作用。本轮未审 Core，结论沿用既有记录。

## 限制

- A01 探针使用确定性 bridge 夹具。Wails v2.16.0 darwin 前端对每个调用单独起 goroutine 处理（`internal/frontend/desktop/darwin/frontend.go:427`），调用之间的完成顺序没有保证，因此该交错在生产中可以出现。本轮没有在真实 WKWebView 中复现自然时序。
- D01 在 Go 边界用真实 Embedded Core 和临时 Git 复现，没有经过对话框 UI 驱动。
- 未重跑全量回归、原生包或人工 AppKit。没有跨 Core 实例回放的证据。

## 后续

由规划线与 Owner 裁决 D01、A01 的整改排期。本审核到此停止。
