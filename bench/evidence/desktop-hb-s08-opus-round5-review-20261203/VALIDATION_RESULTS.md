# 独立验证结果 · Opus Round 5

以下全部是本审核实际运行的结果。候选 `975a1a51`（tree `094a7f7e`）。Go 通过临时 modfile 解析到 Core `9ccc2007` 工作树（干净）。工具链 go1.26.5 darwin/arm64、Node v24.20.0、npm 11.19.0。探针通过 `go -overlay` 或 gitignore 的 `frontend/test-results/` 注入，候选 tree 未改动（`git status` 只有 `bench/`）。

| 日志 | 范围 | 结果 | exit |
|---|---|---|---|
| [01](logs/01-freeze-and-evidence.log) | 冻结身份、远端头、证据提交只改 bench、实施者 51 项 SHA256、Round 4 探针与 8ca6d8c0 一致 | 51/51 OK；3/3 探针 MATCH | — |
| [02](logs/02-original-go-probes.log) | 历史 Go 原样（creation、app-round2），`-race` | **3/3 PASS** | 0 |
| [02](logs/02-original-go-probes.log) | Round 4 Delete 原样，`-race` | 0/1（旧接口断言） | 1 |
| [03](logs/03-original-frontend-probes.log) | 历史 Vitest 原样四份 | **15/15 PASS** | 0 |
| [03](logs/03-original-frontend-probes.log) | Round 4 Hub、投影原样 | 10/11（旧接口断言） | 1 |
| [04](logs/04-opus-go-probes.log) | Opus Go：D01 四例、R4 Delete 改编、history 拒绝（backend），`-race` | 5/6；唯一失败为 **D01** | 1 |
| [04](logs/04-opus-go-probes.log) | Opus Go：Wails 边界拒绝形状（app），`-race` | 1/1 | 0 |
| [05](logs/05-opus-frontend-probes.log) | Opus Vitest：Hub 改编 2 项、Workspace 提交 3 项 | 3/5；两项失败为 **A01**，对照通过 | 1 |
| [06](logs/06-baseline-21904818-workspace-commit.log) | 同一 Workspace 提交探针在 Round 4 基线 21904818 上（临时分离工作树，package 文件未变） | 3/3 PASS | 0 |

汇总：
- 原始探针：历史 18/18；Round 4 原样 10/12，两项旧接口失败保留，不计绿。
- 新接口等价性：改编探针 3/3（Hub 2、Delete 1），加上 history 拒绝映射 2/2。
- 新缺陷：D01（1 项失败、3 项对照通过），A01（2 项失败、1 项对照通过；基线 3/3 通过，证实为回归）。

未运行：全量 Go/Vitest/Playwright、WKWebView/原生包、TB2、付费模型、跨 Core 实例回放。
