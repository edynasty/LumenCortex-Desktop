# Workspace / Start / Hub / Worktree 并发与生命周期

## 真 App、Host 与 PTY

`G02` 走 Desktop App/Runtime 的真实 Go 绑定实现与 Embedded Core `9ccc2007`，受控 provider/测试 Wails sink；不是窗口点击。`-race` 对数据竞争有价值，不证明 owner 语义。App resource 注册分界以 `G06` 扩展了实现者只做 Open/Open/Shutdown 的用例。

| 调度／边界 | 线性化与证据 | 裁决 |
|---|---|---|
| Debug rebuild initial idle 后、最终 swap 前接纳 Start | `runtime.go:218–237,267–286`、`start_intent.go:90–107,263–274`。现有可控 barrier 下先接纳 real Run，写锁内能看到它，丢弃候选；generation 无变化，原 Run 完成。G02 `TestSR01_DebugRebuildAbortsWhenRunAdmittedBeforeSwap`。 | 通过此交错 |
| 同根 idle rebuild 先换代再 Start | generation 递增，下一次 Start 读取新 Host；G02 `...SwapFirstAdmitsStartOnNewGeneration`、`TestReopenAppliesTheDebugSettingOnlyWithoutARun`。同根 Debug 候选预构建期间允许暂有未发布的 Engine/Supervisor，不等于两个有效 owner；未声称整个期间只分配一个实例。 | 通过受测顺序 |
| 已有 Run 的 canonical reopen、alias / retarget、failed open | G02 `TestHBS08R_WS01_ReopenKeepsTheRunStreamAndTerminal` 断言同 runID、generation、Hub、终端可操作、provider 一次；failed open 和 retarget 仍在捕获的规范 Workspace。 | 通过 |
| 两个 App Open、Open 与 Shutdown、Runtime Open/Start/Close | `app.go:85–97,143–174`／`runtime.go:311–332`。G02 现有 barrier/压力用例通过；没有独立的精确 Shutdown/Start 组合 barrier，也没有证明所有异步回调都绑定 generation。 | 已测集合通过；不外推 |
| Runtime B 先发布，App A 清理与 B Hub/Terminal 注册并发 | `app.go:151–173` 先让 B 可见，后无 owner 区分地停流及 CloseAll；`app_hub.go:66–114` 和 `app_inspector.go:44–105` 不受同一个 lifecycle gate 保护。G06 让真实 B Hub/PTY 在收尾前注册成功，放行后两者被撤销。 | **P1，R2-SOL-01** |
| Provider / writer / Receipt | 普通 Start 持 RLock 直到 Host/Receipt 命令完成，provider 不递归取得 Runtime 锁。G02 queued-writer 回归、三类已确认拒绝、lost-reply 和未到达；保留首次 typed details 时先核对同拒绝，不解析 raw error 补类型；零换 ID 重发。 | 通过受审范围 |
| Hub 起流、替换与 Wails 迟到 | 真实 Host `G02`：替换失败保留旧流、正常先建后停；旧 stream number 不为当前权威。V03 查 gap、已应用前缀、WorkerMessage 页二失败；V07 查持续失败与跨 History/流重复 durable event。 | 两个消费者边界未闭合（SR-02/03） |
| Worktree preflight、attach、回读 | `internal/backend/worktree.go:77–117` 先校验 Git/ref，再持久化、attach 和读 row。G02 原 App 非 Git 失败零持久副作用、空仓库/无效 ref、post-attach+readback；G06 真实 Git 目录错误仍返回已持久的唯一 ID，V03 前端不会无声启动 local。 | 通过受审路径 |

## 不纳入 P1 的未证性质

未执行任意交错穷举、全 AppKit UAT 或 Core 跨进程内部锁审计。`TerminalStart` 原始 workspace 快照与 generation 捕获位于不同位置（`app_inspector.go:45,68`）；现有实证是新 owner 资源在切换后被关闭，不能据此宣称观察到旧 cwd 终端跨 Workspace 存活。Hub history 的 reset/in-flight token 与 live cursor 竞争需按已观察到的重复应用回归，不在没有反例时升级为额外 P1。
