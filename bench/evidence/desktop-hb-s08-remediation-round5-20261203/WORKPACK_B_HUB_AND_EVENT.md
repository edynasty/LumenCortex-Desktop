# 工作包 B：事件进展、History 恢复与 Steer 幂等

本文件描述最终整合的实现。日志 `03`–`07` 是工作包中间证据，不代表冻结候选；最终执行与原样探针见 [VALIDATION_RESULTS.md](VALIDATION_RESULTS.md)。

- `useHubStream` 区分已接收位置、视图覆盖位置和事件恢复位置；有应用回执的生产消费者以实际新应用补充重连额度。单独收到 `Opened`、丢弃重放或识别到未知 required 都不补充。连续健康流和显式重连保留。旧挂载的 stop 不停止后继挂载。尚未附加到流的通知最多 256 条。
- `useAgentHub` 绑定 workspace、generation、root 和流代次，持有待补页游标。读取失败不跳到较新 Live 游标，分页只有在成功消费后推进。单轮最多五页；瞬时错误自动重试最多五次，保留手动恢复。游标作为不透明 token 回传，不按大小排序。Timeline 的本地 runtime 通知另需匹配 workspace generation。
- `internal/backend/host_events.go` 保留 Go sentinel 并暴露 Host code/Retry；`GetEventsHistory` 把拒绝编码到 Wails 结果的 `refusal`，有效页和结构化 cursor reset 仍是成功结果。TS bridge 转为 `HostEventsHistoryError`，Hub 以 `Retry` 分类，不扫描消息。原 Round 4 未修改的字符串 `NOT_SUPPORTED` mock 因缺少真实结构化字段仍红；用 `TestR5History*`、`TestR5GetEventsHistory*`、`host-events-history-error.test.ts` 与 `useAgentHub.r5.stream.test.ts` 对照新的传输和消费边界。
- Steer 的无 ID 通知不按时间、文本或顺序归因。不确定请求显示 `unknown`；在途 Steer 和行窗口各最多 20，文本辅助映射随回执回收。未标识 Steer 的独立去重表最多 4096，无静默淘汰；满容转为丢失/未知。普通持久去重限 4096，满容时不把无法证明的新身份用作预算证据。输出和 WorkerMessage 窗口分别保留 40、200。
- 同一 owner 的 stream reset 保留未标识 Steer 去重；新组件不承继旧 stream ID 或游标，拒绝旧 notice。测试证实这些生命周期行为，不等同真实跨进程、跨 Core 实例复播 UAT。精确 Steer 关联仍是 DT04-CR-16。
