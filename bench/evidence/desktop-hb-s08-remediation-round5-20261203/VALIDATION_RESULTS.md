# Round 5 验证结果

本目录均为实施者证据，不是独立复验。冻结候选 `975a1a511c2420198286374a3168296fa3e19a2b`、Tree `094a7f7ea516328849d321050b7c7be18fbb9c55`。Core `9ccc20075de0f07d472e2d250348a4cb66df616c`、Tree `e593758203bd14fa50c567178dd4fd956f8f8f9b`。日志 `18`–`20` 对应已冻结的代码提交；`15`–`17` 在提交前的同一源码上执行。

| 原始证据 | 实际范围 | 结果 |
|---|---|---|
| [01](logs/01-red-r4-frontend.log)、[02](logs/02-red-r4-git.log) | 冻结 Round 4；原样 Hub、投影、Delete | 10 个原失败断言；未当作 10 个独立缺陷 |
| [16](logs/16-historical-go.log)、[17](logs/17-historical-frontend.log) | 原样历史六份，按 Git blob 取文件 | Go 3/3，Vitest 15/15，均 exit 0（18/18） |
| [16](logs/16-historical-go.log)、[17](logs/17-historical-frontend.log) | 原样 Round 4 三份（Go overlay、Vitest） | 前端 10/11，Go 0/1。保留两个非零 exit；两项是下文接口断言变化，不计绿 |
| [18](logs/18-frozen-go.log) | `go vet . ./internal/backend`、`go build ./...`、Host/跨代次/工作树回归、App/backend 定向 `-race` | exit 0；非 race 67 个顶层 PASS、0 SKIP；race 两包均通过 |
| [19](logs/19-frozen-frontend.log) | 正式 call-map 生成器、生成结果与已提交清单比较、`tsc --noEmit`、受影响 Vitest、Chromium Timeline | 193 bindings、清单零差异；Vitest 59 文件 **476/476**；Playwright **3/3**；exit 0 |
| [20](logs/20-frozen-macos-probe.log) | 独立源码归档、离线 `npm ci`、生产前端 `npm run build`、Wails arm64 `uiprobe` 包、自检、真实 WKWebView | exit 0；两场 **9/9**（[smoke 5/5](probe/smoke.report.json)、[dt07-thread 4/4](probe/dt07-thread.report.json)） |

## 原样探针和最终协议

- 原 `NOT_SUPPORTED` 探针直接向 TS hook 注入自由字符串，运行后仍为 `reads=6 / lost=false`；生产 adapter 现在发送结构化 `HostEventsHistoryResult.refusal`，而不是依赖 `Error()` 字符串。用真实 Host/App DTO、TS bridge 与 Hub 类型化拒绝路径证明实际 `NOT_SUPPORTED/never` 无重试；含 permission 字样的 `UNAVAILABLE/after_reconcile` 仍重试。原探针未改。原 `UNAVAILABLE`、待补页 c6、预算和 Reset Steer 断言通过。
- 原 Delete 探针期待 `errors.Is(err, ErrDeleteTargetStale)`，运行得到 `err=nil / dispatch=0`。新消费契约的结果是 `WorktreeRefusalStale`；`TestR5DeleteRefusesChangedCheckoutBeforeDispatch` 验证 typed 拒绝、零派发、目录和 Session 保持及当前确认的一次正常 Host 派发。其他 Go 探针核对操作切换、双工作区身份、授权与 digest。原 Go 断言未改；这不关闭 CR-19。
- 历史 TS 输入来自 `f82c38ce`、`9d580491`、`155d59b5`。Go 输入用 overlay 映射 `creation.review.go.txt`、`app-round2.go.txt`。三份 Round 4 原件从 `8ca6d8c` 取出，内容哈希在 [冻结记录](logs/00-frozen-inputs.log)；前端临时副本只用于执行，未纳入源码。
- `03`–`14` 与 `wp-d-*` 记录中间工作包和集成尝试；包括旧接口、测试计时、宽 race 超时和早期类型错误，不能替代 `18`–`20`。`wp-d-probe-core-gap.log` 的临时夹具证明 Core 接受对 local 的 discard 为 `Action=none`，未损坏数据，不代表证明了同 branch 检查窗口的原子性。

## 原生产构建和运行绑定

`git archive` 提取精确 Desktop commit 到一次性目录；检查原工作树无 tracked diff、Core checkout 洁净。仅通过临时 `go.mod` replace 注入 Core；原始及临时 module 差异、lockfile SHA、离线依赖安装、Wails 参数、二进制 module 和 tags 见日志 `20`。两场运行报告都记录相同 Desktop commit 和本地 Core path。Mach-O SHA-256 在两场执行前后相同：`7bc7fc82f5da880adfbe949b76e035474d8d961b05ab0a4ee78c7300b2638cc4`；Info.plist SHA-256 `8f999d63ef120a63dedb9ffd5cdd0c9bf6a5ce395fa26f883f31f6e7995b46df`。报告中的截图与 bundle 临时路径只作原始运行记录；未归档截图或 `.app` 本体。

覆盖边界：非全量 Go/Vitest/Playwright；不重复无关 Core 验收。WKWebView 使用隔离配置及本地 fake provider，验证 JS、IPC、Go 与 Core，不是带前台焦点的人工 AppKit/TCC 验收，也不验证跨 Core 实例的 Steer 回放。未执行付费模型、TB2、产品发布。
