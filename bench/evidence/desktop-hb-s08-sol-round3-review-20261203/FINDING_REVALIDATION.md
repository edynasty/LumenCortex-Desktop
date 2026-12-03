# Finding 账本 · Sol Round 3

只读审查：以下开放项尚无修复提交或修复后独立 PASS。R3-SOL-02、R3-SOL-06 的过早淘汰子反例、R3-SOL-07 和 O1 由 MutationProjection 首报，Sol 负责独立复验及本报告；其余表内项由 Sol 首报。当前权限不允许修改生产代码或自行指派下一轮。冻结源码基线统一 `bff7f825 × 9ccc2007`。

| ID / 级别 | 分类 | affected / 触发与证据 | 最小回签要求 |
|---|---|---|---|
| R3-SOL-01 · P1 | NEW_FINDING，R2-SOL-02 相关 | `fbbd3485` useHubStream:193–225，Opened→Resync 无业务进展，V09 | 无有效进展时预算不能由 Opened 重置；有限重试、显式恢复、随后健康可正常复位 |
| R3-SOL-02 · P1 | NEW_FINDING，WP-D2 | `693ff06e` useSessionRuntimeState:110–144，B 只成功 summary 出现 A transcript，V07 | 独立分片按 Workspace/selection 归属提交，无串显，成功回读保留 |
| R3-SOL-03 · P1 gate | BLOCKED_BY_CORE，DT04-CR-18 | `896255d6` Runtime:339–428 + Core Scheduler.Start，G08 失败打开实际持久 claim/job | Owner 提交前无 durable schedule claim、Job/Run，失败后旧项目仍可用；显式解决同根与跨根窗口 |
| R3-SOL-04 · P2 | NEW_FINDING，WP-B3/B4 | `fbbd3485` useAgentHub:295–350，普通异常清游标，V07 | typed terminal/reset 与暂时性错误分离，重试同一最后成功游标，不跳第六页 |
| R3-SOL-05 · P2 | PARTIALLY_FIXED，R2-SOL-03 | `fbbd3485` useAgentHub:44–61,184–216，旧 ID 在去重容量后再次污染新 Steer，V07 | 对同一个可重放 durable 事件不重复产生状态效应；容量/不同绑定边界有明确语义 |
| R3-SOL-06 · P2 | PARTIALLY_FIXED，R2-SOL-05 | `20e43157` useAllSessions:63–100,145–191，旧 live 缺失标志单向化/容量强制淘汰，V07 两断言 | 旧页/旧 live 任何可达交错不复活删除行，压力下失效旧投影而不是解除保护 |
| R3-SOL-07 · P2 | PARTIALLY_FIXED，R2-SOL-04/WP-C1 | `20e43157` WorkspaceOverlays:44–51、WorktreeCleanupDialog:153–191、Runtime DeleteSession:269–284；源码反例，G06 另证真实授权拒绝 | 生产调用带入并校验检查所绑定的 workspace/generation/checkout；B 零错误变更，不以末端偶然 NotFound 保安全 |

非阻塞观察：R3-SOL-O1 Changes 草稿/回执隔离；O2 Runtime 转发器的已排队旧事件未验证；O3 长时间 attach 与竞争写锁的时延未测；O4 跨项目删除回执的暂停计划清理未验证全链路；O5 B5 RED 未到达待测行为（invalid provenance），E1 缺少确定重叠的 RED，A3 原 pre-cancel 探针基线已绿且 Core-only 测试只写日志，A5 的单个 guard 未单独隔离。实施者部分测试名与报告不一致，实际名称以 G02/G06 为准。

## Round 2 五项与 SR 台账

| 原 ID | 原探针 | 扩展后状态 |
|---|---|---|
| R2-SOL-01 / SR-01 | G02 真实 B Hub/PTY 保持 | FIX_CONFIRMED（资源清理）；scheduler 是 R3-SOL-03 单列 |
| R2-SOL-02 / SR-02 | V03 拒绝达到上限 | PARTIALLY_FIXED（Opened→Resync；临时 History 错误） |
| R2-SOL-03 / SR-02/03 | V03 同一事件短窗口重放幂等 | PARTIALLY_FIXED（容量反例） |
| R2-SOL-04 / SR-04 | V03 UI 已切 B 后不发旧确认 | PARTIALLY_FIXED（实际绑定缺 owner/checkout） |
| R2-SOL-05 / SR-07 | V03 一个旧 live row 立即隐藏 | PARTIALLY_FIXED（安全淘汰失败） |
| SR-05 | G02/V03/P05 真审批与 Start 生命周期 | PARTIALLY_FIXED（权威部分回读串显，R3-SOL-02） |
| SR-06 | G02 Worktree 写前/写后及真实 Git | FIX_CONFIRMED |
| SR-08 | G02/V03 明确拒绝；HBS08-NEON-R-F01 文案/文档既有关闭 | DEFERRED_WITH_SAFE_BOUNDARY（忠实 Retry DT04-CR-17） |
| SR-09 | G02/V03 child 入口拒绝真写，合法 parent 入口 | FIX_CONFIRMED（授权，UI 回执观察另记） |

## 原始 21 项逐项保留

| ID | 分类 | Round 3 边界 |
|---|---|---|
| HB-D01 | FIX_CONFIRMED | 原同根/alias、Run 与 owner，G02；调度分列 |
| HB-D02 | PARTIALLY_FIXED | G06/V03 原 gap 正向；R3-SOL-01/04/05 |
| HB-D03 | PARTIALLY_FIXED | V03 诚实 unknown，V07 去重容量；精确配对单独 BLOCKED_BY_CORE，DT04-CR-16 |
| HB-D04 | PARTIALLY_FIXED | 已观察 workspace 变化后拦截；R3-SOL-07 |
| HB-D05 | FIX_CONFIRMED | G02/G06/V03 CAS、显式 rebase、无降权直连 |
| HB-D06 | FIX_CONFIRMED | G02/V03 StopOutcome 不提前标终态 |
| HB-D07 | PARTIALLY_FIXED | 原独立审批/Start 区分成立；R3-SOL-02 回读串显 |
| HB-D08 | FIX_CONFIRMED | G02/V03 child authority 保留 |
| HB-D09 | FIX_CONFIRMED | G02 writer/provider 锁序与 typed refusal |
| HB-D10 | PARTIALLY_FIXED | G02 旧 A 保持可用；G08 失败 B 有持久副作用 |
| HB-D11 | FIX_CONFIRMED | G02 write/preflight/readback 真实 ID |
| HB-D12 | FIX_CONFIRMED | G02 canonical root 与 retarget 隔离 |
| HB-D13 | PARTIALLY_FIXED | V03 短页与分页并发原例；V07 墓碑 |
| HB-D14 | DEFERRED_WITH_SAFE_BOUNDARY | DT04-CR-17，显式新轮非保真重试 |
| HB-D15 | FIX_CONFIRMED | V03 4999/5000/5001 合并 cap |
| HBS08-NEON-F01 | FIX_CONFIRMED | G02 真 Receipt 同 command ID 及 typed reason |
| HBS08-NEON-F02 | FIX_CONFIRMED | G02 alias/owner 切换；候选 scheduler 单列 |
| HBS08-NEON-F03 | FIX_CONFIRMED | G02/V03 worker Stop 结构化 |
| HBS08-NEON-F04 | FIX_CONFIRMED | 本轮核实历史与本轮证据来源，真实 Core 及浏览器分层 |
| HBS08-NEON-F05 | FIX_CONFIRMED | G04 193 bindings/三清单与 AST allowlist |
| HBS08-NEON-F06 | PARTIALLY_FIXED | G02/G06 schema 与边界，R3-SOL-01/04；进程能力缓存仍 HP-P4 |
