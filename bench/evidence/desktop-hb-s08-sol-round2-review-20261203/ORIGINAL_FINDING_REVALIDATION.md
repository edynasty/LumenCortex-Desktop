# 原始 21 项 Finding 处置映射

原始 Sol `ddd2fc1`、Neon `15004cb`；Round 1 Sol `f82c38c`、Neon `78b1f89`；Round 2 审核 `561458e`。历史结论不回写。`G02` / `V03` / `P05` / `G06` / `V07` 指本轮日志；`N` 指 Neon 冻结候选的实施者原始记录，见 [验证清单](VALIDATION_RESULTS.md)。

| 原 ID | Round 1 修复／边界 | Round 2 变化 → 当前证据 | 最终分类 |
|---|---|---|---|
| HB-D01 | 同根/alias 保留 engine、run、流、终端；Debug 竞争仍开 | `72e207d` 原子复核活跃 Run，G02 绿；G06 新 generation 的资源仍可被旧收尾清掉，SR-01 | PARTIALLY_FIXED |
| HB-D02 | gap 以已应用游标恢复；首次失败与静默尾部仍开 | `a3ee63c` 回退/换流/History、G02/V03 旧反例绿；V07 无尝试上限和重复应用，SR-02 | PARTIALLY_FIXED |
| HB-D03 | 无 commandId 时保守 unknown；精确配对不可能，早到分支仍开 | `1b3d635` 早到代次修复；历史/实时重放会污染新请求（V07，SR-03）。精确配对独立保留 DT04-CR-16 | PARTIALLY_FIXED |
| HB-D04 | session generation 抑制旧检查；跨目标隔离不全 | `baf73f4`/`7c192a0` 分离 mode、晚到与父级提交；V07 跨项目仍可发旧确认，SR-04 | PARTIALLY_FIXED |
| HB-D05 | 草稿以原 revision CAS；冲突后显式 rebase，再 Save | 未改该权限路径；V03 检查 r3 禁 bash/r4 禁 lsp_rename 安全合并，G02 真 Host stale CAS、拒绝和作用到下一 Run | FIX_CONFIRMED |
| HB-D06 | StopOutcome 带 requested/elsewhere/changed/unknown/truncated；不提前改状态 | V03 Timeline、任务卡/线程回归，G02 实际取消；未授权负例见 N05 | FIX_CONFIRMED |
| HB-D07 | 已有 unknown 提示，Inbox 缺主动状态对账，线程 refresh 可阻断 Start | `cf8b8ba`/`561458e` 区分 commit/Start/refresh，G02/V03/P05、N12 m2-a3，SR-05 | FIX_CONFIRMED |
| HB-D08 | PageBar/结果入口守卫，Timeline/Composer 仍缺口 | `473b9ed` 扩至 AgentDetail、Composer、action 与 ControlHub；G02/V03 与原始无副作用 child 拒绝，SR-09 | FIX_CONFIRMED |
| HB-D09 | 普通 Start 持有 Runtime 读锁、provider resolver 不嵌套锁 | 准入约束扩展；G02 原 writer/provider 反例、并发回归，非 G06 的 App 资源问题 | FIX_CONFIRMED |
| HB-D10 | 失败打开不提交候选，不拆旧项目资源 | G02 `TestHBS08R_FailedOpenKeepsTheOpenProject`；成功换项目后的清理独立见 SR-01 | FIX_CONFIRMED |
| HB-D11 | 预算过大写前拒绝；普通写后回读仍给身份；Worktree 半写未闭 | `52dffce` preflight 和带 WorktreeError 的真实身份；G02 原 App 例、G06 真 attach、V03 无 Auto Start，SR-06 | FIX_CONFIRMED |
| HB-D12 | Desktop 保存 Host canonical root，而非别名 | G02 真 alias retarget/本地 checkout/会话隔离。PTY/Hub 交错另见 R2-SOL-01 | FIX_CONFIRMED |
| HB-D13 | byte-short window 用 sessionsMore；删后旧页仍可回 | `f2bc67b` 旧页 tombstone，V03 绿；V07 显示旧 live row 仍能保留，SR-07 | PARTIALLY_FIXED |
| HB-D14 | Hub 拒绝破坏限制的 Retry；线程内文案过度承诺 | `d97754e`/`d67b8e1` 改为显式新 Continue，G02/V03；忠实原 HostIntentLimits 登记 DT04-CR-17（SR-08） | DEFERRED_WITH_SAFE_BOUNDARY |
| HB-D15 | fetched cap 有效；合并 live 后可到 5001 且不报 cap | `f2bc67b` 最终合并后再次封顶；V03 4999/5000/5001、真 token 逻辑、短页与原 5001 反例 | FIX_CONFIRMED |
| HBS08-NEON-F01 | Receipt 不丢首次确认拒绝的 typed Details | G02 真 Core 三类拒绝、lost reply 和同 command ID 对账；不从原始错误正文猜 Reason | FIX_CONFIRMED |
| HBS08-NEON-F02 | 规范根与 alias reopen 修复；App 生命周期尚有竞争 | `72e207d` Open/Open 与 shutdown 串行、G02 绿；G06 B 的 Hub/PTY 仍被收尾关闭，SR-01 | PARTIALLY_FIXED |
| HBS08-NEON-F03 | worker Stop 消费结构化结果 | V03 StopOutcome UI，G02 真取消和 N05 保持撤权零回落 | FIX_CONFIRMED |
| HBS08-NEON-F04 | 补 Receipt、TAB-01 独立证据和冻结 candidate 标记 | 537 项实施证据校验、G02/P05 独立回归；N12 WKWebView 只用于其实际范围，`-dirty` 单独解释 | FIX_CONFIRMED |
| HBS08-NEON-F05 | 193 bindings、补 GetHealth 与清单门禁 | G02 执行三清单一致性/AST/DTO；Round 2 baseline 唯一差异 `Session.worktreeError,omitempty`，GetHealth 保留 Embedded 读取 | FIX_CONFIRMED |
| HBS08-NEON-F06 | schema 探测与未知 required fail-closed、部分恢复与治理 | `a3ee63c` 改善恢复；G02/V03 正向，V07 证实有界尝试和幂等缺口；能力缓存仍明确在 HP-P4 | PARTIALLY_FIXED |

共 21 项：13 `FIX_CONFIRMED`，7 `PARTIALLY_FIXED`，1 `DEFERRED_WITH_SAFE_BOUNDARY`。HB-D03 行不以 `BLOCKED_BY_CORE` 掩盖 Desktop 重放缺陷；精确配对子能力才受 Core 契约限制。第二轮 P3 `HBS08-NEON-R-F01` 不计入原 21：文案、DT04-CR-17、§4.21、hook 注释已核对，见 SR-08。
