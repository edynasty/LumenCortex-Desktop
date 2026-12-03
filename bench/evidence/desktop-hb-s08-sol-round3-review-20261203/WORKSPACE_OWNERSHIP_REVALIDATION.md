# Workspace ownership 与候选启动

**原 R2-SOL-01 已复验通过。** `Runtime.Owner` 同锁读 canonical root/generation。`App.OpenWorkspace` 串行发布后按 `< newGen` 清 Hub/PTY；`StartHubEvents` 检查最新 stream、实时 generation、owner 下限和 stop epoch。PTY 按 owner 注册，并在 spawn 前后检查；同目录无换代不清收，空闲 Debug 可以换 Engine 但同根不关 PTY。真实 App 交错中 B Hub 持续、B PTY 可 resize，A PTY 被关闭，模型请求 0（G02）。旧流晚注册、两次 Open、Open/Shutdown、canonical alias/retarget、失败路径保留、D4-1、Start 与 Debug 调度先后、正常跨根停止旧 Run 均定向通过。A→B→A 代次不复用；未把串行矩阵冒充完整的原生三次切换交错。

**事件转发器：** `EventsOwned` 同锁绑定的是 engine generation；安装时只从旧代到新代，旧订阅被停止。`app.go:145–150` 发出时不核对 generation，已取出或已排队的旧 Runtime 事件仍可能迟到；独立 race 未注入发射屏障，不能声称已证明无跨代迟到。这是源码观察，不作为已复现生产问题。

**Handoff：** `activeHandoffs` 在 Runtime 锁内登记与检查；不持有全局读锁跨等待。G02 确认同目录 Debug 不杀掉已接纳的 Handoff。长 Git attach 读锁期间 Handoff 写锁可能令其它读者排队；未测到不合理时延，非阻塞观察。Shutdown App 锁边界通过，不扩大到全部 AppKit 退出方式或 Daemon detach。

## DT04-CR-18 · R3-SOL-03

`runtime.go:339–361,395–428` 在 Host 构造、握手、状态读和 Desktop 代次提交前调用 `lcx.Open`；同根 Debug 取消了空闲检查前的候选，但检查通过的候选同样早于提交。Core `runtime/engine.go:477–501` 启动 jobs、处理恢复并启动 Scheduler。`internal/schedule/scheduler.go:102–125,174–193` 同步处理过期任务；关闭候选可停未来工作，不回滚已落盘的 claim 或已接纳 job。

G08 用临时 B 的本地 no-op 一次性计划，在最后一次 Desktop precheck 与 Engine 打开之间注入 Runtime 取消。真实 Host handshake 返回 CANCELLED；A 的 owner 不变；B 的 SQLite 行 `fire_count=1`、`status=fired`、有 job reference。不是靠 sleep 观察 marker；预先取消仍被前置校验挡住（G02）。发布的 Core-only 探针只 log、不作断言。App 当前 Wails binding 使用 Background；未在 packaged UI 重演该取消触发，不把所有打开失败都断言有副作用。失败打开零候选调度副作用的收口有 Core API 依赖，非仅文书留项；不改 Core/不撤销其正式既有验收。
