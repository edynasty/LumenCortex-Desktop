# Approval / Start / Session projection

**正常及已知拒绝主路径：** G02 真 Embedded Gate 校验 basis；审批成功、Start accepted 与 Start 拒绝/unknown 并不合并；Start 与 Receipt 不换 command ID，typed credential_missing / invalid_configuration / retired_configuration 保留，拒绝不凭 raw error 推 Reason。并发 writer/provider 构造和真实子进程重启/继续通过。V03 执行拒绝、独立 summary 回读、A→B→A 的动作回调和子 Review 的无写/保留草稿用例；P05 Chromium 1440/560 审批与收件箱，替代 Wails transport。

**R3-SOL-02 · P1：** `useSessionRuntimeState.ts:54–75` 初始 hydrate 用 Promise.all，B 的 messagePage 失败则保留 A 状态并依靠 dataSessionId 隐藏。`refreshCurrent:110–133` 可只应用 B 的 workflow 成功分片就把整个 packet 的 dataSessionId 标成 B；`235–244` 随即显示 A 的 messages。V07 独立实测：B 的 WorkflowSummary 正确、messagePage 持续拒绝，但 A-only transcript 仍返回给 B 渲染入口。作用为本地跨线程错显，未测试或声称远程外泄。必须按 Workspace/selection epoch 给分片提交归属，保留独立成功分片而不公开旧分片；不是回退为 Promise.all 才能通过。

**其它源码边界：** `useAgentActions` 对明确的 approval 成功/拒绝提示用 selection epoch；其 workspace 回读只判路径、`refreshCurrent` 与 runtime-event follow-up 只判 session ID，故不可拿动作函数隔离测试覆盖任意 A→B→A 的旧分片。`useGateApprovals` 以当前集合是否有同 ID 守卫，不证明同 ID 跨 workspace 同一性。未观察到不受授权的真实 follow-up Start 或数据写入。

**Review 草稿：** 同子线程，guard 拒绝后 Continue=0、草稿保留并提示；同根正常接纳才清空，失败保留。源码上 `WorkspaceRouteContent.tsx:94–105` 未按 thread key 重新挂载 Changes route，`ReviewWorkspace.tsx:46–48,228–236` 换 session 只清提示且异步回执不核对提交 owner。相邻 Changes 视图可沿用旧稿/提示，或 A 成功清掉当前新稿；列作 R3-SOL-O1 源码观察，未当作已证明跨线程发送。修复时应同时保护 draft 与 receipt，以语义选择隔离/按线程保存，不盲清用户草稿。

**Sessions/Stop/Retry：** 状态与权限冻结用例通过；Stop requested 不作已结束，替代 Run 不被误停。忠实限额的 Hub Retry 不提供，用户由显式新回合按当前配置恢复（DT04-CR-17），不得把两者混称重试原限额。列表数字边界通过，已删行独立反例与来源详见 [Delete & Worktree](DELETE_AND_WORKTREE_REVALIDATION.md)。
