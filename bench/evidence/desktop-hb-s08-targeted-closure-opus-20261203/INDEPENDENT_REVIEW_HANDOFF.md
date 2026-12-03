# 独立复验交接 · Round 5 定向整改（Opus 实施）

交给 GPT-6.2 Sol 与 Gemini Neon 做定向独立复验。实施者（Opus）不签署独立 PASS。

| 对象 | 值 |
|---|---|
| 仓库 / 分支 | `edynasty/LumenCortex-Desktop` / `feat/desktop-2.0-hb-s08-targeted-closure-opus` |
| 生产候选 | `5fdc0525262153ba3ccf74745d5287a61cfe3b41`（tree `6a4184556bcfd6e448f7c25203a62e76b0c64359`） |
| 复验范围 | 生产差异 `git diff 975a1a51 5fdc0525 -- . ':!bench'`（16 个文件）；生产提交 `92658142`、`87379aea`、`3170af81`、`e4c7041a`、`a6beefbc`、`5fdc0525` |
| 范围内的证据提交 | `bf761709` 只含 `bench/evidence/`（`logs/11-candidate-identity.log`），不属于生产候选 |
| Core | `9ccc20075de0f07d472e2d250348a4cb66df616c`（既有独立 PASS 保持） |
| 证据 | 本目录，生产候选之后单独提交 |

上一版候选 `3170af81` 已被取代：一次重读可被多次 Delete 重复使用，回归矩阵也不完整。原因见 `REMEDIATION_REPORT.md`。

## 请重点核对

**D01（`92658142`、`e4c7041a`）。** 调用链：`WorktreeCleanupDialog.run` → `bridge.inspectSessionWorktree` → `Runtime.InspectSessionWorktree` → `bindWorktreeInspection`；然后 `bridge.deleteSession` → `App.DeleteSession` → `DeleteSessionBound` → `deleteSession` → `validateWorktreeTargetLocked` → `deleteTargetRuntimeDrift` → `consumeRereadConfirmation` → Host `DeleteSession`。

- 观察标记（`worktreeObservationMark`）在 Core 读取之前取得，只有签发序号不大于标记的记录才参与比较。一次早于确认的读取既不能验证、也不能作废这个确认。
- 漂移会删除记录，之后的重读不能让它复活。新 owner 下的重读不能验证旧 owner 的确认。
- `consumeRereadConfirmation` 在 `inspectionMu` 下检查并清除 `reread`：两次 Delete 不能共用一次重读。
- 合法流程（检查 → 重读 → 删除）恰好派发一次；Delete 仍不直连 Engine（allowlist）。
- 矩阵：`r5_delete_reread_matrix_test.go`，以及加入重读后的 R4/R5 绑定测试（列表见报告 §4.3 表）。
- 已知不足：重读与 Core 执行变更之间的窗口（`CORE_CR19_SUPPLEMENTAL_EVIDENCE.md`）。请不要把它当作 Desktop 缺陷退回，也不要据此认定 CR-19 关闭。

**A01（`87379aea`、`a6beefbc`）。** `useWorkspaceController` 的 `install` / `patch` / `capture`。

- 值写入（快照）与函数写入（补丁）的划分。所有写入都经过 `capture()`；生产中唯一的函数式 `setWorkspaceState` 是 `useSessionMaintenanceActions.ts:83` 的删除剪除，判定不是绕过（理由见报告）。
- 迟到快照重新叠加 `stamp >= seq` 的补丁；`stamp` 取补丁提交时的时钟。
- `keepNewerRows` 按 Core `updatedAt` 解决行冲突；版本未知时沿用补丁。
- 64 个补丁上限与 `snapshotFloor`；owner 切换清空补丁。
- 生产组合矩阵 `workspaceCommit.a01.composition.test.tsx`：只替换 Wails bridge，`busy`/`error` 为真实状态。在 `975a1a51` 源码上有 3 项失败（`logs/09`）。

**Finding 编号。** Neon `83ffa057` 的 Round 4 编号与正式台账 `8ca6d8c0` 不同，对照表见 `FINDING_DISPOSITION.md`。历史 ID 未改动。

## 复现命令

见 `VALIDATION_RESULTS.md` 与各日志开头的命令行。Go 需用临时 modfile 指向 Core `9ccc2007`，并设置 `GOFLAGS=-modfile=<tmp>`，否则根包 `TestHostDirectAllowlist` 的 `go list` 子进程解析不到 Core。

## 不应签署

不是 HB-S08 PASS。Gate A 仍为 `PARTIAL_BLOCKED_BY_CORE_DT04_CR19`；Gate B 仍为 `HB_S08_FINAL_GATE_BLOCKED_BY_CORE_DT04_CR18`。未合并 main，未发布，未开启 Round 6，HP-P2 授权不变。
