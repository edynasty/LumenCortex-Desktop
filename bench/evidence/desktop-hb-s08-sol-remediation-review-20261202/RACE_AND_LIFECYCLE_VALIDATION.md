# 并发与资源生命周期复核

## 已证实

- `Runtime.OpenWorkspace` / `Close` 共享 `lifecycle`；普通同项目 reopen 以 `os.Stat` + `os.SameFile` 判断真实目录，短路到现有 Host 的 State（`runtime.go:177–230`）。不是路径字符串相等。`06` 的 `TestHBS08R_WS01_ReopenKeepsTheRunStreamAndTerminal` 保留在途 Run ID、流编号、终端可 resize；`14` 原独立真实 App/Host probe 保留原 supervisor Run ID。本次没有再造独立 Engine 计数器；未进入 `lcx.Open` 的依据是控制流与资源 owner 未换代。
- `Runtime.workspace` 来自候选 Host `DescribeWorkspace`，`config.go`、`context.go`、`files.go`、`app_inspector.go` 消费规范根。修改输入 alias 不会改变既有 workspace path。`06` 验证 Config/Trust/Context/Finder/checkout；`14` 从真实本地 session checkout 独立重验。终端根依据 `SessionCheckoutRoot` 与同项目 PTY 保留，未以读取第三方 shell 环境取证。
- 新项目候选的 Engine/Supervisor/Host 建完后在 `nextHost.state` 读必需投影；失败先关候选 Host、再关 supervisor 和 Engine，旧指针/代次不变。`06` 的坏 SessionRow fixture 保留旧运行及流；`14` 两项原反例转绿。不同项目/退出仍遵循 Embedded stop，包专项与 App shutdown 回归通过。
- Start 在 `start_intent.go:101–107` 持读锁贯穿普通 Host 方法、Receipt、行读取；provider 凭据解析不再递归持读锁。`Runtime.credentials` 只在初始化前设置，真实凭据后端的并发读写仍按其自身接口。`05` 两包 `-race` PASS，`06` 有安排 provider 工厂与排队 Close 的真实 Host 回归，不把 `Sleep(200ms)` 当作严格 writer barrier。已接纳但行回读失败不同于拒绝；同 ID 对账，未发送第二次 Start。

## 仍有可达交错，不应签并发 PASS

| 检查 | 判定 | 证据边界 |
|---|---|---|
| D4-1 顺序语义 | 通过 | `TestReopenAppliesTheDebugSettingOnlyWithoutARun` 真 Run 开始后切设置，reopen 保留旧 generation；Run 完成后再 reopen 重建并应用设置；`TestProgramDebugHostFollowsTheSettingAtOpen` 同批绿。 |
| D4-1 与新 Start 重叠 | 未闭合 | 空闲快照在 admission 外；见 SR-01。锁没有死锁不意味着新接纳 Run 不会被已在准备的 rebuild 中断。 |
| 并发 App Open A/B / shutdown | 未闭合 | Runtime swap 被串行，App 前后读与关闭 Hub/PTS/重接事件在锁外。A 在 Runtime 返回后阻塞，B 可发布再完成 App 收尾；A 恢复后仍能关闭 B 的资源并返回 A 状态。`shutdown` 也先停止 App 资源后 `backend.Close`，不能证明向进行中的 Open 单向冻结。仅源码反例，未宣称 detector 复现 data race。 |
| 同一 canonical path 的外部替换 | 不作为本轮阻塞 | 针对原始 alias retarget 绿；`sameDirectory` 对当前两个名字执行 stat，不是固定 inode handle。未重定义目录被外部重命名/替换的产品合同。 |
| Close 之前/之后使用 Host | 普通 Start 路径通过 | Host 读锁延迟 pending writer；其他已登记 Embedded 生命周期路径（Debug/Hub）不自动继承这项证明。 |

环境：真实 App / Go Backend / SQLite / Embedded；loopback scripted provider；隔离 HOME/config；不使用真实账号或外部模型。不重跑 Core 库测试、不讨论 Daemon detach。单次 `-race` 不证明所有语义顺序。
