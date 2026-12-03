# OPUS-R5-A01 时间戳精度 · 定向独立复验(Claude Opus 5.5 High)

**裁决:`A01_TIMESTAMP_PRECISION_INDEPENDENT_PASS`**

- 审核模型:Claude Opus 5.5(High)。本轮主审比较算法与状态合并正确性,Go DTO 兼容性的主审是 Gemini Neon High,本报告不代替其结论。
- 生产候选:`5b6d7995c5831752c2a55bfd34fddecd71d4c311` / tree `c4afc65ad9ad92969ff7559766b99317cfd482a2`(分支 `fix/desktop-2.0-hb-s08-a01-timestamp-sol`)。
- 实施证据提交:`b6bd1f8a6741ea276405a8b1fed9b2d5d1714126`,父提交即候选,只含证据路径,不属于生产候选。
- Core:`9ccc20075de0f07d472e2d250348a4cb66df616c`,未修改,本轮未运行。
- 范围:`5fdc0525..5b6d7995`,只改了 `useWorkspaceController.ts` 与 `useWorkspaceController.a01.test.ts` 两个文件。

不签署完整 HB-S08 PASS。`PARTIAL_BLOCKED_BY_CORE_DT04_CR19` 与 `HB_S08_FINAL_GATE_BLOCKED_BY_CORE_DT04_CR18` 保持;`NEON-TC-OBS-01` 仍是非阻塞观察项。D01 本轮未改动,沿用 Sol 与 Neon 的既有独立结论。

## 实施证据核对

- `SHA256SUMS` 4/4 OK。
- 日志 01:在 `5fdc0525` 上,同毫秒用例失败,跨毫秒对照通过,退出码 1。
- 日志 02:55/55。
- 日志 03:`tsc` 与 Vite 构建退出 0。
- 原样探针、lockfile 和两份候选源文件的哈希,与日志 02 记录的一致;本次复跑用的也是这些哈希的文件。

这些是实施者的结果,不计入下面的独立执行。

## 契约依据

Core 和 Desktop 的 `Session.UpdatedAt` 都是 `time.Time`(Core `hostapi/types.go:120`,Desktop `internal/backend/session_rows.go:27`),经 `MarshalJSON` → `appendStrictRFC3339` 编码,对照 go1.26.5 源码,输出格式如下:

- 日期部分:年份恰好 4 位(0000–9999),否则编码报错。
- 小数秒:0–9 位,末尾的 0 被去掉;小数为 0 时省略小数点。
- 时区:`Z`,或 `±hh:mm`,其中 hh 小于 24。

亚分钟的时区偏移会被 Go 截断到分钟,Go 自己反序列化时按同样的截断解释,所以前端按字符串字面解释与 Go 一致。这只会出现在 1900 年前的历史 LMT 时区,不影响当前会话时间。

## 源码审核(`useWorkspaceController.ts:70-106`)

- **`sessionTimeParts`**
  - 正则覆盖了上述格式:秒后可选 1–9 位小数,时区为 `Z` 或 `([01]\d|2[0-3]):[0-5]\d`。JS 的 `$` 不带 `m` 时只匹配输入末尾。
  - 本地时刻用 `Date.parse(local + "Z")` 得到整秒毫秒值,再减去偏移秒数,得到 UTC 整秒。数值不超过约 2.6e11,都在 2^53 以内,运算精确。
  - 纳秒用 `fraction.padEnd(9, "0")` 单独保存为整数,不会混入浮点误差。
  - 回检 `new Date(ms).toISOString().startsWith(local)`,拒绝 `Date.parse` 自动规范化的非法日期:2 月 30 日、`24:00:00`、2100 年 2 月 29 日等。`23:59:60` 会让 `Date.parse` 返回 NaN,同样被拒绝。
- **`compareSessionTimes`**:任一侧无法解析时返回 `undefined`,否则先比整秒再比纳秒。真正相等返回 `0`,与不可判定的 `undefined` 区分开。
- **`keepNewerRows`**:只有 base 行的时间严格较新时才保留 base 行;`0` 与 `undefined` 都保留补丁,与修复前 `!(a > b)` 的语义一致。注释写明 `updatedAt` 是 wall-clock 时间,不是事务版本。
- **未改动的部分**:`install` / `patch` / `capture`、64 个补丁上限和 `snapshotFloor`、owner 切换清空补丁,都在差异范围之外。生产调用点只有原有两处(`:133` 迟到快照重叠补丁、`:146` 补丁提交)。

## 独立执行(本人运行,候选干净工作树,tracked diff 0 行)

| 日志 | 内容 | 结果 |
|---|---|---|
| `logs/01-targeted-candidate.log` | 原样定向复跑 | 55/55:Sol 原样探针 2/2、Opus 原样探针 3/3、A01 生产组合 13/13、Controller A01 25/25(含新增 22 项以及 64/65 容量用例)、Controller 10/10、Projection 2/2。其中删除不复活(组合测试 2 项)、同 Session ID 跨 Workspace、A->B->A generation 隔离、重用 ID 的旧 owner 事件全部通过 |
| `logs/02-tsc.log` | `tsc --noEmit -p .` | 退出 0 |
| `logs/03-differential-candidate.log` | 差分探针,在 TZ=UTC、Asia/Kathmandu、America/St_Johns、Pacific/Kiritimati 下各跑一次 | 4 次均 5/5 |
| `logs/04-differential-baseline-5fdc0525.log` | 同一探针,换入 `5fdc0525` 版控制器,运行后恢复并核对哈希 | 4/5 失败,退出 1。失败覆盖同毫秒、±1 ns 跨时区、被规范化的非法日期,以及 Go 零时刻的纳秒差 |

**差分探针。** 数据是 3055 对由真实 Go `json.Marshal(time.Time)` 生成的时间,以 Go 的 `a.Compare(b)` 作为正确答案:

- 覆盖小数位 0–9 位全部宽度、2010 对非 UTC 偏移、563 对 1970 年前的时间;
- 包括 Go 零时刻、闰日、跨年进位、±1 ns、同毫秒、同一时刻的不同写法;
- 生成器用固定种子,结果可复现。

每对时间都走生产 controller:先以快照安装 base 行,再用函数式 `setState` 提交补丁,由 `keepNewerRows` 决定保留哪一行;然后交换两侧再跑一遍。另有 27 个 Go 不会输出的非法字符串,在两侧位置各测一次,都应保留补丁。

## 未运行

D01 全套、全量 Desktop 回归、Vite 生产构建、WKWebView、Core 内部审核、TB2 与付费模型均未运行。

## 文件

- `logs/01-04`
- `probes/opus-a01-timestamp-differential.review.test.ts`
- `probes/go-time-json-pairs.main.go.txt`(生成器,go1.26.5,`math/rand/v2` PCG 固定种子)
- `probes/go-time-json-pairs.json`
- `SHA256SUMS`

复现方法:把探针复制到 `frontend/test-results/`(已被 gitignore),设置 `OPUS_A01_PAIRS=<pairs.json>`,然后运行 `npx vitest run`。
