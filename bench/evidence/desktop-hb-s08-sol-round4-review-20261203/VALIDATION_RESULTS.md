# Round 4 独立验证结果

## 本轮实际执行

| 日志 | 范围 | 结果 |
|---|---|---|
| [01](logs/01-freeze-and-evidence.log) / [01b](logs/01b-validation-provenance.log) | Desktop/Core Git 及远端、实施者 SHA256SUMS、全量命令 raw EXIT 行、原生 JSON 和原 Core blocker 文件哈希 | 513/513 MATCH，目录文件集一致 |
| [02b](logs/02b-go-historical-and-embedded-race.log) | Go -race app/backend 定向，原 Sol Go 3 项、真实双 Workspace、Wails App、Host 授权与 discard、同根与资源 owner、193 Binding/allowlist | 23 个顶层 PASS，含历史 3/3，exit 0 |
| [03](logs/03-vitest-historical-and-controls.log) | 独立安装前端锁文件依赖，4 份原样 TS 探针与 R3/R4 Hub/线程/分页/Delete 控制 | 14 文件 67 PASS，含历史 TS 15/15，exit 0。加 Go 3 项共 18/18 历史通过 |
| [04](logs/04-playwright-consumer.log) | Chromium，生产 React 路由与本地桥替身。Timeline worker 导航、运行中切工作台、审批 1440/560 | 4 PASS，exit 0 |
| [05c](logs/05c-hub-round4.log) | 局部 stream hook 重放，完整 Hub hook 健康、History 两种 code、c6 加 Live、Reset Steer | 2 PASS，4 个行为断言 FAIL，exit 1。第一项受控 c1 回读 token，未以真实网络宣称无限重试 |
| [06b](logs/06b-projection-round4.log) | 真实 workspace/event hooks、Session 投影和 Review 组件，定序桥替身 | 5 个行为断言 FAIL，exit 1 |
| [07](logs/07-delete-round4.log) | 真实 Core、临时 Git、实际同 owner checkout 变化、撤销 grant 后断言旧请求零分发 | 旧确认有一次分发，授权拒绝、零持久变更，1 FAIL，exit 1 |
| [08](logs/08-binding-map.log) | 候选生成器运行于临时路径，193 Binding、两个 mutation 的导向与文本比较 | 无新增直连，4 处 metadata 漂移 |
| [09](logs/09-required-event.log) | 真实 Embedded Go -race 未知 required History | 1 PASS，exit 0 |

独立 Go 通过项计 24 个顶层测试，包括原探针 3 个。补充对抗组共有 2 PASS、10 个行为断言 FAIL，重复尝试不累计。保留早期原始日志 [02](logs/02-go-historical-and-embedded-race.log)、[05](logs/05-hub-round4.log)、[05b](logs/05b-hub-round4.log)、[06](logs/06-projection-round4.log)。02 是 Go overlay 探针映射到错误 Go package 后的启动失败，02b 修正。05/05b 的全 Hub 重放尝试没有证明每次继续 c1，05c 将该条件固定在 stream seam，出现 React act 提示，行为断言由实际订阅计数和词条状态支撑。06 缺少 sessionChecks.env 夹具字段，06b 修正后五项均到达行为断言。环境问题均未计入产品 Finding。两个辅助模型调用返回 404，主审直接完成，无辅助输出计入结论。

## 复现入口

- 历史探针直接取自 f82c38ce、9d580491、155d59b5 的 Git blobs。复制原文件到 frontend/test-results 或通过 Go overlay 映射到 package main，再按日志中的过滤器执行。日志 02b/03 保存内容哈希。Vitest 4.1.11 / Node v24.20.0，macOS/arm64。
- 新前端探针由 [Hub](probes/hub-round4.review.test.ts) 与 [投影](probes/projection-round4.review.test.tsx) 提供。将待测文件临时复制至 frontend/test-results，在 frontend 执行 ./node_modules/.bin/vitest run --reporter=verbose test-results/<文件>。测试结束移除本次临时副本。
- Go 从候选的 go.mod/go.sum 复制临时 review.mod/review.sum，通过 Go module replace 指向 clean Core 9ccc2007。使用 GOWORK=off、GOPROXY=off、GOSUMDB=off 及 GOFLAGS=-modfile=<临时 review.mod>。用 Go overlay 将 [Delete 探针](probes/delete-round4.review.go.txt) 映射至 internal/backend 的虚拟 *_test.go。Go race 执行过滤器见 07。测试全部是临时项目与本地 fixture。

## 实施者证据与边界

- 验证 Go vet/build/test/race、聚焦 Host、tsc、前端 build、Vitest 1500/1500、Playwright 260/260、原样 Desktop 18/18 的日志身份与 EXIT=0。实施者 WKWebView 四场报告实计 5+26+7+4 共 42 步，退出为 0，m1-s0 有 PID 重启。Core 负例 10b 退出为 1，符合已登记阻断。这些全量数字属于实施者运行。
- WKWebView 包自报 21904818…-dirty，和日志开头 clean marker 处于不同环节。scripts/with-local-core.sh 会先临时写 replace，build-probe-macos.sh 按 tracked diff 打 dirty 戳，足以解释戳的一个已知来源。日志没有给出戳记瞬间的完整 diff 或可验证二进制重建，精确干净二进制的来源为 EVIDENCE_INSUFFICIENT。
- 没有独立重跑完整 Go/Vitest/Playwright、全套原生包、人工 AppKit、TB2 或付费模型。跨 owner 的真实 Steer 重入复播、检查已经进入另一个进程的旧 Wails 消息与同一 checkout 并发写锁线性化没有完整原生复现。涉及授权的真实补测只确认拒绝后的行为，未执行错误删除。
