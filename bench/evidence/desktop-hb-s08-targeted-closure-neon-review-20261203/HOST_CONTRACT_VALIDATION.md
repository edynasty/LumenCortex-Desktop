# HB-S08 Targeted Closure (`5fdc0525`) — Host Contract、Binding 与授权边界核验（Gemini 4 Neon）

- **Desktop 生产候选**：`5fdc0525262153ba3ccf74745d5287a61cfe3b41`（Tree `6a4184556bcfd6e448f7c25203a62e76b0c64359`）
- **Core 基线（只读）**：`9ccc20075de0f07d472e2d250348a4cb66df616c`（Tree `e593758203bd14fa50c567178dd4fd956f8f8f9b`，`core_dirty=0`）

---

## 1. Wails Binding、Wire DTO、调用清单与 Allowlist

全部契约门禁已由 Neon 在 `5fdc0525` 独立执行验证（`logs/01-bindings-allowlist-callmap.log`）：

| 契约检查项 | 独立执行命令 / 测试 | 结果 |
|---|---|---|
| Wails Binding 总数与清单一致 | `TestHostBaselineWailsBindings`、`TestHostBaselineManifestsListTheSameBindings` | **193 方法不变**，PASS |
| Bridge TS 声明与 Go DTO 线格式 | `TestBridgeDeclaresExactlyTheBoundAppMethods`、`TestWireTypesMatchGoDTOs` | **PASS**（本轮无新增/变更 Wails 方法签名） |
| Emit 站点基线 | `TestHostBaselineEmitSites` | **PASS** |
| 调用清单生成器 | `node scripts/host-baseline/frontend-call-map.mjs` + `git diff` | **0 行差异**（193 bindings，0 `notInBridge`） |
| Direct Allowlist（零未登记直连） | `TestHostDirectAllowlist`（`-race`） | **PASS**（0 未登记 Core 直连调用） |

### `DeleteSession` `MIGRATED_HOST` 边界专项确认

- `git diff 975a1a51 5fdc0525 -- docs/desktop-2.0/host-integration/direct-allowlist.json` 仅更新了 `DeleteSession` 的 `reason` 说明，**未修改 `classification`（仍为 `MIGRATED_HOST`）、未修改 `coreCalls`（仍为 `[]`）、未修改 `embeddedOnly`（仍为 `false`）**。
- D01 重读协议由前端 `WorktreeCleanupDialog.tsx:211` 调用既有已登记的 `InspectSessionWorktree` 完成；`Runtime.deleteSession` 仅在内存中通过 `consumeRereadConfirmation` 检查并消耗重读标记，绝不从 `DeleteSession` 直连 Core Engine。

---

## 2. 预派发 typed `stale` vs. Host 授权拒绝严格区分

独立源码审阅 `internal/backend/worktree.go:716-778` 及独立探针 `TestNeonTC_D01DistinguishesHostGrantRefusalFromPreDispatchStale`（`logs/02`）与实桥 UI 探针 #1/#2（`logs/03`）确认：

| 拒绝类型 | 触发位置 | 返回形态 | 派发计数 (`deleteDispatchHook`) | 对话框行为 |
|---|---|---|---|---|
| 缺少重读 / 漂移作废 / 重复使用同一重读 / 并发竞争落败 | Desktop 预派发（`validateWorktreeTargetLocked`、`deleteTargetRuntimeDrift` 漂移、`consumeRereadConfirmation`） | `DeleteSessionOutcome{Refusal: &WorktreeRefusal{Code: "stale"}}, err=nil` | **0 次派发** | 显示 `worktreeRefusalChanged`，重新 inspect 展示最新文件（如 `.env`），**绝不自动重发**，等待用户再次确认 |
| Host `sessions.delete` 授权撤销（重读未变） | Host 授权边界（`h.client.DeleteSession`） | `DeleteSessionOutcome{}, err=PERMISSION_DENIED`（`Refusal==nil`） | **1 次派发**（已真实到达 Host 授权边界，**绝不统计为零派发**） | 以错误横幅呈现 `PERMISSION_DENIED`，不显示 `worktreeRefusalChanged`，不触发 `onCompleted` |
| Host `sessions.read` 授权撤销 | Host 读授权边界（`deleteTargetRuntimeDrift` -> `h.sessionRow`） | `DeleteSessionOutcome{}, err=PERMISSION_DENIED`（`Refusal==nil`） | 停于 `sessions.read` 授权边界，不降级为 `stale` | 以错误呈现，不删除 |

---

## 3. Core 契约双阻塞门禁（独立保持，互不替代）

1. **Gate A 剩余部分阻塞 — `PARTIAL_BLOCKED_BY_CORE_DT04_CR19`**：
   - `TestOpusTCResidualWindowAfterRereadIsCoreCR19`（`-race`，`logs/02`）独立实证：Desktop 重读完成与 Core 清理锁获取之间写入 `.env`，Core `9ccc2007` 仍接受 KeepBranch 请求并删除目录及 `.env`（且 `IgnoredFiles:[]`）。
   - 同意 Opus `CORE_CR19_SUPPLEMENTAL_EVIDENCE.md` 的补充建议：Core CR-19 验收条件须覆盖 KeepBranch 与默认清理在 Core 自身租约内的 HEAD / StatusDigest（含被忽略条目）原子校验，而不仅限于 `Discard`。
2. **Gate B 最终门禁阻塞 — `HB_S08_FINAL_GATE_BLOCKED_BY_CORE_DT04_CR18`**：
   - `TestR3A3_Core9ccc200_OpenStartsSchedulerBeforeReturn`（`-race`，`logs/02`）继续独立确证 Core `9ccc2007` 在 `lcx.Open` 返回前无条件触发调度器 `applyMissed`。
