# 验证结果（区分本轮执行与实施者记录）

Desktop `d532569eb19ff530e9d13af68ff0b1bf2ba48787` / Core `9ccc20075de0f07d472e2d250348a4cb66df616c`。`logs/` 保留本轮原始输出和退出状态；带预期失败的独立探针不混入候选回归 PASS 数。

## 本轮独立执行

| 路径 / 命令 | 结果 | 边界 |
|---|---|---|
| `00` Git parent / tree / status / `git diff --check 255cba5 d532569` | 身份匹配；整改 diff 无空白错误 | `origin/feat/desktop-2.0-dt04-host-integration` 用 `ls-remote` 核实为 `d532569`；两个旧报告是失败候选的独立后继。 |
| `01` `go list -m -json github.com/edynasty/LumenCortex` | rc=0，实际本地 replace 指向冻结 checkout | Go 用临时 `-modfile`，`GOWORK/GOPROXY/GOSUMDB=off`，CGO=1，隔离 HOME/XDG。产品 go.mod 按原 pin 不改。 |
| `02`–`04` `go vet ./...`、`go build ./...`、`go test ./... -count=1 -timeout 180s` | 均 rc=0 | 只运行 Desktop 包，不重跑 Core 测试。 |
| `05` `go test -race -count=1 -timeout 240s . ./internal/backend` | 两包 rc=0，无 DATA RACE | 不证明无所有逻辑交错。 |
| `06` Host / D4-1 / 初始兼容定向 `-race -v` | 66 个顶层 PASS、1 个 SES-04 子进程入口设计性 SKIP、0 FAIL | 正式跨进程父用例 PASS。覆盖 Go AST/allowlist、实际 Wails 事件与 Host SQLite、Start/Continue 回执、Workspace owner、权限 CAS 等；选择器见日志，比 Opus 的 58 项略宽。 |
| `10` `shasum -a 256 -c` 实施者清单和接受的 Core 源清单 | 974/974；146/146 | 哈希保证核对的字节一致，不证明自测独立或所有声明正确。 |
| `11` 在隔离目录执行原前端调用清单生成器并 `cmp` | byte-identical；三个清单各 193 个唯一方法 | Go 实际绑定另由 `06` 验证；正则生成器不是任意 JS 静态分析。 |
| `14` 原 Sol Go `-overlay` 五项反例/正例 | 4 PASS，1 预期 FAIL、rc=1 | 原始 `ddd2fc1` 探针不改；同 Run、会话分页/删除、超长行联合、canonical checkout 均绿，实际 durable Steer 仍无 `commandId`。 |
| `17` `tsc --noEmit -p .` | rc=0 | 源自冻结 frontend archive，复用 lockfile 相同的已装依赖。 |
| `19` 原 Sol `events-review.test.ts` | 1/1 PASS | 真实 hook / synthetic dropped delivery；证明原反例，不等于实际 Wails 的任意时序可靠。 |
| `21` `npm run build` | Vite 生产产物编译通过 | archive 离线尝试的后续手工打包未执行成功（shell 路径错误），以 `22` 的仓内标准脚本为准。 |
| `22` `scripts/with-local-core.sh scripts/build-probe-macos.sh` | rc=0；macOS arm64 probe，签名/验证脚本、`--self-check` 达标 | 独立 detached checkout；sole tracked diff after build = 删除 `frontend/dist/.keep`，故 `--version` 标 `-dirty`；真实构建输入没有其他 tracked 改动。不是正式发布包。 |
| `23` 原 Sol TAB-01 native probe（WKWebView） | 2/2，rc=0 | 1440×900 CSS px，深色，parked / `document.hasFocus=false`；DOM 输入、真实 Wails、冻结 Core、loopback scripted provider。模式往返与关 tab 皆相同 Run ID；完成后重开读到 `part 39`。[`report.json`](logs/23-tab01-offline.json) / [WebView 截图](logs/23-tab01-reopened.web.png)。 |
| `24` `vitest run` | 183 文件、1435/1435、rc=0 | 从完整 Git archive，保留测试依赖的仓内 `tools/figma` fixture。 |
| `25` Playwright `visual-tests/home.spec.ts visual-tests/workspace-modes.spec.ts` | 21/21（home 5/5），rc=0 | Chromium，repo `visual.html`，独占 loopback 端口；仅改临时 Playwright config 的 URL 与 `reuseExistingServer=false`。主要是真壳层 + 模拟桥，非全量或真实 Core 证据。 |
| `26` 独立 UI 状态探针 | 1 PASS、4 预期 FAIL，rc=1 | 真实 hooks；临时注入可控 Promise 与模拟传输。Reload 中段失败保留 cache；确认删除行复活、合并后 5001/uncapped、起流失败不重试、早到 Steer 保留 queued。 |
| `27` 独立真实 Worktree composer 探针 `go test -overlay ... -race` | 1 预期 FAIL，rc=1 | 临时工作区无 Git HEAD。公共 App 绑定失败返回空 ID；`GetState` 显示已持久 1 行，0 模型请求。 |

保留环境前置失败、未将其当产品缺陷：`07–09` 初始依赖缺 `@shikijs`、Playwright prep 超时（故 `09` 无 rc trailer）；`18` frontend-only archive 缺仓内 Figma fixture；`20` 固定端口被占；均由干净全量 archive / 独占启动的后续验证替代。`12` 为同候选的首次标准 build 成功，首次外层脚本在进入探针前已结束，不据此推断产品错误；`22–23` 是实际独立连续记录。记录未宣称 AppKit native 输入、Windows/Linux、Daemon、正式安装/签名发布已验收。

## 实施者记录复核，不是本轮复跑

`bench/evidence/desktop-hb-s08-remediation-20261202` 是 workspace 外层证据包（不在 `d532569` Git tree），已读 README、`logs/`、`probe/` 与完整 `SHA256SUMS`。最终各日志头均报精确 Desktop tree/commit、Core、clean，记录 TypeScript / Vite、Go vet/build/full test/race、Host 58 PASS + 1 SKIP、Vitest 1435、Playwright **260/260**。原始打包证据含 probe 构建与场景 smoke 5/5、m1-s0 26/26、m2-a3 7/7、dt07-thread 4/4、m2-a1 13/13、m2-a1b 9/9（同套首次通知中心遮挡 rc=1）、m3-panel 14/14；TAB-01 第 15 步报告 `stillRunning=true`、`completed`、`part 39`。独立打包只重跑 TAB-01，未机械重跑全套浏览器/探针。

**红证据边界：**实施者 README 说逐项 red overlay 未单独落日志。逐行查旧 Sol/Neon 报告、原负例和新绿，同时对没有原始红产物的项目使用旧源码反例／新探针来标注相应证据。不能验证 21 个独立 red→green 执行记录都存在，也不能借哈希替代缺失的 red stdout。`953fb88` 统一回归红是历史证据，最终 D4-1 顺序用例在 `06` 实际独立绿；并发例外仍阻塞。

## 复现入口

- Go 旧/新探针：`go test -race -overlay <json> -count=1 -v -run <pattern> .`，在临时 `-modfile` replace Core `9ccc200` 下执行。旧探针源见 Sol `ddd2fc1:/bench/evidence/desktop-hb-s08-independent-review-20261202/probes/app_consumer_test.go.txt`；新探针源见 [`probes/creation.review.go.txt`](probes/creation.review.go.txt)。Overlay 把绝对虚拟根 `*_test.go` 映射到对应 `.txt`，不替换产品源码；两者包名均 `main`。
- 新 UI 探针：从严格候选 checkout 临时复制 [`probes/frontend-state.review.test.ts`](probes/frontend-state.review.test.ts) 至 `frontend/test-results/`，运行 `vitest run test-results/frontend-state.review.test.ts`；不纳入候选前端测试套件。旧前端探针同样使用 `ddd2fc1` 的 `events-review.test.ts`。
- 真打包：`scripts/with-local-core.sh scripts/build-probe-macos.sh`，再 `node scripts/ui-probe/run.mjs --app <bundle> --scenario <ddd2fc1 的 probes/tab01> --out <temp>`。不得将 DOM 输入描述为系统快捷键/Accessibility 验收。
