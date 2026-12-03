# HB-S08 Targeted Closure (`5fdc0525`) — 独立验收建议（Gemini 4 Neon）

## 1. 正式裁决

**`TARGETED_CLOSURE_NEON_CONSUMER_PASS_WITH_CORE_BLOCKERS`**

- **唯一绑定生产候选**：`5fdc0525262153ba3ccf74745d5287a61cfe3b41`（Tree `6a4184556bcfd6e448f7c25203a62e76b0c64359`）
- **对应最新证据提交**：`986645c53e3c25a2859a03aa50a68f1870cfae38`（28 项 `SHA256SUMS` 全部校验通过）
- **Core 基线（只读）**：`9ccc20075de0f07d472e2d250348a4cb66df616c`（Tree `e593758203bd14fa50c567178dd4fd956f8f8f9b`，`core_dirty=0`）

---

## 2. 门禁状态分列（严格保持，绝不合并或弱化）

| 门禁 / 范围 | Neon 独立状态 | 精确依据 |
|---|---|---|
| **Desktop Targeted Closure (`975a1a51..5fdc0525`)** | **PASS（D01 Desktop 可控部分 + A01 全部独立确认）** | `OPUS-R5-D01` 全部 10 项复验标准（含 `consumeRereadConfirmation` 一次消耗、并发竞态、Host 授权拒绝与预派发 typed `stale` 区分、`stale` 后禁止自动删除、`DeleteSession` 保持 `MIGRATED_HOST`）独立验证通过；`OPUS-R5-A01` 源码边界（`useSessionMaintenanceActions.ts:83` 经 `capture()` 提交、64 补丁 `snapshotFloor`、`updatedAt` 冲突、owner 隔离）与 `workspaceCommit.a01.composition.test.tsx` 基线红绿对照（`10/13 -> 13/13`）独立验证通过；Wails 193 绑定、0 未登记直连、`frontend-call-map.json` 0 差异。 |
| **Gate A 剩余 Core 阻塞** | **`PARTIAL_BLOCKED_BY_CORE_DT04_CR19`** | 独立复跑 `TestOpusTCResidualWindowAfterRereadIsCoreCR19` 确认 Desktop 重读后至 Core 锁获取前的窗口内写入 `.env` 仍会被 Core `9ccc2007` 删除；端到端删除安全尚未完成，必须由 Core CR-19 在自身租约内完成 KeepBranch / 默认清理 / Discard 的原子目标身份比较。 |
| **Gate B 最终门禁阻塞** | **`HB_S08_FINAL_GATE_BLOCKED_BY_CORE_DT04_CR18`** | 独立复跑 `TestR3A3_Core9ccc200_OpenStartsSchedulerBeforeReturn` 继续确认 Core `9ccc2007` `lcx.Open` 返回前无条件启动调度器。 |
| **完整 HB-S08 PASS / HP-P2 / Round 6 / DT-05** | **HOLD（未签署、未启动、未变更）** | 不签署完整 HB-S08 PASS；不启动 Round 6 或 DT-05；不变更 HP-P2 既有授权；等待 Sol High 并行独立复验汇总及 Owner / 总体规划者对 Core CR-18 / CR-19 的裁决。 |

---

## 3. 结论与停止

本轮 Neon 独立复验范围已全部完成，未发现阻塞 `5fdc0525` 的 Desktop 新缺陷（仅记录 1 条非阻塞防御观察项 `NEON-TC-OBS-01`）。完成本独立审核分支的证据提交、SHA256 校验与远端推送后即停止。
