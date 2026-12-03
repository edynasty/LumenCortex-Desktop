# Desktop HB-S08 Round 3 · Sol 独立工程复验

**裁决：`HB_S08_SOL_ROUND3_REMEDIATION_REVISE_REQUIRED`。不建议当前候选重新申请 Desktop HB-S08 最终消费者验收。**

| 冻结对象 | 实测身份 |
|---|---|
| Desktop | `bff7f825d24a2045902eb4f4126c8f732afffbec`，Tree `76bd12f1a43d84ba709600d50d479438b1966afd`，父 `955019843f556be485dc7b8017cc5006310fb304`；与 `origin/feat/desktop-2.0-dt04-host-integration` 一致 |
| 增量 | `561458e0c0a7bf01c207a3d653520a13a8d45e2c..bff7f825`，7 commits / 41 files / +3263 −438 |
| Core | `9ccc20075de0f07d472e2d250348a4cb66df616c`，Tree `e593758203bd14fa50c567178dd4fd956f8f8f9b`；保留 `HB_S08_CORE_CONSUMER_INDEPENDENT_PASS` |
| 审核分支 | `review/desktop-2.0-hb-s08-sol-round3`，从冻结 Desktop 候选分出，仅附报告、测试探针与收据 |

Round 2 五个原始反例原样复跑全部转绿，不等于相应边界已关闭。独立新证据：

- **P1 · R3-SOL-01：** 每次订阅发出 Opened 后立即 Resync，自动订阅持续发生，未进入降级；持续拒绝的原例已修复。
- **P1 · R3-SOL-02：** B 的消息页失败时，部分权威回读正常显示 B 的工作流摘要，却把 A 的旧 transcript 显示在 B。这是线程数据隔离失败，不是后端跨会话写入。
- **P1（Core 契约阻塞）· R3-SOL-03：** 真实 Runtime + Embedded Host 返回 B 打开取消、A 仍为 owner，但未提交的 B 已将一次性计划记为 fired 并接纳 job。复现的是 Runtime 取消窗口，不是从原生 UI 点击取消，也不声称命令完成执行。
- **P2 · R3-SOL-04～07：** History 临时出错丢续页、多读路去重淘汰后旧事件再次改变新 Steer、两种墓碑淘汰令已删行重现、Delete/Remove 缺少从所检目标到实际绑定的 owner/checkout 约束。最后一项是源码级反例，未执行错误删除。

实施方 515/515 哈希并覆盖证据目录，不能否定独立行为反例。独立复跑 Go App/Core、Playwright Chromium 和 Vitest；全量与 WKWebView 原生探针为实施者证据，不冒充本轮复跑。[场景逐项裁决](HB_S08_SCENARIO_MATRIX.md) · [Finding 台账](FINDING_REVALIDATION.md) · [原始日志及命令](VALIDATION_RESULTS.md) · [回签条件](FINAL_ACCEPTANCE_RECOMMENDATION.md)

两位只读辅助 reviewer（运行元数据均为 `local-anthropic/combo/claude-opus-5-5:high`）分别阅读 ownership/worktree 与删除/审批 seams；未执行测试。Sol 负责裁决及新增运行证据。只读授权：未改 Desktop/Core 生产文件、历史报告、版本或 tag，未合并 main，无外部模型测试、TB2 或系统权限绕行。本结论不签 Desktop 最终 HB-S08，不修改 HP-P2 授权状态，不启动 DT-05 或新一轮整改。
