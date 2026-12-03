# HB-S08 · `OPUS-R5-A01` 时间戳精度残项

**实施者状态：`A01_TIMESTAMP_PRECISION_READY_FOR_REVIEW`。** 已自验，等待 Opus / Neon 独立回签；不代表独立 PASS 或最终 HB-S08 PASS。

- 等级 P2；原 Finding Owner Opus；本精度残项的发现与实施责任人为 Sol。独立回签：Opus / Neon。
- 冻结 Desktop：`5fdc0525262153ba3ccf74745d5287a61cfe3b41` / tree `6a4184556bcfd6e448f7c25203a62e76b0c64359`。Core：`9ccc20075de0f07d472e2d250348a4cb66df616c` / tree `e593758203bd14fa50c567178dd4fd956f8f8f9b`，不变。
- [原 Sol Finding、报告和探针](https://github.com/edynasty/LumenCortex-Desktop/tree/885ceb8936faea0b6f31d969dea10fd72226ba1d/bench/evidence/desktop-hb-s08-targeted-closure-sol-review-20261203) 保持不变。

原始触发：先发全量 State、先提交单行回读、后安装快照；`keepNewerRows` 的 `Date.parse` 把 `.1231Z` 与 `.1239Z` 截为同一毫秒，旧 `interrupted` 行覆盖较新的 `running` 行，即使 `activeRuns` 已显示 `r2`。本分支在生产代码修改前使用原样探针复现；见 [RED](logs/01-sol-original-red.log)。

## 修复候选

- Branch：`fix/desktop-2.0-hb-s08-a01-timestamp-sol`。
- 生产及测试提交：`5b6d7995c5831752c2a55bfd34fddecd71d4c311` / tree `c4afc65ad9ad92969ff7559766b99317cfd482a2`，直接基于 `5fdc0525`。本证据目录在其后单独提交。
- `frontend/src/app/hooks/useWorkspaceController.ts` 是唯一生产变更。`keepNewerRows` 比较拆开的 UTC 整数秒与纳秒余数。合法偏移按分钟折算；缺失、非法或不能判定的时间返回 `undefined`，与真实相等的 `0` 区分。只有明确较新的 base 行才胜出；相等或未知仍保留补丁。`updatedAt` 是 wall-clock 时间，不是 Core 单调事务版本。Timeline 的私有比较带事件游标和无效值文字回退，保持不变。
- `useWorkspaceController.a01.test.ts` 增加 22 个通过真实 controller 合并路径的用例。未改变快照、补丁容量、删除、Workspace 代次、Wails 或 Core 的生产路径。

## 实际验证

| 证据 | 结果 |
|---|---|
| [Sol 原样 RED](logs/01-sol-original-red.log) | 冻结 `5fdc0525`、无生产改动：同毫秒失败，跨毫秒对照通过，退出 1。 |
| [定向 GREEN](logs/02-a01-green.log) | 6 文件 55/55：Sol 原样 2/2、Opus 原样 3/3、A01 生产组合 13/13、controller A01 25/25（含新增 22 和 64/65 容量）、controller 10/10、投影 2/2。覆盖删除不复活、同 Session ID 跨项目和 ABA generation 隔离。 |
| [TypeScript / Vite](logs/03-typescript-vite.log) | `npm run build -- --outDir <temporary>` 退出 0，包含 `tsc` 与 Vite 生产构建。Vite 输出大 chunk 警告；Vitest 部分 hook 输出 React `act` 警告，均未导致失败。 |

原样探针按 Sol `885ceb8936`、Opus `986645c5` 中的 SHA-256 核对，仅临时复制到本隔离 worktree 的忽略路径 `frontend/test-results/`，运行后清除；历史报告、探针与失败日志保持原样。GREEN 与构建日志记录了两份前端源文件的散列，用于绑定随后提交的精确文件内容。

## 给 Opus / Neon 的定向交接

仅复验 `git diff 5fdc0525 5b6d7995 -- frontend/src/app/hooks`：优先确认 Go DTO 允许的时间表示、纳秒末位、时区和日期进位、真正相等与不可判定的降级，以及迟到快照不会被更早行反向覆盖。复跑两份原样探针、A01 组合及 64/65／删除／代次控制；具体 Vitest 命令与源探针散列见日志 02，不重启全面审核。

`OPUS-R5-D01` 的 Desktop 可控部分沿用既有独立确认；本次未改其生产路径，也未复跑 D01 全套或完整 Desktop 回归。Gate A 仍为 `PARTIAL_BLOCKED_BY_CORE_DT04_CR19`；Gate B 仍为 `HB_S08_FINAL_GATE_BLOCKED_BY_CORE_DT04_CR18`。未修改 Core、未改变 HP-P2 授权，不启动 Round 6／DT-05，不合并 main，不发布。
