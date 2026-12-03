# Desktop HB-S08 — Sol Round 2 独立工程复验

**裁决：`HB_S08_SOL_ROUND2_REMEDIATION_REVISE_REQUIRED`。当前候选不宜重新申请 Desktop HB-S08。** 本轮为只读独立复验；未参与第二轮生产代码实施。

- Desktop：`561458e0c0a7bf01c207a3d653520a13a8d45e2c`，tree `0121fc297a26237066bbc60eae3ee11e1d45d867`，父提交 `7c192a096adf798126c3749e3a99e07cddcbb353`；`d532569..561458e` 为 12 提交、54 文件、+2916/−154。实施分支和远端均在该候选；审核工作树从精确候选分出。
- Core：`9ccc20075de0f07d472e2d250348a4cb66df616c`，tree `e593758203bd14fa50c567178dd4fd956f8f8f9b`；`HB_S08_CORE_CONSUMER_INDEPENDENT_PASS` 不变。

## 决定性证据

1. **P1：新 Workspace 的 Hub/PTY 被旧资源清理关闭。** 真实 App + Embedded Core + PTY 测试：Runtime 已发布 B、B 的 Hub 和终端已成功启动；放行 `App.OpenWorkspace` 的收尾后，`stream kept=false`，PTY 返回 `unknown terminal`。属于资源所有权错误，不是 Go 数据竞争；原 Debug/Start 锁序测试通过并不能关闭它。[原始输出](logs/06-app-counterexamples.log)
2. **P1：持续订阅失败没有自动尝试上限。** 初次失败能够恢复，但持续拒绝只会把延时压在上界，仍继续由轮询发起订阅。用户要求的是等待上限和尝试上限两者。另有三个 P2 消费者反例：旧 durable applied 被二次消费、切换 Workspace 后旧删除选择仍能提交、已删除行由旧 live state 再次显示。[原始输出](logs/07-state-counterexamples.log)

SR-05 审批提交/Start 结果与界面回读分离；SR-06 原始 App 反例及真实 Git attach 失败均证明持久会话身份保留；SR-08 拒绝不忠实 Hub Retry，线程内行为明确是当前设置的新回合。九项、原始 21 项及冻结场景分别在下列账本裁决。无 P0 实证；未观察到错误磁盘删除、重复运行或付费模型调用。

## 证据入口

- [SR-01–09 与新反例](SR_FINDING_REVALIDATION.md) · [原始 21 项](ORIGINAL_FINDING_REVALIDATION.md)
- [并发与所有权](RACE_AND_LIFECYCLE_REVALIDATION.md) · [冻结消费者场景](HB_S08_SCENARIO_REVALIDATION.md)
- [命令、退出码、证据分层](VALIDATION_RESULTS.md) · [接受建议](FINAL_ACCEPTANCE_RECOMMENDATION.md) · [校验清单](SHA256SUMS)

独立复验：Go 定向 `-race` 两批合计 71 PASS / 1 设计 SKIP，Vitest 127 PASS，Playwright 21 PASS；额外探针 5 个失败断言和 1 个通过断言。Neon 实施证据 537/537 匹配，其全套结果与 WKWebView 打包证据不算 Sol 独立重跑。未修改 Desktop 生产源码、Core、历史报告、版本或 Tag；未签署最终 Desktop HB-S08，未变更 HP-P2 授权。
