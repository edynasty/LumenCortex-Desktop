# Gate A 接受决定

**HB_S08_DESKTOP_ROUND4_REVISE_REQUIRED**，适用 Desktop 21904818 × Core 9ccc2007。

六份历史原例全绿，说明整改修复了已观测的原始交错。当前候选仍在三个产品边界有实证阻塞。

| 门禁 | 回签所需的最小变化 |
|---|---|
| 项目和破坏性目标隔离 | 拒绝旧 owner 的 State 与事件回执。当前 canonical root、generation、Session、checkout、operation、inspection 和实际 Host/Engine 必须贯穿确认到执行。用同 ID 隔离项目复跑，B 零错误请求且持久状态完整。用真实 checkout 变更确认旧请求在授权检查之上被边界拒绝，合法确认、撤权、digest 继续按原契约工作。 |
| Hub 与 History 的恢复边界 | 只有真实应用进展或可靠健康驻留可以恢复预算。以有限预算覆盖重复事件/close、hole、Opened→Resync。保持待补页游标，后来 Live 不能跳页。稳定契约拒绝终止，传输错误退避续读，耗尽后只允许显式恢复。 |
| 线程和会话投影 | 保住原四域 partial readback 修复和未发送 Review 草稿。先保证已删行在普通迟到回读和容量失效/权威重载失败路径均不复现，然后验证现有 5000 上限。Steer 去重覆盖仍可重放的事件，辅助数据有界，容量饱和明确披露丢失。 |

回签只需新冻结 Desktop 上复跑 [Finding 台账](FINDING_REVALIDATION.md) 中的反例和同一消费者的正向控制。保留既有 193 绑定并同步三清单。无需重审整个 Desktop 或 Core。

**HB_S08_FINAL_GATE_BLOCKED_BY_CORE_DT04_CR18** 仍单列。Gate A 判决依据 Desktop 自身反例。最终 HB-S08 及 HP-P2 授权口径由既有 Owner 决策维持。
