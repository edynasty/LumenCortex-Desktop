# Finding 台账 · Sol 定向复验

仅对 `5fdc0525` 生效。正式历史编号以 `8ca6d8c0782dfcea407845fa5d894aef529620e9` 为准；本表不回写历史。

| ID | 等级 / 归属 | 决定 | 证据与回签 |
|---|---|---|---|
| `OPUS-R5-D01` | P1 / 原 Finding Owner Opus | `FIX_CONFIRMED`（仅 Desktop 可控部分） | `92658142` / `e4c7041a`；原探针 4/4，但不能把无重读而 stale 当成已比较真实漂移的证明。真实 Git/Core 重读、撤权、合法删除和同一确认并发单次消费分别验证，见日志 02/04。Core 原子条件另列。 |
| `OPUS-R5-A01` | P2 / 原 Finding Owner Opus | `PARTIALLY_FIXED` | `87379aea` / `a6beefbc`；原探针 3/3、生产组合 13/13；同一毫秒内两个不同 Core 时间仍会令旧行覆盖较新的权威行。下行记录本次反例，不再把同一问题计作两项独立阻塞。 |
| `OPUS-R5-A01` · 精度残项 | P2 / 本反例 Owner Sol | `OPEN`，阻塞本轮有条件 PASS | 候选 `5fdc0525`，`useWorkspaceController.ts:75–85,111–113`。快照先发出，线程补丁先提交，快照随后安装；旧 `interrupted` 行 `.1231Z` 覆盖较新 `running` 行 `.1239Z`，但 `activeRuns` 正确发布 r2。不同毫秒对照绿。见 [原样探针](probes/a01-row-time.review.test.tsx) / [日志](logs/05-a01-row-time.log)。最小修正为保留有效 Core 时间精度并验证实际合并；修复提交：无（本轮只读）。任何实施须另获授权，完成后由其他审核者回签。 |
| `DT04-CR-19` | Core / Gate A | `PARTIAL_BLOCKED_BY_CORE_DT04_CR19` | 默认和 KeepBranch 没有可在 Core 锁内比较的完整确认身份。规划侧按既有 CR-19 跟踪；不能用 Desktop 检查替代 Core 原子条件。 |
| `R3-SOL-03` / `DT04-CR-18` | Core / Gate B | `HB_S08_FINAL_GATE_BLOCKED_BY_CORE_DT04_CR18` | 候选启动 Scheduler 副作用边界不变，不重开 Core 独审。 |

## Neon Round 5 交叉索引（`83ffa057a8cc1cf0a09ef6590798b7f85372890b` → 正式）

| Neon 编号 | 正式编号 / 等级 | 对应事项 |
|---|---|---|
| `R4-SOL-01` | `R3-SOL-01` / P1 | Hub 重放被误计为进展，不是 Workspace 投影。 |
| `R4-SOL-02` | `R4-SOL-03` / P2 | Host 拒绝按文本分类。 |
| `R4-SOL-03` | `R3-SOL-05` / P2 | Steer 幂等保护和去重容量。 |
| `R4-SOL-04` | `R4-SOL-02` / P2 | Live 游标越过失败 History 页。 |
| `R4-SOL-05` | `R4-SOL-01` / P1、`R4-SOL-04` / P2 | Workspace owner 回滚、删除行复活分别归类。 |
| `R4-SOL-06` | `R4-SOL-05` / P2（高风险） | Delete/Remove 目标漂移；local Discard 来自 Round 5 工作包 D 子项，不新增 Round 4 编号。 |
| `R4-SOL-O1` / `R4-SOL-O2` | 同编号 / 观察、治理漂移 | Review 草稿；调用清单。 |
| `R3-SOL-03` | 同编号 / P1 Core 阻塞 | DT04-CR-18。 |

`NEON-R5-OBS-01/02/03` 仍是观察，不改级别或另立 Finding。`OPUS-R5-D01` 属 `R3-SOL-07` / `R4-SOL-05` 目标身份链；`OPUS-R5-A01` 属 `R3-SOL-02` / `R4-SOL-01` 状态归属链。上述关联不等于改写原 ID，也不等于全量重签历史独审。
