# DT-04 消费者不变量 · Round 5

基线 Desktop `21904818ac0744692dc7589853943030f40f1e48` / `e7e058cd2568045eac726d9f9d961bf4df64efe8`，Core `9ccc20075de0f07d472e2d250348a4cb66df616c` / `e593758203bd14fa50c567178dd4fd956f8f8f9b`。以下规则在生产修改前冻结。

1. **Workspace ownership.** Go Runtime 发布 canonical root 与 generation，并将该身份附在 queued runtime 通知上。窗口启动读取、Pick 与 Open 可安装 owner，按 Go generation 单调提交。其余读写投影共享窗口控制器的提交边界。请求发出时捕获 owner 与读取顺序，完成时同时核对当前 owner、返回 owner 与已提交请求序号。线程选择是附加条件，消息、审批摘要、子线程与 checkpoint 继续各自提交。Review 按 owner、session、提交时的草稿修订号认领回执。
2. **Asynchronous state commit.** 删除回执是独立于列表快照的确定事实，立即剪除已提交 live 投影并使此前发出的快照失效。分页读取也有 owner 与读取边界。切换代次使旧读取失效。只有新权威快照可替换失效快照，数组引用与暂时缺失不代表时间顺序。保留未受影响的已知行。容量不足时丢弃不可信的投影，重载失败时维持部分结果或错误；5000 行上限不变。
3. **Event progress and recovery.** Go Host tracker 核验范围、schema、实例和订阅。窗口 stream 状态机唯一管理连接重试额度。收到批次、识别 optional、去重、应用和确认连续覆盖分别计量。只有可证明的新应用或同一个健康连接持续达到门槛可恢复额度。History 自持待补页和恢复身份，只有完成该页才推进，cursor 只作不透明 token 使用。HubView 仅覆盖自己的投影。稳定错误语义由 Go adapter 传递，未知 required 拒绝。Steer 保持不推断匹配，按可重放范围保留有界去重，保护饱和时报告不确定，显式恢复仍可调用。
4. **Destructive target identity.** 以 Go owner 固定实际 Host/Engine，将检查 token、Session、local/unbound 或实际 checkout、operation 及 discard 前提绑定。已知变化在分发前拒绝。Desktop 的锁只约束本地 owner。Core 的 run lock、checkout lease 和 discard 条件才是权威 mutation 前提。现有 `DeleteSessionRequest` 只有可选 head/digest，`planCleanup` 的 local 分支在检查 digest 前直接返回，需针对 Core 无法原子比较已确认目标的路径安全拒绝，并提供契约缺口与独立探针。保留 Host grant 和 Embedded Remove 的登记边界。

CR-18 继续独立阻塞最终 Gate B。CR-16、CR-17 的安全降级继续有效。实现状态与验证另见本目录交付记录。
