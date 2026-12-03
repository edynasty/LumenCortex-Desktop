# HB-S08 冻结消费者场景复验

Desktop `561458e` × Core `9ccc2007`。冻结定义承接 Sol `ddd2fc1` 的 `HB_S08_SCENARIO_MATRIX.md` 与 `f82c38c` 后续裁决，不更改旧结论。证据代号及退出码见 [VALIDATION_RESULTS](VALIDATION_RESULTS.md)：G02/V03/P05/G08=0；G06=1（真实 attach 子用例通过）；V07=1；N=Neon 实施者，N05/N07/N12=0。H=历史独立证据，仅继承未变化的边界。Go `App` 是实际绑定实现，不是 WKWebView；UI mock 不证明 Host 侧；标注 Embedded 表示已登记直连，不冒称 Host 方法。

| 场景 / 冻结定义 | 生产调用及 Host 边界 | 正／负断言和证据 | 独立裁决 |
|---|---|---|---|
| WS-01 同规范根、同 owner 重开 | `OpenWorkspace` → `workspace.describe`、`sessions.list`、ActiveRuns；本地 PTY、事件桥 | G02 canonical/alias/Debug 及 failed open；G06 实际新 owner Hub/PTY 被收尾关闭 | 顺序与 D4-1 通过；并发 owner REVISE |
| SES-01 创建、列表、持久展示、分页 | `CreateSessionWithRuntime` 注册 Embedded 写 + Host `sessions.rows.get`；`sessions.list`；`UpdateSessionUI` 经 Host presentation | G02 正常创建/分页/重读、超大与不可用 Git 输入不写；G06 真实 attach 失败保存 ID；V03 token/cap 通过，V07 显示删除后 live 旧行 | REVISE（SR-07） |
| SES-02 接纳 Run、Receipt、消息及事件读取；不绕开原限制 | `StartAgent`/`ContinueAgent` → `execution.startIntent`、`commands.receipt`、`events.history`、`MessagePage`；Hub Retry 为 Desktop 边界 | G02 真 Run ID 和单次发送、丢答与 typed 拒绝；G08 真 Host transcript；V03 Hub 不代跑、显式当前设置；事件消费者问题另列 stream/history | PASS（Run 主路径；忠实 Retry 不提供） |
| SES-03 目标准确的 Stop 与可见状态 | `CancelSubtree` → Host `execution.stop.preview/apply`；精确 Hub cancel 为 Embedded supervisor | G02 中断真实 provider、替代 Run 不被误停；N05 撤权不停止，V03 消费结构化结果，requested 不等于 terminal | PASS |
| SES-04 进程退出后同项目恢复 | App Open → Host workspace/session 读取与 Start/Continue | G02 实际子进程重开并继续、历史保留；`FirstProcess` 独立入口设计 SKIP；N12 m1-s0 另有真实 PID 变化 | PASS（跨进程） |
| APR-01 Gate 审批、同 basis、Start 真相 | `ApproveWorkflowGate` → Host workflow approval action；后续 Start/Receipt；WorkflowSummary 与 State 权威回读 | G02 真 gate 正向/错误依据，V03 审批拒绝/提交/Start 拒绝或未知/回读失败不重发，P05 收件箱退场；N12 m2-a3 真 WKWebView | PASS（当前消费者范围） |
| PERM-01 CAS 策略，拒绝不落旧路径 | ToolPermissionsPanel → Host workspace tool policy read/CAS | V03 r3/r4 保留他人限制且显式 Save；G02 真 CAS/能力禁用、工具确未执行，N05 拒绝不 fallback | PASS（分层，非同一条真机交错） |
| PERM-02 只读不可写、未知不猜 | `execution.startIntent` policy | G02 本地模型尝试写文件未生成，未知配置拒绝 | PASS |
| TAB-01 UI 查看切换/关 Tab 不停止同 Run | workbench route/tabs 不发 Stop 或修改；重开走 session/message 读取 | P05 真浏览器壳层、H `f82c38c` 真 WKWebView/Run ID、N12 m1-s0 step 15 与真实重启；不把普通关 Tab 等同 App quit | PASS（非 AppKit UAT） |
| HB-UNK-01 未知状态中性展示 | Sessions/Thread 状态投影；无额外 Host 写 | V03/N07 未知 phase/cause 不映射为 completed/idle，未依赖 Core 生成未来枚举 | PASS |
| LIFE-01 跨项目切换结束旧 Embedded 执行 | `App.OpenWorkspace` → 旧 Host/Supervisor/Engine close + 清理 | G02 旧 provider 停、旧状态 interrupted/cancelled；G06 新 project 流和 PTY 也被误停 | 顺序通过；并发 REVISE |
| LIFE-02 应用关闭释放资源 | `App.shutdown` → forwarder/Hub/terminals、Runtime.Close | G02 实际 shutdown 取消 Run、并发 Open/Shutdown 正向回归；非全部 AppKit 退出方式，未声称 daemon detach | PASS（已测 Embedded 范围） |
| HB-RC3-01 绑定/Wire 兼容与可追溯 | Wails bindings / baseline / call-map / allowlist | G02 实际 193 方法、DTO、清单与 Go 直连门禁；新增字段仅 `Session.worktreeError,omitempty`，GetHealth 为登记读取 | PASS |
| HB-RC3-02 配置 schema 身份 | Desktop 对 Core ConfigSchema 读取与 schema 文件同步 | G08 `TestSchemaIdentityWithCore` 确认字节相同 | PASS |
| HB-RC3-03 消息顺序与 origin | Host `MessagePage`、历史注册 `RecentMessages` | H 同一角色序列与 runtime_notice origin；G08 真 Host transcript 及 byte-short 分页，N07 UI 不篡改身份 | PASS（继承＋独立回归） |
| HB-RC3-04 Task result 的读取不等于 ACK | Embedded task delivery、可信 `RecentMessages` 与 `MessagePage` 阅读 | H 证据区分 task_result/历史 runtime_notice 和执行投递 ACK；G02 父提案、真实子执行与交付 | PASS（现有可信 Embedded 语义） |
| HB-RC3-05 Child 无父 launch authority 不普通执行 | 子 UI→action 守卫，`ControlHub(start/retry)` Embedded 前置拒绝，普通 Start Host authority；合法 `StartProposedTask` Embedded | G02 真 proposal child 后拒绝 Hub Start/Retry、无新模型；V03 普通 UI 入口和只读；G08 真普通 Host Start 拒绝、零新增 Run/消息及合法 child Stop | PASS（受审产品路径） |
| HP-P1C · Delete 安全消费者边界 | inspect 与 `DeleteSession` → Host `sessions.delete`，无 Embedded 删除回落 | G08 真撤权、过期 digest 与重删拒绝；V03 target 反序，V07 跨项目旧确认仍调用绑定。未观察到实际错删 | REVISE（SR-04） |
| HP-P1C · Canonical workspace | `workspace.describe` 后保存 canonical root；信任/本地路径系于该根 | G02 alias 重指不漂移，主动 reopen 才到另一项目；不重新审 Core managed lease | PASS（根身份；并发生命周期另判） |
| HP-P1C · Scoped stream/history | `events.subscribeScoped`、`events.history`、Host tracker instance/filter/schema/scope | G02 scoped/resume、撤权终止、required unknown、超 schema 拒绝；V03 旧事件与恢复回归；V07 persistent retry 和重复 durable applied | REVISE（SR-02/03）；CR-16 本身不是阻塞 |
| V12-01 展示 patch 安全 | Host presentation 写与同进程 delegation 互斥 | G02 同进程 race、运行中归档拒绝；不声称新验证 Core 跨进程原子性 | PASS（同进程） |
