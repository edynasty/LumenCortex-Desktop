# Desktop HB-S08 独立消费者验收

**`HB_S08_DESKTOP_CONSUMER_REVISE_REQUIRED`**。18 个真实 Embedded 适配路径成立，消费者仍未满足接受判据。最直接的实证反例：同一规范项目重复打开会取消原运行；工作区打开失败仍更换后端；页面在没有应用缺口事件的情况下越过恢复游标。共 15 项 Finding（7 个 P1、8 个 P2，无 P0），区分真实探针、故障注入与确定性源码反例。见 [Findings](HB_S08_FINDINGS.md) 和 [冻结场景矩阵](HB_S08_SCENARIO_MATRIX.md)。

| 对象 | 冻结身份 |
|---|---|
| Desktop | `feat/desktop-2.0-dt04-host-integration`，`255cba5cc290209cf37c757feecffb7b1b5c0643`，tree `fa5dde6d2f9b637f8b3b632025b1179bbfd6281f` |
| Desktop 审核边界 | `3daabe3dc3e31815c26ae1a5eebb4b0f36bd6cb2..255cba5cc290209cf37c757feecffb7b1b5c0643`；DT-04.0/a/b、未接受的 DT-04c、`f50e948`、`244eef7`、`9beb792`、`c3b7183`、`255cba5`。继承已独立审过且不受变化影响的行为。 |
| Core | `9ccc20075de0f07d472e2d250348a4cb66df616c`，tree `e593758203bd14fa50c567178dd4fd956f8f8f9b`，隔离 checkout `wt/core-hb-s08-consumer-9ccc200`，正式 `HB_S08_CORE_CONSUMER_INDEPENDENT_PASS` 不重开 |
| 审核独立性 | 主审运行记录为 `combo/gpt-6.2-sol`；协审 `SessionIntentReview` 与 `SafetyBoundaryReview` 的实际运行元数据均为 `local/combo/gpt-6.2-sol:high`。均未参与候选生产实施，协审结果为源码反例；测试由主审执行。 |

## 消费边界裁决

- **实际适配通过。** Runtime 对一个当前打开的 workspace 以同一 Engine / RunSupervisor 配置 `host.NewEmbedded` 并由 `hostclient.Dial` 握手；不是第二个执行引擎。独立比对 146 项接受源码、703 项既有证据以及实际 `go list` 解析。生产 `go.mod` 与产品版本保持不动。`TestHostDirectAllowlist` 与 Wails/DTO 检查覆盖实际源路径；其余绑定不自动视为 Host 迁移项。
- **18 个 `MIGRATED_HOST`**：`ApproveWorkflowGate`、`CancelSubtree`、`ContinueAgent`、`CreateSession`、`DeleteSession`、`GetEventsHistory`、`GetRuntimeEventDetails`、`GetSession`、`GetState`、`GetToolPermissions`、`GetWorkflowSummary`、`ListSessions`、`MessagePage`、`ReadWorkspaceFile`、`SaveToolPermissions`、`StartAgent`、`StartHubEvents`、`UpdateSessionUI`。已迁移调用遇到 Host 拒绝不转查/转写旧 Engine；撤权、未知能力、Delete 与 Stop 负例支持。登记的 `delegation`、Debug、带条件的文件读取/搜索等是调用前分流；`CreateSessionWithRuntime` 与 `GetHubView`/`ControlHub` 等非迁移方法明确区分。
- **会话与展示。** SessionRow 保留持久 Provider/Model、Cause 分类与时间、父子、runtime kind/branch 和已观测 Usage，不恢复 raw metadata，也不从 branch/title 构造 checkout 路径；未知不补为零。会话分页、空数组、删除后读失败和单 Runtime `presentationMu` 有实证。标题空串、pin/archive 显式真假和省略分开；写后授权回读，失败不重写。当前 Desktop 的 rename/pin/archive、batch、离开时撤销、quote title 及 delegation 写最终汇合到该锁。真实 V12-01 fixture 检查后续 Start 的委托供给；不宣称修复 Core 跨进程原子性。普通路径之外的 workspace 与读模型问题见 findings。
- **Start 与授权。** 普通 Start/Continue 保持执行能力并显式协商 `CapStartRefusals`，传原意图的输入、交互模式、agent/model/effort、policy/delegation、denylist 和支持的限制；`temperature` 等非代表参数在映射处明确拒绝。一个 ID、一个发送，原 namespace + ID 对账，回执后才取授权行；未知不编码为成功或拒绝。丢答 seam 后是真实 Host，变异的第二次发送被拒，并不代表多执行了模型。收件箱 follow-on、并发生命周期与 Timeline Retry 不是同一已验证路径。
- **事件、Stop 与 Delete。** 实际 stream 可打开、分页补 gap、拒绝跨 scope 游标、撤权、以精确类型处理并在 required unknown 停流；这不等于 Hub 视图覆盖每个事件。停止只请求 exact target 及 epoch，不把请求当结束，不追停替代 run。Delete 将检查的 HEAD/digest 交 Host；dirty/stale/revoke/redelete 保持拒绝或错误，不回落。页面的剩余缺口见矩阵；Core 内部 guard/fence/purge 恢复是继承证据。
- **Messages、审批、策略。** `MessagePage` 为 Host 的真实持久历史，有有界省略及无重复 pagination。现有 `session.messages` raw 形状的可信 Embedded 适用性不等于类型化 `messageViews` 全迁移；不得暴露给未来 Daemon。Runtime Notice / TaskResult、审批 shown basis、策略 CAS 真实正负例见矩阵；读不生 ACK。`AcceptCheck`、完整任务投影、健康/搜索/事件目录的后置裁决保留。

## 独立证据与下一门禁

- 完整 Chromium Playwright **260/260**；定向 Vitest **256/256**；真实消费者两批定向 Go `-race` 同时覆盖 App/Runtime/Host 交界（51 PASS + 1 设计性 SKIP；另批 14 PASS，有交集）。SES-04 确认第一次执行在独立 OS 子进程且退出，续轮保留首轮历史。WKWebView TAB-01 **2/2 步**，相同 run 经工作台切换、关闭 tab 后自然完成，重开可读完整回复。负向/环境限度见 [验证索引](HB_S08_INDEPENDENT_VALIDATION.md)，原始退出码不改写。
- 下一可验收里程碑：最小修订版 Desktop 重跑 findings 对应的红绿，并提交定向独立增量核对；如最小修订涉及 Host 事件身份/Retry 合同，先由 Core 规划者裁决并验收精确后继。当前报告不签 P2，不影响已单独授权的并行 P2 实施；**P2 最终验收与 P3 准入仍需有效 HB-S08 和规划者另行裁定**。
- 仅发布审查分支 `review/desktop-2.0-hb-s08-sol` 的证据和报告。无生产代码、Core、main、产品版本、Tag、正式 Release、TB2 或付费模型变更/执行。DT-07 专项独审另行进行。本轮结束，不自动启动整改。
