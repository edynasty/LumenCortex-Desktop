# SR-01～SR-09 独立复验

候选 `561458e` × Core `9ccc2007`。`G02`/`V03`/`P05`/`G08` 为独立定向测试，`G06`/`V07` 为独立补充探针；见 [验证清单](VALIDATION_RESULTS.md)。生产源码未改；下表为复验状态，不是已修承诺。

| 项目 | 裁决 | 已验证的修复 | 仍开放的边界 |
|---|---|---|---|
| SR-01 Workspace（P1） | PARTIALLY_FIXED | `runtime.go:271–298` 写锁下再次核对 ActiveRuns；普通和 Debug Start、proposal start、Hub start 的准入受读锁保护；`G02` 复跑 Start 先/切换先、同目录持有 Run、Open/Close、App shutdown、alias retarget、D4-1。 | `R2-SOL-01`：新 generation 发布与 App 清理未共同保护 Hub/PTY 注册。 |
| SR-02 Hub（P1） | PARTIALLY_FIXED | `G02` 真 Host 验证替换失败保留旧流、换流编号、gap 与 required unknown；`V03` 初次失败后成功、短时退避、WorkerMessages 页二失败保留页一及其游标、尾部补读/reset、原 Sol gap/恢复用例。 | `R2-SOL-02`：持续拒绝仍无次数边界。`R2-SOL-03`：历史和流的交叉重放会二次改变应用侧 Steer 状态。 |
| SR-03 Steer（P2） | PARTIALLY_FIXED | 在途命令按 session 捕获早到 applied 和失流代次，`V03` 验证早/晚顺序、会话隔离、切换与正常新请求；无按时间/正文猜 applied 或自动重发。 | `R2-SOL-03`：同一旧事件重复进入处理器时仍会影响新命令；这不是 Core 缺 commandId 的必然结果。精确配对仍是 `DT04-CR-16`。 |
| SR-04 Delete（P2） | PARTIALLY_FIXED | `V03` 验证晚到检查/拒绝、同 Session 的 Remove/Delete 切换、关窗后已提交删除通知同项目父级、拒绝/新对话框隔离。Host 的 `delete` 权限/清理拒绝保持。 | `R2-SOL-04`：切换 active Workspace 时 parent 保留原 target，组件的实际 key 不变；未证明同 Session 的 checkout 换绑后必须重新检查。无错误磁盘删除实证。 |
| SR-05 Approval / Start（P2） | FIX_CONFIRMED | `workflow-gate.ts:61–83` 独立表示 approval commit、Start accepted 及失败中的 unknown；UI refresh 异常不阻断 Start。`useGateApprovals.ts:107–137` unknown 时读 summary 与 state、无自动重发；正常成功不读 state 抢走 `is-leaving`。`G02` 真 Host 审批和原 ID Receipt，`V03` 失败分支，`P05` 两个 viewport 的真实浏览器壳层；Neon 真 WKWebView `m2-a3` 补正向证据。 | Chromium 不是原生 IPC；不扩大为系统焦点 UAT。 |
| SR-06 Worktree 创建（P1） | FIX_CONFIRMED | `worktree.go:77–117` 先做 Git/ref 预检；写成后即使 attach/回读失败也返回真实 ID 和 `worktreeError`。`G02` 原 Sol 真实 App 负例及 preflight/attach+回读；`G06` 无测试错误注入的真实临时 Git provision 失败：1 持久行、真实 ID、0 模型；`V03` 前端进已创建线程且不自动在 local 启动。 | 不承诺跨独立显式创建调用的去重；修复的是错误地报告未创建及因此重建。 |
| SR-07 分页（P2） | PARTIALLY_FIXED | `V03` 原 Sol 三个分页反例、迟到旧页 tombstone、4999/5000/5001、短页 token、加载失败保留旧缓存、workspace 切换；5000 cap 移到与 live 合并后。 | `R2-SOL-05`：live 合并绕过墓碑；工作区不变时 `deletedAt` 不淘汰（静态确认，未测量内存）。 |
| SR-08 Retry（P2） | FIX_CONFIRMED | `hub.go:116–132` 顶层 Retry 在 command 写入前拒绝，无新 Run；`G02` + `V03`，ZH/EN 明确提示新回合、当前配置、手动动作；不将当前 maxSteps、maxToolCallsPerStep、maxTokens、denylist 当作原值。`DT04-CR-17`、§4.21 和 allowlist hook 注释补齐，`HBS08-NEON-R-F01` 关闭。 | 忠实 Retry 不提供；新回合不是原限制的重放，不以两次配置数值相同为通过条件。 |
| SR-09 Child（P2） | FIX_CONFIRMED（受审路径） | `PageBar`/`ThreadOutcome`/`AgentDetail` 入口守卫、`ThreadComposer` 只读、`useAgentActions` 阻断普通 Start/Continue/Retry/Review；真实 proposal child 的 `ControlHub(start/retry)` 在调用 supervisor 前结构化拒绝，父级 StartProposedTask 可运行，拒绝后 child 请求数不增加（G02/V03）。G08 真普通 Host Start 拒绝且零新增 Run/消息，合法 child Stop 及只读保留。 | 此处不是任意未来 delegations 或扩展 Debug 执行路径总验收。 |

## 可复现开放项（Owner：Sol；当前仅授权只读，fix commit/green：未有）

### R2-SOL-01 · P1 · 新 owner 资源被收尾清理

`app.go:143–174`、`app_hub.go:66–114`、`app_inspector.go:44–105`。Runtime 先发布 B；Hub/PTY 注册不取 App 的 lifecycle gate；收尾用 window-global `stopHubStream` / `CloseAll`。在仓内现有 post-open hook 处暂停后走真实绑定，确认 B 已发布且 B 的 Hub/PTY 注册成功；放行后两者失效。`TestSolR2_NewOwnerResourcesSurviveOldCleanup`，`G06 rc=1`，无需真实模型。最小回签条件：对资源注册和切换收尾建立同一 owner 语义；交错中 A 必释放、B 必存活；同时保留同根重开和 shutdown 测试。

### R2-SOL-02 · P1 · 订阅恢复只有等待上限，没有尝试上限

`useHubStream.ts:119–136,221–254`、`useAgentHub.ts:247–281`。长期失败仍登记下一次 `reconnect`，每次成功的视图轮询又可启动，未定义自动预算耗尽状态。`V07` 假时钟两段推进后订阅计数由 1 到 2，卸载后稳定；该计数不代表真实频率，无限尝试由状态转移证实。回签：自动重连有有限预算，耗尽后的读侧降级与显式恢复可用；一次失败后能恢复、成功后重置预算、同一时刻只有一个有效流。

### R2-SOL-03 · P2 · 历史/实时重放同一事件仍污染新 Steer

`useAgentHub.ts:132–154,214–239`、`useHubStream.ts:114–151,259–262`。历史先补到 durable `c2`，旧 Steer 正确变 unknown；新 Steer 显示 queued；迟到的 live notice 携带完全相同的事件 ID/cursor，旧事件再增加该 session 未识别 applied 代次，新 Steer 错变 unknown。`V07` 期望 `[unknown, queued]`、得到 `[unknown, unknown]`。回签：同一 durable 事件跨读路幂等，不能按事件到达先后猜 command 身份。

### R2-SOL-04 · P2 · 当前 Workspace 已变，旧确认仍可发请求

`App.tsx:63–87`、`WorkspaceView.tsx:94,227–228`、`WorktreeCleanupDialog.tsx:58–95,108–123`。组件 `effectiveWorkspace` 优先采用旧 target 的 workspace；当 active Workspace 从 A 切 B 而 target 未换，旧 inspection 和按钮不清空，点击仍调用 `deleteSession(s1, …)`。`V07` 仅证明请求被调度；真实 Host 校验未绕过，未观察到错误删除。回签：active workspace 与目标不一致时不可交互，重新确认使用有效的 session/checkout 身份；保留同项目已提交结果的父级清理。

### R2-SOL-05 · P2 · 墓碑只保护了分页，未保护 live 投影

`useAllSessions.ts:54–63,84–94,108–128`、`useSessionMaintenanceActions.ts:59–75`：删除成功到 `bridge.state()` 返回之间，`forget` 只改 fetched；旧 live row 仍被合并，回读失败时可继续显示。`V07` 期望 `[]`、实际 `[deleted]`。回签：删成后同时隔离旧页和旧 live 投影，为墓碑设可证明的安全淘汰边界，覆盖 state 回读失败、切换与分页 cap。
