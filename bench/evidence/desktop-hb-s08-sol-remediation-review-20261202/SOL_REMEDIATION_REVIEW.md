# Desktop HB-S08 — Sol 整改独立工程复审

**`HB_S08_SOL_REMEDIATION_REVISE_REQUIRED`** — `d532569` 尚不具备重新申请 Desktop HB-S08 独立消费者验收的条件。回归绿不能抵消真实消费者反例。

被审 Desktop `d532569eb19ff530e9d13af68ff0b1bf2ba48787`（tree `65c1da3c8a174faaa04a51d123fb30ebd0c45106`）。失败基线 `255cba5cc290209cf37c757feecffb7b1b5c0643`；线性链为 `7c6e637`（Backend）→ `72f41e9`（Frontend）→ `953fb88`（记录）→ `d532569`（D4-1 follow-up）。冻结 Core `9ccc20075de0f07d472e2d250348a4cb66df616c` / tree `e593758203bd14fa50c567178dd4fd956f8f8f9b`，沿用 `HB_S08_CORE_CONSUMER_INDEPENDENT_PASS`。

仅在 `review/desktop-2.0-hb-s08-sol-remediation` 独立工作树交付审查证据。Sol 原始审查固定为 `ddd2fc1`，Neon 原始审查固定为 `15004cb`。整改候选远端分支实查与冻结 SHA 一致；证据以实际源码、独立执行和经哈希核对的实施者记录分层。不修改生产代码或 Core。

## 裁决依据

- **Workspace owner**：普通 alias reopen 和失败新开已收敛。D4-1 的顺序回归通过，但同项目调试重建的空闲检查与新 Start 接纳未原子化；App 收尾也不与 Runtime Open/Close 串行（SR-01，源码交错）。
- **创建结果**：原 4 MiB 写后报错已关闭；但真实 `CreateSessionWithRuntime(..., "worktree", "HEAD")` 的工作树配置失败仍返回空 ID，同时会话已持久化（SR-06，0 模型请求，`27`）。
- **事件与列表**：独立 hook 注入的 5 项中，1 项通过、4 项反例成立：起流失败后不重新连接、Steer 在命令回执前已应用仍显示 queued、确认删除后分页旧行复活、合并 live 后显示 5001 且无截断提示（`26`）。Steer 的**精确**身份缺口另由冻结 Core 的真实 durable 通知证明，`DT04-CR-16` 不解除 Desktop 修复要求。
- **执行恢复**：根 Hub Retry 已拒绝；对话 Retry 读取当前参数而非继承旧上限，当前文案承诺过强。普通 child 重启仍有 Timeline / composer 入口，审批后状态与清理对话框也有剩余边界缺口。

## 取证与回签

- [21 项逐项账本及新 Finding](FINDING_REVALIDATION.md)；[并发与资源](RACE_AND_LIFECYCLE_VALIDATION.md)；[冻结场景](SCENARIO_REVALIDATION.md)；[原始验证结果](VALIDATION_RESULTS.md)。`NEW_FINDING` 表示本轮新增记录，并非一律由整改引入；原报告不改写。
- 独立执行：Go vet/build/test、App/backend race、Host 定向 66 PASS + 1 设计 SKIP、Vitest 1435/1435、定向 Chromium Playwright 21/21、打包 WKWebView TAB-01 2/2。Opus 的完整 Playwright 260/260 和其他打包组只复核其原始归档；974 项哈希全匹配，不等于逐项红证据齐全。
- 本裁决由 GPT-6.2 Sol 独立签署，未参与生产整改；四个只读源码切片由运行元数据为 `local-anthropic/combo/claude-opus-5-5:high` 的 reviewer 辅助，未运行验证、不签本裁决，采用的结论由主审据冻结源码与实际记录复核。
- 下一步：由 Opus 在 Desktop 后继候选收敛账本中的消费者阻塞，先重跑 `26`/`27` 与新 lifecycle/恢复定向回归，再申请独立复核；精确 Steer 关联和任何忠实 Retry 的 Core 契约另由规划者决定。不签最终 Desktop HB-S08，不授权 HP-P2，不合并 main、不改版本或 Tag。无 TB2 / 评测模型请求。
