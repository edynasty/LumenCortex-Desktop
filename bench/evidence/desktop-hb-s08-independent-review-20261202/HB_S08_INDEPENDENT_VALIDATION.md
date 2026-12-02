# HB-S08 独立验证与证据索引

命令、原始输出和退出码：[`logs/`](logs/)。Go 路径：Desktop 审核 checkout；`LCX_CORE_SOURCE` 指向隔离 `wt/core-hb-s08-consumer-9ccc200`，`GOWORK=off GOPROXY=off GOSUMDB=off`，用既有 `scripts/with-local-core.sh`。实际包目录见 `06-module.log`，非 `go.mod` 名义 pin 推断。测试使用隔离 HOME、临时项目和 loopback scripted provider。

| 记录 | 结果 | 说明 |
|---|---|---|
| `00-freeze` / `00b-freeze` | 2 / 0 | 第一条额外的 `git diff --check` 因候选现有 `REVIEW_LEDGER.md:619` 的 EOF 空行返回 2；第二条保留精确 Desktop/Core 身份及完整审核范围。|
| `01-core-source-hashes` | 0，146/146 | 正式接受清单核对隔离 Core 源码。|
| `02-implementer-evidence-hashes` | 0，703/703 | 对原证据只读校验；未复制/改写旧日志、截图、SQLite。|
| `03`–`05` | 0，Chromium 260/260 | npm 锁定依赖与 Chromium 预检后，完整 Playwright 6.1m。包括 TAB-01 模拟 bridge 呼叫边界和最终 home spec；不是实际 Host 集成。|
| `06-module` | 0 | Go 1.26.5 darwin/arm64，CGO=1；`host`, `hostapi`, `hostclient`, `runtime` 均解析到冻结隔离 Core。|
| `07-go-consumer` | 0，51 个顶层 PASS，1 SKIP | 真实 App/Runtime 与 Embedded 的定向 `-race`。含白名单、Wails binding、SES/审批/工具权限/Stop/Delete、消息页、V12-01、回执、历史及 RC3 兼容。SES-04 子进程入口仅在父测试调用时运行；父测试 PASS。|
| `08-go-events` | 0，14 个顶层 PASS | 独立 `-race`：实际 stream/恢复/回放/撤权/required unknown、流编号及回收、切换项目、别名 retarget、真实 Hub control。两批定向测试有覆盖交集，不相加作为唯一用例数。|
| `09-vitest-consumer` | 0，16 文件 / 256 项 | Timeline、Hub stream、会话/状态/TaskResult、Tabs、Stop/删除 UI、权限、消息及运行时记录。|
| `10-cursor-negative` | 1，断言失败 | 投递缺口后实际 hook 以 `c3` 重连，但 steer 仍 queued；只注入传输数据。|
| `11-workspace-negative` | 1，断言失败 | 同一规范工作区 reopen 后实际运行被取消。|
| `12-session-pages` / `14-session-pages-corrected` | 1 / 0 | 初稿错误预期新会话的 Runtime 未知；Core 明确持久化 local。修正夹具后，分页、已知 local、未知 Usage、删除后拒绝全部通过；初稿失败不是产品缺陷。|
| `13-steer-host-negative` | 1，断言失败 | 真实 Wails-bound Go App/Host 通知缺少 `commandId`；真实消息及本地模型计数佐证已应用。|
| `16-native-build` / `17-tab01-native` | 0 / 0（2/2 步） | 从冻结 Desktop 编译独立打包 probe。版本 `255cba5…-dirty` 的唯一 tracked 差异为 Wails 清理空的 `frontend/dist/.keep`（`18`/`19`），无生产输入变动。实际 WKWebView 正常渲染；保留 [`tab01/report.json`](tab01/report.json)、[WebView截图](tab01/03-tab01-reopened.web.png) 与本地 provider 日志。|
| `20-workspace-row-negative` | 1，两项探针失败、三个错误观测 | 4 MiB 本地 composer 目标提交后回读报错，工作区 State 随之失败；打开带该行的项目虽报错却切走旧项目。别名改指后，Host 仍显示原项目，Desktop 本地会话 checkout 则定位到新目录；未启动 shell。|

复现：[`probes/app_consumer_test.go.txt`](probes/app_consumer_test.go.txt) 使用 Go `-overlay` 映射到审核 checkout 根的 `hbs08_independent_overlay_test.go`；不触碰生产源。`10` 将 `probes/events-review.test.ts` 临时复制到 `frontend/test-results/events-review.test.ts`，运行后移除副本。打包探针路径 `probes/tab01/`；`17` 命令的占位符由此次隔离构建路径代入。编号化原始退出码和原始结果一起保留。

**继承，不冒充独立复跑：** 已验收 Core 1.2/P1C 的服务端行为、RC3 公共兼容以及先前只读 Desktop 审核（`fc3866e..8db1c42` 与事件迁移到 `59784f9`）只在对应未变化的边界继承；事件应用游标、具体类型和 Stop/Delete 变化另检。`1d3a1dd..255cba5` 只改测试、探针和文档，可继承 `1d3a1dd` 的实现者 Go vet/build/test、App/backend race、全量 Vitest、tsc 与 frontend build；全量 Playwright 和新增 Receipt 独立补跑。实现者原 Playwright 环境失败、修复前 259/260、后续 5/5 均不覆盖本轮的 260/260；实现者 probe 38/38 和通知中心遮挡的失败记录原样保留。

**变异证据：** 实现者 Receipt `logs/15-start-reconcile-red-resend-mutation.log` 在错误换 ID 重发时触发 `RUN_HELD`，证明对账断言能识别该变异，不代表变异多跑了一次模型。实际未变异候选由 `07` 断言已接纳丢答时 `sent=1`、`requests=1`，到达前丢答时仍为一个累计模型请求，不重发。V12-01 去锁、exact type 改前缀、旧 Hub hook、旧 Stop outcome 的历史红例已核对；不把实现者变异登记为本轮独立执行。

**原生限制：** 真机 macOS/WKWebView 可渲染，但 `document.hasFocus()` 为 false；TAB-01 的输入为探针 DOM 点击，不证明 AppKit 菜单键、系统快捷键或 TCC 受控交互。未更改/绕过 TCC；没有正式 macOS UAT、Windows/Linux 原生、真实外部模型、TB2 或正式包发布。未重新运行 Core 测试。
