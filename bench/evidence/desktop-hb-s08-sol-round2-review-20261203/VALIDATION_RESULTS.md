# 独立验证命令、退出码与依据

## 候选冻结与证据来源

- [`00`](logs/00-freeze.log)：Desktop commit/tree/parent、branch、工作树、12 提交/54 文件、Core commit/tree。`git diff --check d532569 HEAD` 返回 2：候选既有测试文件 `internal/backend/sr01_lifecycle_test.go:277` 多一个尾部空行；仅排版，本轮未改。`d532569` 是候选祖先（`merge-base --is-ancestor` rc=0）。[`04`](logs/04-validation-exits-and-remote.log) 记录 `git ls-remote --heads origin` 查询到的实施分支。Go module 用临时 modfile 固定本地已接受 Core，无依赖改动。
- R1 Sol `f82c38c` 报告、日志/探针校验 34 项；R1 Neon `78b1f89` 的审查文档清单 6 项。原始审查/负例为 `ddd2fc1`、`15004cb`。Round 2 Neon 原始包在协调目录 `bench/evidence/desktop-hb-s08-remediation-round2-20261202/`，`shasum -a 256 -c SHA256SUMS` 537/537，无失配（[`01`](logs/01-neon-artifact-audit.log)）。`01` 摘录日志身份、早期失败和报告字段；`04` 另存所有最终退出码，不用摘要替代原始记录。

## Sol 亲自运行

| 证据 | 命令或隔离方式 | 结果与边界 |
|---|---|---|
| G02 [`02-focused-go-race.log`](logs/02-focused-go-race.log) | `go test -overlay <R1 creation> -race -v -count=1 -timeout 95s -run '<定向 HB/SR、锁序、Receipt、Policy、DTO、绑定、提案>' . ./internal/backend` | rc=0，64 顶层 PASS、1 SKIP。设计性 SKIP 为只由真实跨进程父用例派发的 `TestHBS08_SES04_FirstProcess`；父用例通过。包含复跑原始 `TestReviewWorktreeCreationFailureDoesNotLeaveAHiddenSession`。 |
| V03 [`03-focused-vitest.log`](logs/03-focused-vitest.log) | `vitest run` 指定原 Sol `frontend-state.review.test.ts` 与 SR、权限、拒绝、消息投影和列表定向测试，在 `git archive` 临时副本，依赖与冻结 lockfile 一致 | rc=0，20 文件 / 127 tests；原 Sol 五个用例包含于该集合。React/bridge 测试替身，不是 Core 执行。 |
| P05 [`05-playwright-focused.log`](logs/05-playwright-focused.log) | `playwright test --reporter=line visual-tests/home.spec.ts visual-tests/workspace-modes.spec.ts`；临时隔离副本、独立 loopback port | rc=0，21 PASS；含 `@1440`、`@560` Inbox gate；真实 Chromium、视觉壳层、mock bridge。 |
| G06 [`06-app-counterexamples.log`](logs/06-app-counterexamples.log) | `go test -overlay <app-round2> -race -v -count=1 -timeout 45s -run '^TestSolR2' .` | rc=1。真实 App/Embedded、临时工作区与 PTY：owner 断言 FAIL；真实 Git attach 失败保留唯一 ID 与显式错误 PASS；两例外部模型 0。 |
| V07 [`07-state-counterexamples.log`](logs/07-state-counterexamples.log) | `vitest run review/state-round2.review.test.ts`（与候选生产 TS 同一临时副本） | rc=1，4 个预期红：事件回放、重试次数、旧 live 行、过期 Workspace 确认。Delete 用例收到 bridge 调用而失败；附带 React `act` warning 不改变同步调用计数。桥替身不证明已发生磁盘删除。 |
| G08 [`08-consumer-seams.log`](logs/08-consumer-seams.log) | `go test -race -v -count=1 -timeout 35s -run '<child、delete、MessagePage、schema 与 Stop 选择器>' ./internal/backend`；完整选择器见日志 | rc=0，7 PASS；真实普通 child Start 拒绝且无 Run/消息副作用，实际 child Stop、撤权/过期删除拒绝、schema 字节身份及 Host transcript/byte-short 分页。 |

G02 选择器：`Test(SR0|ReviewWorktreeCreationFailure|HostBaseline|HBS08|HubStream|HostEvents|HostDirectAllowlist|DesktopKnows|V12|ReopenApplies|StartLostAnswer|ToolPermission|WireTypes|BridgeDeclares|DelegationGrantProposal)`。V03 另显式加入原 Sol 探针，相关文件选择器为 `sr0[2-9]|use(HubStream|AgentHub|AgentActions|AllSessions|SessionMaintenanceActions|GateApprovals).*test|ToolPermissionsPanel.test|PulseInbox.test|sessions-model.test|TaskDetail.test|AgentDetail.test|PageBar.test`。

Go 复现方式：从冻结 Desktop checkout，将原 `go.mod` / `go.sum` 复制为临时 `review.mod` / `review.sum`，`go mod edit -modfile=<review.mod> -replace=github.com/edynasty/LumenCortex=<9ccc2007 checkout>`；设置 `GOFLAGS=-modfile=<review.mod>`、`GOWORK=off`、`CGO_ENABLED=1`、隔离 HOME。把不存在的顶层 `_test.go` 通过 overlay JSON `Replace` 映射到 [app-round2.go.txt](probes/app-round2.go.txt)，保留日志；不要覆盖任何源码。前端复现：将 [state-round2.review.test.ts](probes/state-round2.review.test.ts) 复制到临时 Desktop checkout 的 `frontend/review/`，在 `frontend/` 执行 V07 命令。两者都不要求外部 provider。

## 实施者原始证据抽验：独立 Sol 未重跑整套

| Neon 原始日志 | 核对结果 |
|---|---|
| N01–N04 Go `vet`、`build`、全量 `test`、race | 四条 `exit_code: 0`、`561458e`/`0121fc…`、精确 Core，日志头干净。`7c192a0` 的旧 `RUN_HELD` 抖动日志保留，不以旧日志替换最终结果。 |
| N05 Host 专项 `-race -v` | 直接数 79 顶层 PASS、1 设计 SKIP、rc=0。原始包中早期逐项红/绿为历史样本，非最终候选。 |
| N06–N09 TSC、Vitest、Vite build、Playwright | 全部 rc=0；191 文件/1462，Playwright 260。没有将其计入 Sol 独立数量。 |
| N10 原 Sol 探针 | 前端 5/5、原真实 App creation 通过，rc=0；Sol 的对应独立执行为 V03/G02。 |
| N11–N12 打包及运行 | 构建及四个 scenario 均 rc=0；smoke 5/5、m1-s0 26/26（step 15 运行中关闭/重开，step 19 后不同 PID）、m2-a3 7/7、dt07-thread 4/4。报告内二进制自报 `561458e…-dirty`；构建日志显示编译前 Desktop/Core 干净、命令通过 `with-local-core.sh` 暂改 module 以引用冻结 Core，符合脚本 `git status` 加后缀的机制；probe 只自报 Core `0.1.4-preview`，不能单凭报告独立回证 Core SHA 或逐字节还原 binary。`focus=false`，不是前台 AppKit/TCC UAT。 |

Sol `NOT_RUN`：全量 Go vet/build/test/race、全量 Vitest/Playwright、独立 macOS bundle 重建与四探针、全系统 UAT、Core 验收、TB2；无外部模型请求。采用已经校验过的实施者原始记录补足覆盖，不把 `NOT_RUN` 写为独立 PASS。生产行为未改，独立红例故意保留为红。
