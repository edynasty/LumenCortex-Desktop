# Round 5 独立审核交接 · Opus / Neon

审核对象：分支 `feat/desktop-2.0-hb-s08-remediation-r5-sol`；Desktop 源码 `975a1a511c2420198286374a3168296fa3e19a2b`，Tree `094a7f7ea516328849d321050b7c7be18fbb9c55`。本目录随其后的证据提交发布；使用上述源码 commit 冻结重现输入。固定 Core `9ccc20075de0f07d472e2d250348a4cb66df616c` / `e593758203bd14fa50c567178dd4fd956f8f8f9b`。范围 `21904818..975a1a51`。先在本目录运行 `shasum -a 256 -c SHA256SUMS`。

按 [冻结不变量](DT04_CONSUMER_INVARIANTS.md)、[逐项映射](FINDING_DISPOSITION.md)、[验证日志](VALIDATION_RESULTS.md) 复验；不以实施者绿灯替代独立证据。

- **A/C：** 从 `App` 的 generation 和 `useWorkspaceController` 的读提交边界到线程、Review、Session 分页；复核等待中的负结果、前后反序、同 ID，及删除回执是否能使旧 State 和旧页同时失效。核对 tombstone 上限为每工作区 2000、最多 16 组；这些是保守内存边界，不是 token 顺序证明。关注 overflow 时只隐藏不可信 live，不把失败当作空结果。
- **B：** 完整 Hub 生产回调与原样 void 夹具分开；查自动预算、挂载换代、History checkpoint、Go/Wails/TS 拒绝链、Steer 饱和与手动恢复。对跨 Core 实例 replay 不沿用单实例测试结论。
- **D：** WorktreeCleanupDialog → App → Runtime → Host／原 Embedded 路径。核对操作 token 不是由调用者命名代替，不同 checkout、授权和 digest 的拒绝边界；不要从 `dispatch=0` 推导 Core 原子性。已知过期返回 `stale`，Core CR-19 原子前提仍开。
- **E：** Go bindings、allowlist 和调用生成器应共同通过，193 无新增。原生证据是一次性的独立 `git archive` 构建，不据此宣称正式发布或前台输入 UAT。

**不应签署：** 目前不是 Round 5 READY，Gate A 有 `PARTIAL_BLOCKED_BY_CORE_DT04_CR19`；Gate B 的 `HB_S08_FINAL_GATE_BLOCKED_BY_CORE_DT04_CR18` 不变。先由两条独立审核线报告结果，再由 Core 规划线和 Owner 裁决契约。未自动启动 Round 6、DT-05、合并、发版，也未改变 HP-P2 授权。

实施主线程为 GPT-6.2 Sol。运行元数据记录 HubRecovery、TargetBinding、CleanupBoundary、HistoryDTO 四个辅助实施任务实际使用 DeepSeek V4.1 Flash；均非独立审查。Opus 与 Neon 的独立结论未取得，不在本证据中计为通过。
