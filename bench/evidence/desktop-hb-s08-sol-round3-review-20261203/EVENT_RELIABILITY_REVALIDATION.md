# Scoped stream / History / WorkerMessage

**R2-SOL-02/03 原样绿；范围未完全关闭。** V03 原持续 Start 拒绝后停止在五次，视图继续轮询，可显式恢复；独立只读 scoped Host G06 验证 resume、gap、终止、撤权、跨 filter reset。V03 重跑正常健康后预算重置、换 root、卸载/晚流、History 与 Live 双向重复和 reset 内去重。`TimelineView` wide 与窄屏均有 degraded 恢复入口。

- **R3-SOL-01：** `useHubStream.ts:193–217,221–227` 将 Opened 计为交付并清失败数；紧接着 closed/reset 又以 delivered 清失败数。V09 由生产 hook 接受模拟 Wails Opened→Resync，每次无业务事件，两个观察窗口订阅数 18→20，exhausted=false（不是原生订阅频率测量）。源自真实可发序列：`hubFeed.run` 发 Opened 后对未知 required 等可 Resync；不声称真机已经持续循环。手动 reconnect 本身不查 connecting；调用层显示开关降低重复点击机会，未独立复现并发调用。
- **R3-SOL-04：** `useAgentHub.ts:295–350` 的 catch 对任意 History 异常都清 pending 与 cursor。V07 第 1～5 页保留到 c6；第六页一次普通错误后，90 秒模拟时钟无任何后续 Wails notice、同游标只读一次。若后续收到新游标，可能从新位置继续，仍不是重读缺页。成功的 >5 页不用新通知可续读，V03 已通过；typed required refusal 不等于临时传输失败。
- **R3-SOL-05：** durable ID/cursor 按 root/schema 在同挂载内去重，FIFO 满 4096 后无低水位或按应用位置拒绝旧通知。V07 先应用旧事件、接收 4096 distinct durable filler、排队新 Steer、重放同旧 ID/cursor，fresh 由 queued 误变 unknown。用 Wails 载荷模拟容量边界，未测实际 IPC 能积压多久。没有跨 instance 的显式去重键；正常换 root 会清空，Host cursor binding 不等于客户端 ID 的跨 instance 证明。不得为解决去重猜测 commandId 或自动重发。

**Required / cursor：** G02/G06 真实 `EventsHistory` 拒绝未知 required 的整页，支持 canonical session scope / foreign filter reset / 高 event schema 拒绝；G02 定向 R3B3 检查高 cursor schema。后端直读经绑定 Host 的 opaque cursor 校验；`validateHistoryPage` 不是具有状态的 `Tracker.bind`，不能把分类型对齐说成端到端对每一 instance/schema 切换均实测。拒绝页不作为已达，正常 drain 与错误续页分别裁决。

**WorkerMessage ACK：** G02 R3B5 真实 Core ACK 原地更新 seq 不变，after=seq 看不到，after=seq−1 可见 acked 和 AckedAt。V03 hook 重新查询 oldest-unacked、seq:id 合并、ACK 完毕恢复增量、分页中途失败保留已提交数据。UI 保留最新 200 条，独立复跑未逐一覆盖超过缓存的旧消息、ACK 跨真实卸载/重开或后端并行撤回；不把收到当成已 ACK。实施方 B5 开发 RED 是 invalid provenance 输入，不是同一行为的 RED，最终真 Core 与 hook 正向仍有效。

**子 Steer：** root scoped 流不会收到另一个 child session 的 applied；选中 child 的 Timeline history 是独立展示，并不接回父 Hub 的 Steer 行。DT04-CR-16（精确关联）加 scope 限制仍属后续，不能把父视图长期 queued 解释为 Core 证明请求未消费。普通 Child Start/Retry 守卫独立通过。
