# HB-S08 Round 5 — 证据真实性与溯源核验报告（Gemini 4 Neon）

- **审核目标**：Desktop 生产候选 `975a1a511c2420198286374a3168296fa3e19a2b`（Tree `094a7f7e`）与 Round 5 证据提交 `5b1b7dc145cf670db29699d9d1cd456de39720c8`
- **核验日志**：`logs/00-baseline-and-provenance.log` 至 `logs/06-bridge-wire-contract.log`

---

## 1. 提交分离、完整性与 SHA256SUMS 核验

| 核验项 | 独立核验命令 / 依据 | 结果 |
|---|---|---|
| 证据提交与生产提交严格分离 | `git rev-parse 5b1b7dc1^` == `975a1a51`；`git diff --name-only 975a1a51..5b1b7dc1 -- ':!bench/evidence/desktop-hb-s08-remediation-round5-20261203'` = **0 文件** | **PASS**（0 生产代码混入证据提交） |
| Round 5 `SHA256SUMS` 完整性 | `shasum -a 256 -c SHA256SUMS --quiet`（51 条目） | **51/51 OK** |
| Round 4 Sol 审核 `SHA256SUMS` 完整性 | `shasum -a 256 -c SHA256SUMS --quiet`（22 条目） | **22/22 OK** |
| 3 个 Round 4 探针防篡改校验 | 比对 `8ca6d8c0` 与 `5b1b7dc1` 的 Git Blob SHA | **3/3 逐字节一致**：<br>- `delete-round4.review.go.txt`: `2ec2a763cf63413de0cfc76ec65f4e94018401d6`<br>- `hub-round4.review.test.ts`: `cd0271d5433227aec0398764d27bbaff2797af30`<br>- `projection-round4.review.test.tsx`: `a05a53e374c75acae06bfacd40ec2aec27532465` |
| Core 只读基线未变更 | `git -C wt/core-hb-s08-consumer-9ccc200 rev-parse HEAD HEAD^{tree}` + `status --short` | `9ccc2007` / `e5937582` / `core_dirty=0` |

---

## 2. 实施者自验数据 vs. 审核者独立执行严格区分

> **反夸大声明**：Sol 在 `5b1b7dc1` 中记录的 67 项 Go 测试、476 项 Vitest、3 项 Playwright 与 9 步 macOS WKWebView 原生探针属于**实施者自验证据**，**绝不计入 Neon 的独立执行数量**。

### 2.1 Sol `5b1b7dc1` 原生 macOS 探针溯源链核验与显式边界

核查 `logs/20-frozen-macos-probe.log`、`probe/smoke.report.json`、`probe/dt07-thread.report.json` 并与 `975a1a51` 交叉比对（`logs/00-baseline-and-provenance.log`）：

- **已验证溯源链**：
  1. `git archive` 来源为精确提交 `975a1a511c2420198286374a3168296fa3e19a2b`，且 `verify-macos-bundle.sh` 读出的内置 commit 为干净 `975a1a511c2420198286374a3168296fa3e19a2b`（无 `-dirty`）、`self-check: ok`。
  2. 三个锁文件 SHA-256 与 `975a1a51` 逐字节一致：`frontend/package-lock.json` (`0cfe6d04...`)、`go.mod` (`1fd8706d...`)、`go.sum` (`bf13acfd...`)。
  3. `go version -m` 显示唯一临时模块替换 `dep github.com/edynasty/LumenCortex v0.1.4 => .../wt/core-hb-s08-consumer-9ccc200 (devel)`，编译标签 `-tags=desktop,uiprobe,wv2runtime.download,production`。
  4. 两次探针运行前后 Mach-O 二进制 SHA-256 一致（`7bc7fc82f5da880adfbe949b76e035474d8d961b05ab0a4ee78c7300b2638cc4`），`Info.plist` SHA-256 为 `8f999d63ef120a63dedb9ffd5cdd0c9bf6a5ce395fa26f883f31f6e7995b46df`。
  5. 两份 JSON 报告（`smoke` 5/5 `pid=90019`、`dt07-thread` 4/4 `pid=90607`）记录的 commit、构建时间戳与 Core 路径彼此一致。
- **明确记录的证据边界（未独立验证项）**：
  - Sol 的探针 `.app` 产物和运行截图位于临时目录 `/var/folders/cq/047kqj3x70bg9s6c6vpv4wxh0000gn/T/tmp.yKP7BsRO4i`，**未归档在 `5b1b7dc1` 中**；本轮 Neon 属于消费者契约审核，**未独立重新打包 `.app`、未独立重跑 WKWebView 原生探针，也未查验未归档截图**。因此上述 9 步原生探针仅采信为“溯源链完整的实施者自验日志”，不表述为“Neon 独立验证过的二进制/截图产物”。

---

## 3. Gemini 4 Neon 本轮独立执行清单（全部留存原始日志）

全部独立执行均在干净隔离工作树 `wt/desktop-2.0-hb-s08-neon-round5`（`HEAD=975a1a51`，`desktop_dirty_prod=0`，`core_dirty=0`）完成：

| 日志文件 | 独立执行内容 | 实际结果 |
|---|---|---|
| `logs/00-baseline-and-provenance.log` | Git Commit/Tree 核验、证据分离、`5b1b7dc1` 51/51 + `8ca6d8c0` 22/22 `SHA256SUMS`、锁文件哈希、Round 4 探针 Blob 一致性 | **EXIT=0（全部一致）** |
| `logs/01-bindings-allowlist-callmap.log` | 重跑 `node scripts/host-baseline/frontend-call-map.mjs` + `git diff`（0 差异）；Go 4 项基线/Allowlist/Emit 测试 | **0 diff + 4/4 PASS** |
| `logs/02-historical-6-probes.log` | 直接从 `f82c38ce`/`9d580491`/`155d59b5` 提取全部 6 个历史原样探针（2 Go `-race -overlay` + 4 TS Vitest） | **18/18 PASS**（Go 3/3 + TS 15/15） |
| `logs/03-round4-3-probes-verbatim.log` | 直接从 `8ca6d8c0` 提取全部 3 个原样 Round 4 探针（零修改）执行 | **10/12 PASS + 2 预期接口变更 RED**（`projection-round4` 5/5 PASS；`hub-round4` 5/6 PASS + 1 字符串 mock 预期 RED；`delete-round4` 0/1 旧错误断言预期 RED 且 `dispatch=0`） |
| `logs/04-independent-go-consumer-race.log` | 独立 Neon Go Wails 边界探针 `probes/neon-r5-consumer.review.go.txt`（3/3 `-race`）+ Core `9ccc200` CR-19 缺口探针（1/1 `-race`）+ 根目录与 `internal/backend` 受影响消费者 `-race` 套件 | **43/43 顶层 Go 测试 `-race` PASS** |
| `logs/05-independent-frontend-consumer.log` | `tsc --noEmit` + 独立 Neon 实桥 TS 探针 `probes/neon-r5-consumer.review.test.tsx`（直接挂载真实 `bridge.ts`，6/6 PASS）+ 14 个 Round 5/消费者 Vitest 套件（95/95 PASS） | **TSC 0 错误 + 6/6 独立实桥探针 PASS + 95/95 PASS** |
| `logs/06-bridge-wire-contract.log` | `TestBridgeDeclaresExactlyTheBoundAppMethods`、`TestWireTypesMatchGoDTOs` + `APR01`/`PERM01`/`PERM02`/`RevokedGrant`/`UnsupportedCapability`/`DeleteRefusesWithoutGrant` + `TestR3A3_Core9ccc200_OpenStartsSchedulerBeforeReturn`（`-race`） | **9/9 `-race` PASS** |
