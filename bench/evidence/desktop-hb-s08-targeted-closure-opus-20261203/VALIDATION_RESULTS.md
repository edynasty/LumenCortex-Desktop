# 验证结果 · Round 5 定向整改（Opus，实施者自验）

全部由本轮实施者运行，不是独立结果，也不是全量回归。Go 通过临时 modfile 把 Core 解析到 `wt/core-hb-s08-consumer-9ccc200`（HEAD `9ccc2007`，干净），并以 `GOFLAGS=-modfile` 传给所有子进程。工具链 go1.26.5 darwin/arm64，Node v24.20.0。原样探针是 Opus Round 5 审核提交 `02f1d28d` 中文件的逐字节副本（哈希见日志与 `SHA256SUMS`）：Go 探针以 `go test -overlay` 注入，TS 探针复制到被忽略的 `frontend/test-results/`，运行后删除；仓库文件未改动。

## 当前候选 `5fdc0525`（tree `6a418455`）

日志 06–10 运行在 `bf761709` 加未提交改动的工作树上。日志 11 记录了这份改动与随后提交的候选完全相同：证据目录以外差异为 0 行；`bf761709` 只含证据路径。

| 日志 | 内容 | 结果 |
|---|---|---|
| `06-go-unified.log` | `go vet`；根包全量 race；backend 定向 race | vet 退出 0。根包 65/65，含 `TestHostDirectAllowlist`、`TestHostBaselineWailsBindings`、`TestHostBaselineManifestsListTheSameBindings` 等 11 项 Binding/allowlist/manifest 测试。backend 定向（`TestR5\|TestR4\|TestR3E\|Worktree\|Delete\|Cleanup\|Inspect\|HostAdapter\|P1C`）40/40，含 6 项 D01 矩阵 |
| `07-go-original-probes.log` | 原样 Go 探针（`-overlay`，`-run` 名单取自探针文件本身） | 历史 3/3。Round 4 Delete 探针失败：第 30 行与基线相同，第 37 行为 D01 协议变化。Opus D01 原探针 4/4。CR-19 残留窗口探针按预期失败（退出码 1）：Desktop 全部检查之后写入的 `.env` 仍被 Core 删除 |
| `08-frontend-unified.log` | `tsc`；受影响套件；原样 TS 探针 | `tsc` 退出 0。`src/app src/components/{sessions,thread,worktree,review,scm} src/components/ide/checkout-endpoint.test.ts src/lib`：105 个文件 747/747。A01 原探针 3/3。历史 TS 探针 15/15。Round 4 TS 原探针 10/11（`NOT_SUPPORTED` 旧接口断言，与基线相同） |
| `09-a01-matrix-red-green.log` | A01 生产组合矩阵的红绿对照 | 候选 13/13。同一文件复制到审核工作树（`frontend/src` 与 `975a1a51` 相同）运行：3 失败 / 10 通过，失败的是 Stop 线程补丁先完成、生命周期通知竞争、审批三项；运行后删除，审核工作树保持干净 |
| `10-call-map.log` | 调用清单生成器 | 生成器退出 0，`frontend-call-map.json` 零差异，193 个 Binding |
| `11-candidate-identity.log` | 候选身份 | 见上 |

## 上一版候选 `3170af81`（已被取代，保留为历史证据）

| 日志 | 内容 | 结果 |
|---|---|---|
| `01-baseline-975a1a51-repro.log` | 基线上的原 Opus 探针 | D01：1 失败 / 3 通过（`.env` 被删）；A01：2 失败 / 1 通过。退出码均为 1，红灯成立 |
| `02-go-after-fix.log` | 上一版候选的 Go 验证 | vet 退出 0；backend 定向 34/34；根包以 `GOFLAGS=-modfile` 重跑 65/65 |
| `03-frontend-after-fix.log` | 上一版候选的前端验证 | `tsc` 退出 0；104 个文件 733/733；原样 TS 探针计数与当前相同 |
| `04-core-cr19-residual-window.log` | CR-19 补充探针（首次） | 预期失败，日志 07 末段在当前候选上复现同一结果 |
| `05-pulseinbox-flake.log` | `PulseInbox.test.tsx`（未改动） | 基线源码与候选各重复 5 次，10/10 通过 |

## 原样探针汇总（当前候选）

- 历史 6 份：18/18（Go 3 + TS 15）。
- Round 4 三份：10/12，与基线计数相同。两项失败都是旧接口断言（字符串 `NOT_SUPPORTED`、裸 `ErrDeleteTargetStale`）。Delete 探针第 37 行因 D01 协议变化另行失败；它与第 30 行在同一个测试函数里，所以计数不变。均不计 PASS。
- Opus Round 5 两份：7/7（D01 4、A01 3）。D01 探针自己不做重读，修复后它的 Delete 以「确认未经重读」被拒绝；「重读看到漂移即拒绝」由 `TestR5DeleteRefusesIgnoredFileSeenByRereadBeforeDispatch` 与 D01 矩阵证明。

## 不稳定测试说明

开发期间未记日志的运行里，`PulseInbox.test.tsx` 的「closes on Escape, then hands the focus back」各失败过一次：基线源码 3 次中 1 次，上一版候选的一次宽范围运行中 1 次。该文件不在本轮改动里，日志 05 的 10 次单独运行以及日志 03、08 的套件运行均通过。判定为既有的间歇失败，未处理。

## 未运行

全量 Go/Vitest/Playwright、WKWebView/原生包、TB2、付费模型、跨 Core 实例回放。
