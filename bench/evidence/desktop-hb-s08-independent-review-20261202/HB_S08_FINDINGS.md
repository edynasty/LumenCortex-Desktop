# HB-S08 Findings

候选：Desktop `255cba5cc290209cf37c757feecffb7b1b5c0643` × 已接受 Core `9ccc20075de0f07d472e2d250348a4cb66df616c`。以下 Finding 均未修复；没有修复提交或修复后独立 PASS。本轮明示只读生产代码。`Owner` 指发现责任人；整改分支及实施责任由项目 Owner 指定。没有发现 P0；没有证据表明本轮实际发生权限绕过或错误删除。

## HB-D01 · P1 · WS-01 同一项目 reopen 取消在途运行

- Owner：主审。`app.go:116–132`、`internal/backend/runtime.go:143–197`，冻结规则见 `BASELINE.md` 的 WS-01。目标：以真实规范路径打开，持有本地 provider 请求，再经指向同目录的符号链接打开。
- 独立真实 App → Runtime → Embedded 探针：[`11-workspace-negative.log`](logs/11-workspace-negative.log)。返回同一规范路径，但 `activeAfter=0`、持久状态 `interrupted`，原模型请求只有一次。候选的空闲幂等测试只检查不额外创建会话。原基线也有无条件替换的路径（源码对照），不是 Host 迁移新引入；仍违反本轮冻结幂等要求。切换到**不同**项目的 Embedded 停止语义仍正确。
- 根因：OpenWorkspace 每次创建并替换 Engine/Supervisor/Host；App 随后无条件拆掉 Hub 流。最小修复：按实际规范工作区身份区分 reopen 与切换；同一身份保留运行和流；真正切换仍按 LIFE-01 关闭旧资源。重跑本探针并覆盖同路径、别名、别名换目标和项目切换。

## HB-D02 · P1 · Hub 恢复游标跳过仅由事件维护的状态

- Owner：主审。`frontend/src/components/timeline/useHubStream.ts:69–93,158–174`、`useAgentHub.ts:84–156`。发送 steer，投递 opening `c1`，四条连续通知中的第二条 `agent.steer.applied` 丢失，第三条 `tool.end` 带 `c3`，随后关闭重连。相同问题也适用于事件消费失败后再收到更新游标。
- 独立 hook 故障注入：[`10-cursor-negative.log`](logs/10-cursor-negative.log)，实际状态 `{ resumed: 'c3', status: 'queued' }`。只注入丢失投递与返回 DTO，不把它当成真实 Host 集成；独立真实 Host 通知另见 HB-D03。后端 `MarkApplied` 只证明进入 notice，不是 WebView 已应用。
- 根因：发现序号缺口只安排 `GetHubView`；成功就把 `taken` 升为 `applied`。该视图不包含 `steers` 或基于事件维护的输出窗口。最小修复：事件独有状态从已应用位置补历史并实际消费，或从确实覆盖它的权威投影重建；在此前保留可恢复位置。另就 required unknown：后端实测停在边界，但 reset 后从 high-watermark 新开不能作为未知事件语义已消费的证据；若不能完整恢复，明确显示不可用，不能静默宣称已追平。复测缺口、消费/视图失败、迟到旧流及有界重连。

## HB-D03 · P2 · 真实 Host 的已应用 Steer 缺少 UI 关联键

- Owner：主审。Desktop `useAgentHub.ts:88–103`；只读交叉引用 Core `internal/agent/steer.go:107–109` 和 `internal/session/store.go:393–417`。Desktop 在队列中登记 `commandId`，仅用事件中的该字段更新该条；真实持久通知没有它。
- 独立 [`13-steer-host-negative.log`](logs/13-steer-host-negative.log)：受支持的 Embedded Debug 预分流用于确定性暂停；通过 Wails-bound `ControlHub`、`StartHubEvents`、`MessagePage` 驱动，流实际经过 HostClient/Embedded。只发起一次本地 provider 请求，steer 已进入 Host transcript，通知是 durable 且带游标，负载只有 `requestSeq`、`steerSeq`。即使不丢通知，页面也不能用现有代码关联。前端模拟事件自带 `commandId`，其绿例不能证明 Host 投影。
- 最小修复：优先考虑已授权且稳定的身份关联；若现有投影不给出无歧义关联，交 Core 规划者裁决最小有界契约修正，并对后继精确 Core 做定向独立验收。不要从文本、时序或不具契约的字段猜测。此为消费者兼容复现，不重新裁决 Core `9ccc200`，不要求完整 CR-15 目录。

## HB-D04 · P1 · Delete 拒绝后的检查可能覆盖另一删除目标

- Owner：`SafetyBoundaryReview`。`frontend/src/components/worktree/WorktreeCleanupDialog.tsx:104–118`。冻结源码反例：A 删除获通用拒绝 → 启动 A 的检查 → 关闭并打开 B → B 检查先返回 → A 检查后返回。初始 effect 有取消守卫，拒绝分支的 `.then(setInspection, ...)` 没有。B 的对话框展示 A 的文件并用 A 的检查派生 B 的删除选项。Core 的 digest/HEAD 检查继续生效；未观察到错误目标被删除。
- 最小修复：检查结果、错误和可操作选项都绑定该次对话框实例与 session；旧答复不得写入新实例。回归以可控 Promise 反序完成两次检查，确证 B 只展示和提交自身的选项。

## HB-D05 · P1 · 设置草稿用未评审的新 CAS revision 覆盖策略

- Owner：`SafetyBoundaryReview`。`frontend/src/components/extensions/ToolPermissionsPanel.tsx:82–100,137–148`。冻结源码反例：在 r3 草稿禁用 `bash`；离开页面后另一编辑在 r4 禁用 `lsp_rename`；返回加载 r4，草稿仍只含 `bash`；Save 发送 `{disabled:[bash], revision:r4}`。全量替换可以解除后加限制，Host 看见的是有效 r4，无法拒绝。失败后重读再保存同样会重新配对。真实 Host CAS 测试只证明真实旧 token 会被拒，不证明页面绑定正确。
- 最小修复：将 base revision 与 draft 一起保存；首次权威读成功前禁止保存。冲突时保留旧 token，或明确重放用户实际改动/展示变化后再授权替换。以真实 CAS 覆盖此序列，并验证他人禁用项仍在。

## HB-D06 · P2 · Timeline 工作任务的 Stop 丢弃部分结果

- Owner：`SafetyBoundaryReview`。`frontend/src/components/timeline/useAgentHub.ts:251–278`。`cancelWorker` 将 `StopOutcome` 传入只做 `await operation()` 的通用 handler；随后清空提示。若返回 `elsewhere` / `changed` / `unknown` / `truncated`，页面没有说明并非所有目标均获 Stop 请求。Thread Stop 与任务卡已正确消费，不能代替该调用方。此项是冻结 Stop 结果对消费者的实际差异。
- 最小修复：复用 `stopOutcomeNotice`，在 Timeline 操作位置呈现结果，包括窄屏任务详情；不把 `requested` 当作终止。回归覆盖各类结果和独立状态重读。

## HB-D07 · P2 · 收件箱审批后的未知 Start 被说成没有继续

- Owner：`SafetyBoundaryReview`。`frontend/src/components/sessions/useGateApprovals.ts:85–109`。审批已提交，后续 Start 响应及回执读取均丢失。内部返回 `StartOutcomeUnknown`，收件箱只按 `approved=true` 展示“已审批，但运行没有继续”，保留审批时的投影。实际可能已启动。常规审批、后端对账及普通 composer 的正确结果不覆盖此分支。
- 最小修复：分别处理明确拒绝与未知结果；未知时说明可能已启动并读权威会话/运行/工作流，不重发审批或 Start。对两个分支分别断言读回、提示及请求数。
- `SessionIntentReview` 独立确认同一收件箱分支，并核对 `useAgentActions.ts:208–225`：线程审批保留未知错误原文且重读线程，但未走普通 Start 的 workspace state 对账。修订与复核应覆盖两条入口，避免把线程入口等同于收件箱的错误文案。

## HB-D08 · P2 · 已结束的 owned child 仍显示普通重启入口

- Owner：`SafetyBoundaryReview`。`frontend/src/components/app-shell/PageBar.tsx:83–87,116–119`、`frontend/src/components/thread/ThreadOutcome.tsx:93–112`。`HOST_MIGRATION_DEPENDENCY_MATRIX.md` 的 HB-RC3-05 要求移除该入口；页面只按状态提供 Resume/Retry。Core 真实负例正确拒绝、无新 run、无新 transcript，问题是 Desktop 仍发出已知不合法的意图。
- 最小修复：按权威父子身份收起普通重启入口，保留批准的 proposal-start 路径。复测 owned child 和普通根会话两类页面，并保持 Core fail-closed 负例。

## HB-D09 · P1 · Start 接纳期间锁递归可与 workspace writer 死锁

- Owner：`SessionIntentReview`。确定性锁序反例（源码，未注入调度）：`start_intent.go:101–107` 持 `Runtime.mu.RLock` 调用 Host；Core 同步 `prepareRun` / `bindClients`（`supervisor.go:297`、`agent.go:555`）调用 Desktop `providerFactory`，后者通过 `credentialResolver` 再取该读锁（`runtime.go:129–141`）。若 workspace 切换、shutdown 或设置写者在两次读锁之间排队，Go `RWMutex` 阻止递归读，writer 等外层读释放。Start 与 lifecycle 都不返回。正常 SES-02/04 绿例没有该交错。
- 最小修复：保持 Host 生命周期保护，将 provider 的 credential resolver 绑定到不重入该 mutex 的生命周期对象；用 barrier 安排 writer 与 provider 构造的交错，验证 Start/Continue 和关闭能完成。

## HB-D10 · P1 · 打开失败仍切走旧 workspace

- Owner：`SessionIntentReview`，主审实证。`runtime.go:178–197,233–252` 先安装新 Host、关闭旧 Host/Engine，才通过 Host 读工作区行；`app.go:116–132` 出错不重接事件，而页面保留旧 workspace。真实 [`20-workspace-row-negative.log`](logs/20-workspace-row-negative.log)：打开带不可读 SessionRow 的项目返回 `PAYLOAD_TOO_LARGE`，原项目已知会话立刻变为 `NOT_FOUND`。
- 最小修复：候选 Host 的必要状态读取成功后才提交 workspace 切换；失败只释放候选资源。回归同时验证旧会话、运行、事件资源仍属原项目。

## HB-D11 · P1 · Composer 创建报错，但不可读会话已写入并阻塞 State

- Owner：`SessionIntentReview`，主审实证。真实 composer 使用 `CreateSessionWithRuntime`（`useAgentActions.ts:148`），该绑定先通过 `worktree.go:38–55` / `context.go:81–113` 创建，再把 Host `GetSession` 结果当创建结果。真实 [`20-workspace-row-negative.log`](logs/20-workspace-row-negative.log)：4 MiB 文本导致创建答复 `PAYLOAD_TOO_LARGE`，随后 `GetState` 因首行超过页预算也报错。用户未获 ID，再次提交还可能创建重复记录。不是要求本轮解决所有历史超限导入行。
- 最小修复：写入前拒绝不能表示的 composer 输入并显示边界；已经提交而后续读失败时保留创建身份和已写事实，不能让用户按失败重建。针对最大可接受输入和写后读失败复核。

## HB-D12 · P2 · 别名改指后，Desktop 本地 checkout 与 Host 项目分离

- Owner：`SessionIntentReview`，主审实证。`runtime.go:185` 保存输入路径 `abs`，但 `GetState` 返回 Core 规范目录；`files.go:188–205` 的本地会话分支用 `WorkspacePath`。真实 [`20-workspace-row-negative.log`](logs/20-workspace-row-negative.log) 打开 alias→A 后改指 B，Host 保持 A、本地会话 checkout 却解析到 B。此为 `SessionTerminalStart`（`app_inspector.go:74–83`）的目录选择边界；探针不启动 shell。
- 最小修复：Desktop 本地操作也绑定已打开项目的权威规范路径，保留只有再次主动打开 alias 才切到新目标的行为。复核结合同项目 reopen，不仅测会话和权限 Host 读。

## HB-D13 · P2 · 短而未完的 Session live page 被当作删除证明

- Owner：`SessionIntentReview`。源码反例：`runtime.go:255–260` 返回 `SessionsMore`；Host 可以因编码预算而少于 100 行时截页。`useAllSessions.ts:81–86` 未传此旗标，`sessions-model.ts:48–54` 仅按行数判完整。曾在 live 页、仍在已取全量分页中的旧会话，会在新的 byte-short live 页中被当成已删除，用户找不到会话。
- 最小修复：合并使用真实 completeness 与最老可见行边界；测试使会话落在 byte-short live 页之后而仍在历史分页中，确保不被移除。

## HB-D14 · P2 · Timeline Retry 不保留原 Host Start 的执行上限

- Owner：`SessionIntentReview`。源码反例：`start_intent.go:147–150` 正常把用户限制传给 Host。Timeline 的 `AgentDetail.tsx:105` → `ControlHub("retry")` 是单独登记的 Embedded 路径；接受 Core 的 `host/intent.go:43–65` 将上限放在 `HostIntentLimits`，`runtime/host_intent.go:78–84` 收紧执行循环；`runtime/supervisor.go:319–327` 清掉 Host start 后保存 retry options，`runtime/hub_control.go:595–615` 仅复用这些 options。原先 `maxSteps=1` 或 per-step tool cap 的运行，Retry 无对应限制而使用默认。原 Start 没丢参数，不代表后续 Retry 能保留。
- 最小修复：在受信 retry 路径保留已经生效的限制，或明确拒绝无法忠实重试的动作；不重发原命令。若涉及 Core 合同，交规划者裁决。复核限定时间的本地 scripted provider，断言重试实际步数/单步工具数未扩张。

## HB-D15 · P2 · All Sessions 最后一页跨显示上限时漏报截断

- Owner：`SessionIntentReview`。源码反例：`useAllSessions.ts:60–67`，byte-short 分页累计 4,990，最后一页 20 行且无下一 token。显示 slice 5,000，但 `capped: more` 为 false，静默少 10 行。属于完整分页裁决，不要求取消产品 5,000 条上限。
- 最小修复：按是否实际丢行或有下一页判截断；复核恰好 5,000、最后一页跨过 5,000、有下一 token 三种边界。

## 非阻塞记录

- `git diff --check` 对固定候选报 `docs/desktop-2.0/REVIEW_LEDGER.md:619` EOF 空行（P3 文档卫生，不影响裁决）；原退出码保留。§4.15 的“temperature 由 Core 拒绝”措辞应为普通 Host Start 在 Desktop mapping 中调用前拒绝，Debug 是登记的独立路径。均未改候选。
- Core V12-01 跨进程原子写、其他 V12 后置处置、CR-03/04/05/07/10/11/12/13/14/15 完整投影或 daemon 能力不因本轮升级成阻塞。HB-D03 是一个真实已迁移事件的消费者差异，而不是放开完整目录的要求。
