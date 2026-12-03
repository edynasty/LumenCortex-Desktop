# 独立复验收据与复现命令

冻结身份以 `logs/01-freeze-and-manifest.log` 为准，原探针取自冻结既往证据，SHA 记 `logs/10-probe-provenance.log`。没有修改 candidate 文件。以下为 Sol 本轮执行（rc=1 的行为反例刻意保留，不计 PASS）：

| 收据 | 命令/范围 | 结果 |
|---|---|---|
| [01](logs/01-freeze-and-manifest.log) | Git 身份/远端/历史 refs 与 `shasum -a 256 -c SHA256SUMS` | 实施者 515/515，目录集合与 manifest 一致 |
| [02](logs/02-go-focused-race.log) | `go test -modfile=… -overlay=… -race -v -count=1 -timeout=45s -run 'Test(SolR2_|ReviewWorktreeCreationFailure|R3|SR0[12689]|HBS08|HostBaseline_(APR|PERM|LIFE)|HostDirectAllowlist|HostBaseline(WailsBindings|ManifestsListTheSameBindings)|SchemaIdentityWithCore|ReopenAppliesTheDebugSetting|HubStreamStopsAtARequiredUnknownEvent|.*Delete.*(Revok|Stale|Author))' . ./internal/backend` | 51 PASS / 1 设计 SKIP / 1 启动参数 FAIL，rc=1；嵌套 `go list` 未继承外层 `-modfile`，仅 allowlist 环境失败，G04 用 GOFLAGS 原项重验通过 |
| [03](logs/03-vitest-focused.log) | `vitest run --maxWorkers=4`，原 Sol 两 TS 文件 + useAgentHub/useHubStream、Cleanup、Delete、Approval、分页、workflow、child guards、权限、Timeline | 18 文件、132 PASS（含原探针 9/9），rc=0 |
| [04](logs/04-binding-race.log) | `go test -race -v -count=1 -timeout=25s -run '^(TestHostDirectAllowlist|TestHostBaselineWailsBindings|TestHostBaselineManifestsListTheSameBindings)$' .` | 3 PASS，rc=0 |
| [05](logs/05-playwright-focused.log) | `CI=1 playwright test visual-tests/workspace-modes.spec.ts -g 'a switch asks nothing of Core|a gate is approved in place'` | 3 PASS，rc=0；原生桥替身 |
| [06](logs/06-host-scopes-race.log) | `go test -race -count=1 -v -timeout=35s -run '^Test(HostDelete|HostEventsHistory|HostEventCursor|HubStream|Host.*Revok|.*Child.*Host)' ./internal/backend` | 13 PASS，rc=0；部分与 02 重叠，不相加报唯一覆盖 |
| [07](logs/07-sol-state-boundaries-red.log) | `vitest run test-results/round3-boundaries.review.test.ts` | 5 个行为断言 FAIL，rc=1 |
| [08](logs/08-scheduler-failed-open.log) | `go test -overlay=… -race -v -count=1 -timeout=20s -run '^TestSolR3_FailedWorkspaceOpenDoesNotConsumeSchedule$' ./internal/backend` | 1 个真 Embedded 副作用断言 FAIL，rc=1 |
| [09](logs/09-reconnect-reset.log) | `vitest run test-results/reconnect-reset.review.test.ts` | 1 个自动订阅耗尽断言 FAIL，rc=1 |

G02 覆盖原 Sol Go 探针 3/3（R1 create、R2 ownership/attach）；连同 V03 原 TS 9/9，共 12/12。原始 Round 2 五个失败各自原样转绿。新探针写在证据目录，TS 原样临时复制到 `frontend/test-results/` 再运行（相对 import 从执行路径解析）；Go 用 overlay 的 `Replace` 将探针映射到包内临时虚拟 `*_test.go`。测试使用临时目录、本地 stub 或真 Core 无模型路径，无用户数据和付费请求。

Go 使用 `cp go.mod /tmp/…/review.mod; cp go.sum /tmp/…/review.sum; go mod edit -modfile=… -replace=github.com/edynasty/LumenCortex=<冻结 Core worktree>`。重验从环境传 `GOWORK=off GOFLAGS=-modfile=<…/review.mod>`，保证嵌套 Go 命令一致且不改版本文件。生产代码无变更；新增 RED 以保留消费者回归为目的，不在本轮要求转绿。

## 排除独立运行声明

对实施方 `01…12` 冻结日志、开发阶段 RED/GREEN 和探针产物做身份/校验与断言抽读。其 Go vet/build/test/race、Host 90 PASS + 设计 SKIP、全量 TypeScript/Vitest 1477、前端 build、Playwright 260、打包 WKWebView 42/42 均 **NOT_RUN（Sol 本轮）**，不是独立结果；原生报告实际计数为 smoke 5、m1-s0 26、m2-a3 7、dt07-thread 4，m1-s0 日志有真实 PID 变化。未执行独立整套 native package、人工 AppKit 焦点/TCC/快捷键 UAT、Linux、Daemon 或 TB2；这些限制不构成对已运行反例的替代解释。
