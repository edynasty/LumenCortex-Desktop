# 冻结候选接受建议

**`HB_S08_SOL_ROUND2_REMEDIATION_REVISE_REQUIRED` — 不建议提交 `561458e` 重新申请 Desktop HB-S08。**

| 类别 | 接受建议 |
|---|---|
| 阻塞的 Desktop 生产缺陷 | `R2-SOL-01`（P1）新 owner 的 Hub/PTY 被旧清理停止；`R2-SOL-02`（P1，SR-02 冻结条件）自动订阅没有次数上限。两者均不是 Core 扩展请求。 |
| 仍开的 Desktop P2 验收项 | `R2-SOL-03` 同一 applied 重放误改新 Steer、`R2-SOL-04` 过期 Project A 的删除仍可发请求、`R2-SOL-05` 已删 Session 仍由旧 live row 呈现。三者无恶意输入，也无错误磁盘删除或未经授权执行实证。 |
| Core 后续需求 | `DT04-CR-16` 精确关联 accepted Steer 与 durable applied；`DT04-CR-17` 忠实保留原 HostIntentLimits。两项不单独阻塞当前冻结消费者范围；不能以此豁免 Desktop 重放与恢复缺陷，不重新开启 Core 1.2。 |
| 非阻塞观察 | 承接历史 OBS-01（Stop 明细提示归属）及 OBS-02（同 Debug source 内容变更）；本轮未复现新增影响，不改变门禁。能力缓存按 HP-P4。 |
| 原生 UAT 与证据边界 | Neon 已采集带实际 OS 重启的 WKWebView 探针；报告 `focus=false`。不代替 AppKit 聚焦、系统快捷键、TCC 或公共发行资格。Sol 未独立执行打包全套或并发原生 UI 穷举。 |

**下一个 gate 的最低证据**：在另行授权的干净冻结候选上，保留旧失败日志，证明新 owner 资源隔离、自动重连预算、跨历史/实时事件幂等、跨项目确认 invalidation、删除投影一致性五个现有反例转绿；再运行受影响的原始场景。建议验收标准，不在本轮安排第三轮或执行生产修改。历史 Core 接受与其他授权保持原状。本轮报告只供总体规划者裁决，不签发最终 Desktop HB-S08，不决定 HP-P2。
