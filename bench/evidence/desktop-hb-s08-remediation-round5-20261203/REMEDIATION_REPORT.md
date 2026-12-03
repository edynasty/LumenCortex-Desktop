# Desktop HB-S08 Round 5 整改报告

**不声明 `DT04_HB_S08_ROUND5_DESKTOP_REMEDIATION_READY`。** Desktop 整改和实施者定向验证已完成；Gate A 的破坏性操作目标身份仍为 `PARTIAL_BLOCKED_BY_CORE_DT04_CR19`。最终 Gate B 仍为 `HB_S08_FINAL_GATE_BLOCKED_BY_CORE_DT04_CR18`。本报告不是独立裁决。

| 对象 | Commit | Tree |
|---|---|---|
| Desktop 整改基线 | `21904818ac0744692dc7589853943030f40f1e48` | `e7e058cd2568045eac726d9f9d961bf4df64efe8` |
| Desktop 测试与构建候选 | `975a1a511c2420198286374a3168296fa3e19a2b` | `094a7f7ea516328849d321050b7c7be18fbb9c55` |
| 正式接受的 Core，只读本地依赖 | `9ccc20075de0f07d472e2d250348a4cb66df616c` | `e593758203bd14fa50c567178dd4fd956f8f8f9b` |

## 实施结果

1. **Workspace owner。** `App` 把原 runtime 通知的 generation 与 event 一起交给 Wails。`useWorkspaceController` 统一普通 State 读的 owner 与次序校验；Open/Pick/启动能安装 owner，普通刷新不能。`useRuntimeEvents`、Timeline 与线程读取拒绝过期 owner。Review 的旧发送回执不能清除同线程的新草稿。
2. **Session 投影。** 已确认删除立即剪除已知行并失效早先读取；当前 owner 的分页与 live 分别受提交边界约束。墓碑不因暂时缺行、数组被替换或完成一次分页就淘汰。在没有可信序号且保护满容时隐藏不可信的 live 项，不假装失败的刷新已恢复；仍保留 5000 行产品上限。
3. **事件恢复。** `useHubStream` 以新应用控制重连预算。`useAgentHub` 固定待补页 checkpoint，与视图覆盖区分；`GetEventsHistory` 传结构化 Host 拒绝，文案不参与分类。Steer 不猜 commandId，容量不足标记不确定。详见 [工作包 B](WORKPACK_B_HUB_AND_EVENT.md)。
4. **Delete/Remove 目标。** `Runtime` 分别签发 Delete 与 Remove 的检查 token，匹配调用操作、owner 与已检查目标；已知变化返回 `stale` 且零派发。Delete 仍经 Host，会核对可见的运行时 kind/branch；Remove 走原有 Embedded 路径，重新检查 checkout。Core grant 与 discard digest 仍生效。两个 Desktop 检查都不是 Core mutation 的原子前提。详见 [工作包 D](WORKPACK_D_TARGET_BINDING.md)。
5. **Wails 治理。** 方法数维持 193；同步 Go DTO、allowlist 与生成的前端调用映射。冻结候选的 Go 约束测试和正式前端映射生成器均通过。打包来源不再靠 `-dirty` 戳解释：从 Git commit 归档构建，临时 Core replace、二进制模块信息与哈希均有原始记录。

## 仍未关闭

- **CR-19／Gate A：** Core `9ccc200` 无法在清理锁内比较用户确认的目标身份。即使检查前后 Host 的 kind/branch 可比，同 branch 的普通清理不能原子确认 checkout path、HEAD 或 status；Core 对 local discard 的行为也不是明确拒绝。保留零派发的已知过期控制，不修改 Core，不把剩余窗口标为已修复。Core 规划线需给出原子前提；未批准前不接线。
- **CR-18／Gate B：** 失败的候选 Workspace 打开可能启动 Scheduler 并消耗计划。原实验和阻塞保持有效，未改变依赖、绕过 Scheduler 或重新执行已确认的 Core 负例。
- **CR-16/17：** 保留 Steer `unknown` 和不承诺原 limits 的 Hub Retry 安全降级。跨 Core 实例复播及真实 AppKit 输入未取得新 UAT 证据。

[Finding 对照](FINDING_DISPOSITION.md) · [验证与出处](VALIDATION_RESULTS.md) · [独立审核交接](INDEPENDENT_REVIEW_HANDOFF.md)。
