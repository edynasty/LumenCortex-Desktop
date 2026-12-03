# Sol 定向复验证据

独立执行绑定生产候选 `5fdc0525`；临时 Go modfile 指向干净的 Core `9ccc2007`，`GOWORK=off GOPROXY=off GOSUMDB=off`，`GOFLAGS` 将 modfile 传给各子进程。Go 原样探针来自 `986645c5`，用 `-overlay` 装入；前端原样探针临时复制到忽略的 `frontend/test-results/`，结束即清理。基线使用从 `975a1a51` 导出的前端源码及相同依赖，仅复制组合测试文件，不改基线 Hook。未改生产跟踪文件。

| 独立日志 | 结果 |
|---|---|
| [01：身份、Opus 证据、调用清单](logs/01-identity-and-evidence.log) | 候选 / Core tree、证据提交父节点及实施远端核对；Opus 28/28 SHA256。正式生成器 193 bindings，调用清单零差异。 |
| [02：Go 定向验证](logs/02-go-frozen.log) | backend race 21 个顶层测试通过（另有 15 个子用例）；Opus D01 原样 4/4；Round 4 Delete 原样 0/1；App/Host 定向 14/14，含 Wails、direct allowlist、manifest 一致性和删除绑定。 |
| [03：前端两候选](logs/03-frontend-frozen-and-baseline.log) | 候选 6 文件 32/32（A01 组合 13、controller 3、投影及清理对话框）；Opus A01 原样 3/3；Round 4 TS 原样 10/11；基线 A01 同组合 10/13，Stop 补丁先返、生命周期通知竞争、审批三条红。 |
| [04：新 D01 并发屏障](logs/04-d01-concurrent.log) | `-race -count=3` 通过。持有第一次确认消费后的派发前屏障，第二次相同确认先返回 typed `stale`，总计派发 1 次，第一次实际 Host 返回 `PERMISSION_DENIED`，临时 checkout、分支、会话均保留。 |
| [05：新 A01 时间精度](logs/05-a01-row-time.log) | 同毫秒不同 `updatedAt` 反例失败，跨毫秒对照通过，退出 1。生产 `readWorkspace`、controller 和 `useSessionRuntimeState`；仅替换 Wails 应答，不依赖真实亚毫秒调度，无持久写。 |
| [06：结构化 History 控制](logs/06-history-typed-control.log) | 2 文件 14/14，含 typed `NOT_SUPPORTED`/`never` 停止恢复及 fail-closed 控制。 |

### Round 4 原样探针：10/12，不改探针、不把失败计 PASS

- `hub-round4.review.test.ts` 的裸字符串 `NOT_SUPPORTED` 仍失败；这是绕过当前结构化 Wails 边界的旧形状。当前路径由 `HostEventsHistoryError` 传稳定 `Code/Retry`；typed terminal 控制独立通过（日志 06），不是靠消息匹配。
- `delete-round4.review.go.txt:30` 期望裸 Go error；当前是 `err=nil`、typed `Refusal{Code:"stale"}`、派发 0 次。`:37` 在没有合格后续重读时期待到达 Host；本次新增协议要求先重读，返回 typed stale，派发 0 次。这两处断言属于同一个失败测试。新协议正向控制在真实 Git/Core 中确认：合法未变目标有重读则到达 Host 一次，授权被撤则一次 `PERMISSION_DENIED`，无新重读的再次调用 stale 且不再派发。

### Opus 证据（核验内容及哈希，不计入 Sol 执行）

`986645c5` 的 06–11：06 记录 vet、根包 race、backend 定向 race；07 记录 Go 历史 3/3、D01 4/4、Round 4 旧断言和预期失败的 CR-19 残留窗口；08 记录 tsc、定向 747/747、历史 TS 15/15 和原样 Round 4 10/11；09 记录 10/13→13/13；10 记录 193 和调用清单零差异；11 记录这些运行的非证据内容与冻结候选相同。01–05 是早期候选/历史证据。历史六份 18/18 可查实施者原日志，本线没有全量重跑它们。未重跑完整 Go、Vitest、Playwright、WKWebView/原生包、Core 验收；不运行 TB2 或付费模型。

### 重跑两份 Sol 独立探针

从生产候选在隔离 Desktop worktree 执行；`E` 指向本证据目录绝对路径。前端先 `npm ci --offline --no-audit --no-fund`。下列例子仅创建 worktree 的忽略文件／临时文件，测试数据是隔离夹具。

```sh
F=frontend/test-results/a01-row-time.review.test.tsx
mkdir -p frontend/test-results
cp "$E/probes/a01-row-time.review.test.tsx" "$F"
(cd frontend && ./node_modules/.bin/vitest run --reporter=verbose test-results/a01-row-time.review.test.tsx)
rm -f "$F"
```

D01 在 Desktop worktree 根执行，`CORE` 为验证过的冻结 Core checkout：

```sh
T=$(mktemp -d)
cp go.mod "$T/review.mod"; cp go.sum "$T/review.sum"
go mod edit -modfile="$T/review.mod" -replace=github.com/edynasty/LumenCortex="$CORE"
jq -n --arg key "$PWD/internal/backend/sol_review_concurrent_test.go" \
  --arg src "$E/probes/d01-single-consume.review.go.txt" '{Replace:{($key):$src}}' > "$T/overlay.json"
GOWORK=off GOPROXY=off GOSUMDB=off GOFLAGS="-modfile=$T/review.mod" \
  go test -overlay="$T/overlay.json" -race -count=3 -v -timeout=40s \
  -run '^TestSolTCConcurrentDeleteSpendsRereadOnce$' ./internal/backend
```
