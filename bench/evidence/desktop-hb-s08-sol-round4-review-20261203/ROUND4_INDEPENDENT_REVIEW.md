# Desktop HB-S08 Round 4 独立复验

**Gate A 裁决为 HB_S08_DESKTOP_ROUND4_REVISE_REQUIRED。** 六份历史 Desktop 原始探针 18/18 通过。独立补测发现 Round 4 候选仍会在重放、回读、墓碑与 checkout 变更边界违反消费者不变量。

| 冻结对象 | Commit | Tree |
|---|---|---|
| Desktop | 21904818ac0744692dc7589853943030f40f1e48 | e7e058cd2568045eac726d9f9d961bf4df64efe8 |
| Core | 9ccc20075de0f07d472e2d250348a4cb66df616c | e593758203bd14fa50c567178dd4fd956f8f8f9b |
| Sol Round 3 历史证据 | 155d59b5e5c20908ed1181a8bc78d26c4dda30af | 6c0538cc28c998af479c8cb68d0d129fb0040ffc |

审核范围 bff7f825..21904818，六笔提交。生产分支远端头与冻结 Desktop 一致，独立审核使用单独工作树。Go 定向运行通过临时 modfile 解析到冻结 Core 工作树，前端使用锁文件离线安装。实施者证据 513/513 哈希及文件集合核对通过。

- 重连已经能限制单纯 Opened→Resync。若消费者已经丢弃重放的重复事件，生产 stream hook 仍把非空批次计作进展。局部状态机探针观察到 9 次订阅，仍未耗尽重连预算。
- 四域按 owner 分片修复了原 partial approval transcript 错标。已发出的 Runtime 事件回读仍能把 UI 工作区从 B(gen 2) 回滚到 A(gen 1)。在 B 的实际 Runtime 不随 UI 一起回滚。
- History 无新 Live 时能从 c6 继续。有后续 Live 时，续读可改从 c20 开始。稳定错误码与展示消息在当前消费边界混用，造成错误复位或错误重试。
- Steer 独立的 4096 条去重表通过同 owner 重放、普通事件压力和满容控制。作用域切换会重建保护，辅助记录未整体封顶。
- 墓碑的两条原例转绿。新的普通低容量交错在权威列表确认后仍会复活一条已删行，容量裁剪与失效重载失败有各自的复现。
- 两个真实 Workspace 同 Session ID 时，过期 Workspace 与 generation 的确认均安全拒绝，B 保持完整。真实 checkout 变化后旧 Delete 仍到达 Embedded Host，撤销的 grant 拒绝，隔离会话及 checkout 完好。没有观察到错误删除。

逐项状态及最小回签条件见 [Finding 台账](FINDING_REVALIDATION.md) 和 [Gate A 裁决](GATE_A_ACCEPTANCE_DECISION.md)。独立执行与实施者记录分列于 [验证结果](VALIDATION_RESULTS.md)。

**HB_S08_FINAL_GATE_BLOCKED_BY_CORE_DT04_CR18** 继续有效。Core 既有独立 PASS 保持。Gate B 条件见 [CR-18 与消费者回归](GATE_B_PENDING_REQUIREMENTS.md)。本轮授权仅为 Gate A 只读审核与证据提交。Desktop/Core 生产代码未修改，HP-P2 已有授权保持原状。
