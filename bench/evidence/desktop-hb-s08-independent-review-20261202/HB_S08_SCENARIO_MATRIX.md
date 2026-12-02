# HB-S08 冻结场景独立裁决

`PASS` 仅指该行声明的范围。`REVISE` = 有明确反例或消费者边界没有守住，不因其他覆盖通过而冲销。真实调用和模拟前端覆盖分列；编号对应 [Findings](HB_S08_FINDINGS.md)。

| 场景 | 裁决 | 证据与限制 |
|---|---|---|
| WS-01 | **REVISE** | `07`：真实 App 打开规范路径，空 `sessions`/`activeRuns` 为 `[]`，别名/本名重复打开不新增会话。`11`：同项目有在途 run 时 reopen 中断。`20`：打开失败仍切走旧项目。**HB-D01/D10**。|
| SES-01 | **REVISE** | `07`、`14`：真实 App 创建、Get、展示补丁持久；按 2/2/1 分页，已知 local 与未知 Usage 正确、删除后 Get 拒绝。`20` 的真实 composer 过大行会先写后报失败；byte-short live merge 和显示 cap 反例见 **HB-D11/D13/D15**。|
| SES-02 | **REVISE** | `07` 正常路径验证真实 Start 接纳的 Run ID、事件顺序、实际请求一次与持久回复/模型。并发 Start 会卡在锁序，Timeline Retry 可丢限制，审批后续呈现错误；**HB-D09/D14/D07**。事件应用另见 scoped stream/history。|
| SES-03 | **REVISE** | 普通 Host Stop/实际 provider 中断、循环状态、重复/无授权负例通过；精确替代 Run 测试的第一段走注册的 Embedded Hub cancel，不能冒充 Host epoch-race；Host 子树 Stop 使用 preview 的 run ID/epoch；foreign/unknown/truncated 有 mapper 证据。Timeline 消费路径丢弃结果，**HB-D06**。|
| SES-04 | **PASS（冻结的跨进程重开主路径）** | `07`：不同 PID、第一进程已退出后打开同一项目。首轮一次请求，续轮总数两次，A→B 顺序和第一轮事件前缀不改写。单独入口 SKIP 是设计；父测试通过。不覆盖并发生命周期或异常列表投影；相关 **HB-D09/D13**。|
| APR-01 | **REVISE** | `07` + 已存打包 `m2-a3`：等待在模型之前、错误 gate/摘要 revision 不改写、正常审批后启动；请求带 workflow/action/gate/revision/run/epoch，不接受页面自填 actor。未独立断言 audit actor 或每一种授权变更。收件箱丢 Start 回执后错误断言，**HB-D07**。|
| PERM-01 | **REVISE** | `07` 证明本地模型实际请求 `write_file`，禁用后无文件；真实 Host stale CAS 正确拒绝。设置草稿用新 revision 覆盖其它禁用项，**HB-D05**。|
| PERM-02 | **PASS** | `07`：真实只读运行被要求写文件但文件未生成；未知策略拒绝。非通过前端模拟错误得出。|
| TAB-01 | **PASS** | `05`/`09`：前端完整壳层桥替身调用约束，切换不调用 Core，关闭后一切额外调用仅限读。`17` + [`tab01/report.json`](tab01/report.json)：打包 WKWebView 真实 Wails/Embedded，Agents→IDE→Agents 及关闭 Tab 后都保留同一 run ID；自然完成，重开看到完整回复直到 `part 39`。此探针为 DOM 输入，不是系统键盘 UAT。|
| HB-UNK-01 | **PASS** | `09`：未知阶段/原因的 UI 纯逻辑、Sessions 分组和 ThreadSignals 中性独立展示，不进入 completed、idle 或 review-ready；不假称当前 Core 能任意产生未来枚举。|
| LIFE-01 | **PASS（Embedded）** | `07`/`08`：切换到不同项目取消在途模型请求，回到旧项目读到 interrupted/cancelled，旧 Hub 流释放。相同项目 reopen 另由 WS-01 裁决。|
| LIFE-02 | **PASS（Embedded）** | `07`：App shutdown 取消在途请求，重开读到 interrupted/cancelled；旧窗口不再收事件。没有套用 Daemon detach 或所有原生退出菜单动作。|
| HB-RC3-01 | **PASS（兼容性记录）** | 核对历史快照与现行生成基线，`07`/`08` 验证 Wails binding、DTO 和页面调用表边界。191 是绑定数，不是已迁移数；没有声称都使用新版 Host DTO。|
| HB-RC3-02 | **PASS** | `07` `TestSchemaIdentityWithCore`，以接受 Core 的配置 schema 字节身份校验。|
| HB-RC3-03 | **PASS** | `07` 六行持久角色序列 `user assistant tool user user assistant`，区分位置和 `origin=runtime_notice`；`09` 验证产品按 origin 显示运行记录，不篡改真实说话人或顺序。序列测试用可信 `RecentMessages`；真实 Host `MessagePage` 行等价另有同批测试。|
| HB-RC3-04 | **PASS（现有可信 Embedded 产品语义）** | `07` 真实任务交付，`09` 识别历史 `task_result` 和带精确首行标记的 `runtime_notice`；真实读取不生 ACK，读取与执行投递产生的 ACK 分开，不声称已迁完整 task result domain。|
| HB-RC3-05 | **REVISE** | `07`：不受信的普通 child Start 拒绝且无新 run/消息；borrower/dependents 原语义仍在。普通 Resume/Retry UI 未按明确迁移要求移除，**HB-D08**。|
| HP-P1C · Delete | **REVISE** | `07`：撤权、run held、脏 Worktree、过期 discard、重删拒绝；无 Engine 删除回落。对话框拒绝回读可能串目标，**HB-D04**。Active Job Guard、fence、purge 崩溃恢复继承 Core 正式证据，不是 Desktop 复测。|
| HP-P1C · Canonical workspace | **REVISE** | `08`：别名 retarget 后 Host 会话与策略仍绑定原项目，主动重开新目标后两项目隔离。`20`：Desktop 本地会话 checkout 却解析到新目标，**HB-D12**。managed checkout/lease 内部证据继承。|
| HP-P1C · Scoped stream/history | **REVISE** | `07`/`08`：真实 stream open、分页顺序、gap/history repair、撤权、cross-session/filter cursor、required unknown 停流均有正负例。`09` 有连接替换、旧 notice、失败读和资源清理覆盖。实际应用游标不覆盖缺失的 Steer 状态，真实 Steer 标识亦无法消费，**HB-D02/D03**。|

日志简写 `05` 等指 [logs](logs/) 下相应前缀。不存在用 Core 自测或模拟桥替代真实消费者路径的整体 PASS 声明。
