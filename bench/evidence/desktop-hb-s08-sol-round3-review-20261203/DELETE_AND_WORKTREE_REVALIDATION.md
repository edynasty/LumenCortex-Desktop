# Delete、投影与 Worktree identity

- **R2-SOL-04 原探针通过：** React 已观察到 workspace=B，即使保有 A target 也不渲染旧确认、不调用 Delete。相同 session ID 的 UI 负例通过；G06 真 Host 撤权和 stale-discard/重复删除则在独立 App 边界通过。未用 UI 替身推断真实 Host 授权。
- **R3-SOL-07 / 仍开放：** `WorkspaceOverlays.tsx:44–51` 不传 active generation；`WorkspaceView.tsx:230–231`、`useWorkspacePages.tsx` 不写 target generation/checkout。`WorktreeCleanupDialog.tsx:126,153–191` 保存检查 path 但确认不比较该 path，Delete/Remove 只传 session 与 cleanup。`app.go:247–248` / `internal/backend/worktree.go:269–284` 在调用到达时选当前 Host；不是同所示检查绑定的 Host。源码交错：Runtime 先发布 B，App Open 尚未回给 UI，UI 仍为 A，旧确认可路由 B；相同 session ID 时不能依赖 NotFound。另，若同会话换 checkout，默认清理无 inspected path 身份。Core 仍检查其收到的真实 scope、lease 和 discard digest；本轮不声称实测误删、绕过 Core grant 或读到了用户文件。回签需穿透实际调用链，证明不对 B 发变更、同路径代次也不可复用，既保留同项目已提交回执通知，也保持 discard 的权威安全检查。
- **C2：** V03 证实 cleanup 的旧 A state 响应不能覆盖 A→B→A 新状态，失败仍即时 prune。跨 workspace 成功回执通过 `WorkspaceView.tsx:112–114` 更新 A 的 Sessions tombstone；这个分支不调用 maintenance 对原 owner 的 pause-plan 清理，且没有生产级相同 ID 的真正跨窗口删除回执试验。
- **R2-SOL-05 原例通过但仍开放（R3-SOL-06）：** live/fetched 都受墓碑约束。V07 两个反例：①一次 optimistic prune 将 `absentFromLive` 锁定 true；迟到旧 live 回来不恢复 false，新的完整空页触发过早淘汰并显示已删行；②达到 2000 容量后无条件 FIFO 删除最旧条目，即使 stale live 仍含该行。按 workspace 最多 16 桶也有无条件淘汰，未另做运行反例。要求有界内存与无复现并存：容量压力可作废不可信 projection/read 并重建，不能丢防护却继续展示旧数据。4999/5000/5001、短页 token、partial 失败保留、正常删除与分页交错由 V03 验证，不能补掉这两条失败。

## Worktree create

`workspacePin` 固定 generation/root/Engine/Host，preflight 针对旧根，create/attach 写前检查 generation，attach 至 row readback 在同一读锁段。G02 真临时 Git：切换先于 create 则 A/B 零新行；切换在 create 后而 attach 前则保留 A 真 ID 与 WorktreeError、B 零写；attach 并发与回读失败保真身份原探针通过。attach interleaving 的既有测试未用写锁等待屏障证明每次均有重叠，锁序由源码补充；没有捏造 E1 的旧候选 RED。裸库与 `-` 是实际挂载成功；`--detach` 走写前拒绝，其他以 `-` 开头的参数由同一源代码谓词拒绝，未声称独立执行过 `-f`。无模型、无用户工作树写入。
