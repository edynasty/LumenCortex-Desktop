# HB-S08 Targeted Closure (`5fdc0525`) — 证据真实性与独立执行清单（Gemini 4 Neon）

- **最新生产候选**：`5fdc0525262153ba3ccf74745d5287a61cfe3b41`（Tree `6a4184556bcfd6e448f7c25203a62e76b0c64359`）
- **最新实施证据**：`986645c53e3c25a2859a03aa50a68f1870cfae38`（`bench/evidence/desktop-hb-s08-targeted-closure-opus-20261203/`）
- **Core 基线（只读）**：`9ccc20075de0f07d472e2d250348a4cb66df616c`（Tree `e593758203bd14fa50c567178dd4fd956f8f8f9b`，`core_dirty=0`）

---

## 1. Opus 证据包（`986645c5`）真实性核验

完整命令输出记录于 `logs/00-candidate-and-evidence-audit.log`：

| 核验项 | 独立核验结果 |
|---|---|
| 证据提交与生产候选分离 | `git rev-parse 986645c5^` == `5fdc0525`；`non_evidence_986645c5=0` |
| 历史中间证据提交 `bf761709` 干净性 | `non_evidence_bf761709=0`（仅含 `bench/evidence/` 路径，无需改写已推送历史） |
| 生产增量范围 | `git diff --stat 975a1a51 5fdc0525 -- . ':!bench'` = **16 files changed, 1051 insertions(+), 28 deletions(-)**，与报告完全一致 |
| `SHA256SUMS` 完整性 | **28/28 OK**（`shasum -a 256 -c SHA256SUMS --quiet` 通过） |
| 5 个关键原样探针 Blob 逐字节一致性 | 3 个 Round 4 探针与 `8ca6d8c0` 逐字节一致（`match=YES`）；2 个 Opus Round 5 探针与 `02f1d28d` 逐字节一致（`match=YES`） |
| 日志 01–05 vs. 日志 06–11 边界 | 核实日志 `01`–`05` 属被取代候选 `3170af81` 及历史基线复现，**不计作 `5fdc0525` 独立执行结果**；日志 `06`–`11` 为 Opus 对 `5fdc0525` 内容（`bf761709` + 随后提交零差异的改动，见 `11-candidate-identity.log`）的**实施者自验**，亦**不计作 Neon 独立执行结果** |

---

## 2. Gemini 4 Neon 独立执行清单（全部留存原始日志）

全部独立验证均在隔离只读生产工作树 `wt/desktop-2.0-hb-s08-targeted-closure-neon`（`HEAD=5fdc0525`，`desktop_dirty_prod=0`，`core_dirty=0`）完成：

| 日志文件 | 独立执行内容 | 实际结果 |
|---|---|---|
| `logs/00-candidate-and-evidence-audit.log` | Commit/Tree 核验、16 文件生产差异、`986645c5`/`bf761709` 非证据文件数、`986645c5` 28/28 `SHA256SUMS`、5/5 原样探针 Blob 校验 | **EXIT=0（全部一致）** |
| `logs/01-bindings-allowlist-callmap.log` | `node scripts/host-baseline/frontend-call-map.mjs`（0 差异，193 bindings）+ Go `-race` 6 项 Binding/DTO/Emit/Allowlist 测试 | **0 diff + 6/6 `-race` PASS** |
| `logs/02-d01-independent-go-probes-and-matrix.log` | 独立 Neon 对抗 D01 探针 `probes/neon-tc-d01-consumer.review.go.txt`（3/3 `-race`）+ 原样 Opus D01 探针（4/4 `-race`）+ CR-19 残留窗口探针（**预期 FAIL 1/1**）+ 后端 D01 矩阵 / R4-R5 绑定 / 授权拒绝 / CR-18 复验（25/25 `-race`）+ 根包 App 边界（3/3 `-race`） | **35/35 顶层 Go `-race` PASS + 1 项预期 CR-19 残留窗口 FAIL** |
| `logs/03-a01-independent-frontend-and-composition.log` | `tsc --noEmit` + `workspaceCommit.a01.composition.test.tsx`（**13/13**）及 8 项 A01/D01/AllSessions 套件（9 文件 51/51）+ 原样 Opus A01 探针（3/3）+ 独立 Neon 实桥探针 `probes/neon-tc-consumer.review.test.tsx`（真实 `bridge.ts`，3/3） | **TSC 0 错误 + 51/51 + 3/3 + 3/3 全部 PASS** |
| `logs/04-verbatim-round4-probes-on-5fdc0525.log` | 直接从 `8ca6d8c0` 提取 3 个原样 Round 4 探针（零修改）在 `5fdc0525` 运行 | **10/12 PASS + 2 项保留失败（均不计 PASS）**：`projection-round4` 5/5、`hub-round4` 5/6（旧字符串 mock）、`delete-round4` 0/1（第 30 行旧裸错误 + 第 37 行新 D01 重读协议） |
| `logs/05-a01-baseline-975a1a51-red.log` | 将 `5fdc0525` 的 `workspaceCommit.a01.composition.test.tsx` 放到 `975a1a51` 等价前端树上独立复现红灯 | **10/13 PASS、3 FAILED**（精确复现 Stop 线程先完成、生命周期通知竞争、审批 3 项红灯，独立确证 `10/13 -> 13/13` 修复） |
