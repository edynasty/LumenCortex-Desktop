# 原 Sol / Neon 21 项复核账本

候选 `d532569` / 冻结 Core `9ccc200`。`FIX_CONFIRMED` 只裁决原 Finding 的边界，不代表所在专项无其他缺陷。`PARTIALLY_FIXED` 表示已验证收敛、仍有反例或缺口；`BLOCKED_BY_CORE` 仅表示精确关联缺少 Core 契约，不撤销既有 Core 接受。新条目及回签要求见下。发布物不包含生产修复，修复 SHA 不适用；Owner 指定后续实施者为 Opus。

| 原项 | 裁决 | 旧红 → 候选证据、残留 |
|---|---|---|
| HB-D01 (P1) | PARTIALLY_FIXED | 旧 Sol `11`；同目录/别名保留原 Run ID 的原探针转绿 `14`；`06` 真 Host/终端及 D4-1 顺序用例绿。Debug 重建分支非原子，见 SR-01。 |
| HB-D02 (P1) | PARTIALLY_FIXED | 旧 `10` 丢 `c2` 却续 `c3`；同探针在 `19` 转绿，候选回归重放已应用前缀，再应用事件；未知 required 终止由真实 Host 测试验证。`26` 起流拒绝永久停流；尾部 notice 丢失不因读取视图恢复流内状态。见 SR-02。 |
| HB-D03 (P2) | BLOCKED_BY_CORE | 旧 `13` 和本轮 `14` 两次实际 durable applied 的 payload 无 `commandId`，消息已持久化且模型一次；命令结果亦无稳定配对键。`DT04-CR-16` 是最小契约，勿猜顺序或时间。Desktop 现有 queued 行可降 unknown，但早到通知仍错报 queued，另见 SR-03。 |
| HB-D04 (P1) | PARTIALLY_FIXED | 原 A→B 晚到 inspection 的反序用例在 `24` 通过；Dialog generation 只按 `sessionId`，未将项目、操作模式与 checkout 身份纳入请求/状态。Host 的拒绝保护仍在；本轮未观察到错误删除。见 SR-04。 |
| HB-D05 (P1) | FIX_CONFIRMED | 原 r3/r4 以新 token 配旧完整草稿的路径关闭。`ToolPermissionsPanel.tsx:85–91,112–119,174–190` 保存自己的 revision，rebase 只重放从旧 base 到草稿的用户增删；r4 的 `lsp_rename` 不被解除，拒绝后重读而不自动写，用户再次 Save。`24` 覆盖返回面板/冲突重读/首次未加载；`06` 真实 Host CAS、权限拒绝不走旧写入。两段证据不同，未冒充单条端到端并发测试。 |
| HB-D06 (P2) | FIX_CONFIRMED | Timeline `cancelWorker` 消费 `stopOutcomeNotice`，`TaskDetail` 渲染；另外两个消费者为线程工具栏与线程任务卡。`24` 各类别与窄详情组件；`06` 真实子树停止及状态重读。requested 不等于终止。 |
| HB-D07 (P2) | PARTIALLY_FIXED | 旧收件箱不确定被写成未继续；`24` 支持 unknown 文案及线程读回，两入口无自动重发。收件箱 unknown 只主动读 workflow summary，不主动读 workspace/session/run；线程审批后的 UI 回读可在发 Start 前失败，见 SR-05。 |
| HB-D08 (P2) | PARTIALLY_FIXED | `PageBar` / `ThreadOutcome` 对 parent ID 或 child kind 删除普通入口；`24` 根与 child 对照。Timeline 明确保留 child Hub Retry，且 composer 仍可发普通 Continue；Core fail-closed，不是权限绕过。见 SR-09。 |
| HB-D09 (P1) | FIX_CONFIRMED | 旧源码递归 `RWMutex` 读锁反例；`runtime.go:143–165` 的 resolver 只读初始化后不变的引用，普通 Host Start 全程持 `RLock`，Close/swap 等 writer，因此 provider 不重复入锁。`06` 并发 real Host 回归（200ms 驱动等待，非调度屏障），`05` race 通过。另有不同的 debug rebuild 语义竞争 SR-01。 |
| HB-D10 (P1) | FIX_CONFIRMED | 候选 Host 首屏先读，失败只关候选，不发布指针与 generation；App 错误时不拆前端资源。旧 `20` 失败，`06` `TestHBS08R_FailedOpenKeepsTheOpenProject` 真实不可读候选证明旧 Run、订阅和项目继续；原联合探针 `14` 同时被超长输入提前拒绝，不能独自证明 failed-open 分支。 |
| HB-D11 (P1) | PARTIALLY_FIXED | 原 `20` 4 MiB 先写后报错；`14` 转绿，`06` 验证预算边界、超量零行及写成后回读失败仍返回身份。Worktree 路径在写入后配置工作树失败仍返回无 ID，见 SR-06。 |
| HB-D12 (P2) | FIX_CONFIRMED | 原 `20` alias 改指后 checkout 跟随；同一探针在 `14` 绿。`runtime.go:267` 存的是 Host `workspace.describe` 规范根，`06` 证明本地路径消费者及 Host 隔离。 |
| HB-D13 (P2) | PARTIALLY_FIXED | `sessionsMore` 传入 `mergeSessions`，byte-short 场景在 `24` 通过。但分页完成可覆盖 `forget`，`26` 复活已删除历史行，不可把旧页显示成最新完整列表，见 SR-07。 |
| HB-D14 (P2) | PARTIALLY_FIXED | `hub.go:113–124` 根 Hub Retry 预拒，`06` 证实此路径无新 Run；`24` 有可发现的对话链接。对话 Retry 是用当前设置的新 Continue，不继承原 Run 的 limits，现有文案却保证保留。见 SR-08。 |
| HB-D15 (P2) | PARTIALLY_FIXED | `24` 最后一页恰好 5000 / 跨界 / 仍有 token 均绿。`useAllSessions.ts:75,91–105` 在合并 live 前裁剪；`26` 真实 hook 可返回 5001、`capped=false`。见 SR-07。 |
| NEON-F01 (P1) | FIX_CONFIRMED | Neon `05` 旧三类 `INTERNAL` 丢原因；`06` 真 Core 对 Start/Continue 三类各自保留结构化 Reason，零模型调用；原答不存在不造 Reason。Receipt 同 namespace/ID；只比较错误身份，Reason 从类型化 Details 解码，不从 Message 推断。`06` 丢答回归包含已接纳与未到达分支。 |
| NEON-F02 (P1) | PARTIALLY_FIXED | 原别名 retarget 与同目录终端误杀的实测有修订；规范根、同目录终端、实际 Run/Stream 保留由 `06/14` 支持。App 生命周期收尾仍不与 Runtime 串行；同项目 debug 分支另有 SR-01。 |
| NEON-F03 (P2) | FIX_CONFIRMED | 与 HB-D06 同根；`24` 各类 Stop 和 `TaskDetail`；`06` 未授权保持真实运行。 |
| NEON-F04 (P2) | FIX_CONFIRMED | 三项独立补证：`06` receipt 绿，`25` home 5/5（合计 21），`23` 实际 Wails/Core TAB-01 2/2 同 Run ID → completed → 完整历史。Opus 260/260 只算复核其原始记录，未冒充独立全套重跑。 |
| NEON-F05 (P3) | FIX_CONFIRMED | `11` 生成结果 byte-identical、三份 193 个唯一名称；`06` 仓内实际 Go AST/allowlist/DTO 门禁；GetHealth 是已登记 Embedded storage read，不冒称 Host 迁移。`RUN_HELD` 归档映射及温度拒绝的归因已更正。 |
| NEON-F06 (P3) | PARTIALLY_FIXED | 可用事件 schema 上限 fail-closed；Hub view 读失败退避恢复；AST 盲区说明且检查 production seams。不透传历史 envelope 的 instance/filter/schema（游标服务器绑定仍有效）；起流失败、前端末尾丢 notice 与 worker 消息页局部游标见 SR-02。HP-P4 能力缓存正式后置，不升门禁。 |

合计：9 `FIX_CONFIRMED`、11 `PARTIALLY_FIXED`、1 `BLOCKED_BY_CORE`（仅精确关联），另有 9 项本轮新增记录。

## 当前阻塞及最小回签证据

- **SR-01 · NEW_FINDING · P1 · Workspace 生命周期。** `runtime.go:222–230,235–278` 先读空闲，构建候选时仍允许旧 Host Start，取得 `r.mu` 后不再复查即撤旧 supervisor。一个在空闲检查与 swap 之间接纳的同项目 Run 会被 debug reopen 取消。`app.go:63–89,116–139` 的资源换代不在 Runtime `lifecycle` 内，且比较用两次独立读；并发 Open/Close 不能证明 App terminal/Hub/event forwarder 和发布状态始终属于同一换代。确定性代码交错，非 race detector 告警。修复验收：同项目替换在接纳门上原子复查，隔离夹具按屏障排列 Start/Open/Close，断言在途 Run、Host、Hub、终端及最终 App owner，不仅比较路径。
- **SR-02 · NEW_FINDING · P1 · Hub 恢复。** `useHubStream.ts:211–235` `.catch` 只报错，不设 `reconnect`；首次起流失败后视图继续读，但 `started` 已为真，故不再开流，`26` 期望两次实际一次。重放替换失败更严重：后端 `app_hub.go:63` 已停旧流，前端既不重试也不清 live。`useAgentHub.ts:193–200` 末尾 notice 丢失时周期读 HubView 不能填回流独有状态；`212–228` WorkerMessage 分页先更新 effect 的 cursor，下一页失败丢掉局部 `recent`，恢复会从前移游标读。回签：有界起流恢复、已应用前缀只在完整消费后提交，验证尾部丢失和分页失败。
- **SR-03 · NEW_FINDING · P2 · Steer 保守显示竞态。** `useAgentHub.ts:118–135,277–283` unknown 只更新已经存在的行。逐次执行：发送命令、收到无 ID `applied`、再收到 accepted 答复，结果是 queued（`26`）。这是 Desktop 可修，与 `DT04-CR-16` 精确关联分开；回签须包含早/晚到、跨 session 与新提交不继承旧 unknown，仍不允许自动重发或推断 applied。
- **SR-04 · NEW_FINDING · P2 · 删除目标隔离不足。** `WorktreeCleanupDialog.tsx:12,56–76,89–129` 代次 guard 对 A/B 不同 ID 有效；同一 session 的 Remove / Delete 更换不重开代次，旧拒绝或完成仍可进新视图。目标数据没有 workspace/checkout，`WorkspaceOverlays.tsx:40–45` 也不绑定。关闭对话框使成功回调也被丢弃，已完成删除不通知父级清理 tab 或更新列表。Core HEAD/digest 守卫不等于 UI 身份证明。源级反例；无错误删除实证。回签：迟到视图更新按身份隔离，同工作区已提交的删除仍由适当 owner 发布一次。
- **SR-05 · NEW_FINDING · P2 · Approve 与 Start 状态不完整。** `workflow-gate.ts:42–46` 等待 `onApproved`，线程的 `useAgentActions.ts:213–216` 在 callback `await refreshCurrent`，若刷新拒绝，审批已持久但 Start 根本未调用；通用 catch 与审批失败同路。收件箱 `useGateApprovals.ts:101–109` unknown 分支主动重读仅 workflow，仍依赖可能丢掉的外层通知才更新 run/session。回签需对审批拒绝、批准后 Start 拒绝/接纳/未知和批准后的读失败分别断言调用次数、提示与权威状态读取。
- **SR-06 · NEW_FINDING · P1 · Worktree composer 写成后失败丢 ID。** `worktree.go:31–55` 先提交会话，再 AttachWorktree；即使本地项目无可用 Git HEAD，返回错误/空行，重试可产生重复会话。候选尺寸门和 `createdRow` 只解决旧 readback 问题，不覆盖 attach。证据见 `27`。回签：可预判输入拒绝时零副作用，已提交则按持久事实返回身份和明确 provision 状态，不重复创建；保持同一项目 owner。
- **SR-07 · NEW_FINDING · P2 · 已删除分页行复活及显示上限。** `useAllSessions.ts:61–75,89–105` 的累积页不受 `forget` 影响；旧页完成覆盖已有 cache，新行合并后也无最终 cap。`26` 同时复现历史 ID 回来与 5001/uncapped；reload 中间失败保留先前缓存并标记 stale 绿。回签：等待中的页与确认删除交错、合并后有界、新旧 workspace 独立。
- **SR-08 · NEW_FINDING · P2 · Retry 的恢复动作与保证不符。** 根 Hub 预拒有效；`AgentDetail.tsx:105–109` 只打开对话，`useAgentActions.ts:234–245` 读当前 `getAgentConfig()`，`useConversation.ts:102–103` / `agent-config.ts:20–22` 使用当下 maxSteps 及固定工具限。原 Start 使用 `maxSteps=1` 后改设置，或曾用不同 tool cap，即不可能由该路径证明约束继承；非前端测试能补出的契约。最小回签：限制内真实逐步重试；在无法保留时拒绝忠实 Retry，另提供明确标作新一轮的继续操作，不声称继承原限。
- **SR-09 · NEW_FINDING · P2 · 已结束 child 仍可发无 authority 的 Retry。** `AgentDetail.tsx:105–110` 明确给 child 发 Hub retry，`hub.go:113–129` 只拒绝根而放行 child 调用。冻结 Core `runtime/hub_control.go:595–613,717–723` 丢弃原 admission，`internal/session/run_posture.go:123–131` 对既有 child 继续 fail-closed；无 `lastRuns` 也显式拒绝。`useAgentActions.ts:124–137` 已有对话的普通 Continue 也不查 child 身份。源级反例回签：从所有普通入口不生成已知拒绝的 child 意图；根及合法父任务 proposal-start 仍能运行。

非阻塞观察：Timeline Stop 提示未绑定被停止 worker（切到别的 TaskDetail 可能显示上一任务提示）；同一 Debug 配置来源文件内容变化未触发重建（当前仅比较 source）。不单独扩大本门禁；优先度低于上述可复现状态/生命周期缺陷。
