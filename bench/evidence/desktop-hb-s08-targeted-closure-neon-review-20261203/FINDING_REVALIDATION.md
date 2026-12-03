# HB-S08 Targeted Closure (`5fdc0525`) — Finding 独立复验与正式编号核对（Gemini 4 Neon）

- **生产候选**：`5fdc0525262153ba3ccf74745d5287a61cfe3b41`（Tree `6a4184556bcfd6e448f7c25203a62e76b0c64359`）
- **证据提交**：`986645c53e3c25a2859a03aa50a68f1870cfae38`
- **正式 Finding 台账基准**：Sol Round 4 独立审核 `8ca6d8c0`（`FINDING_REVALIDATION.md`），与 Opus Round 5 独立审核 `02f1d28d` 新增的 `OPUS-R5-D01`、`OPUS-R5-A01`；不改写历史报告，不重复创建 Finding ID。

---

## 1. 本轮定向整改 Finding 独立复验结论

| 正式 Finding ID | 严重度 / 来源 | 修复提交（`975a1a51..5fdc0525`） | 独立复验依据 | Neon 独立处置状态 |
|---|---|---|---|---|
| `OPUS-R5-D01` | P1（Opus `02f1d28d`；属 `R3-SOL-07` / `R4-SOL-05` / `DT04-CR-19` 一族） | `92658142`、`e4c7041a` | Desktop 侧 10 项要求全部独立验证通过：源码审阅 + 独立并发/授权/迟到旧读探针 `TestNeonTC_*`（3/3 `-race`）+ 原 Opus D01 探针（4/4 `-race`）+ 真实 Git/Core 矩阵与 App 边界（`-race` 全部 PASS）+ 实桥 UI 探针 #1/#2（`logs/01`–`03`）。同时独立复跑 `TestOpusTCResidualWindowAfterRereadIsCoreCR19`（预期 FAIL）确认重读后至 Core 执行间的 TOCTOU 窗口仍在 | **`DESKTOP_CLOSED_RESIDUAL_PARTIAL_BLOCKED_BY_CORE_DT04_CR19`** |
| `OPUS-R5-A01` | P2（Opus `02f1d28d`；属 `R3-SOL-02` / `R4-SOL-01` 一族） | `87379aea`、`a6beefbc` | 源码审阅确认 `useWorkspaceController` 快照/补丁分离、`keepNewerRows`、`MAX_RETAINED_PATCHES=64` + `snapshotFloor`、`useSessionMaintenanceActions.ts:83` 经 `capture()` 提交；独立实证 `workspaceCommit.a01.composition.test.tsx` 在 `975a1a51` 为 10/13（3 项红灯，`logs/05`）、在 `5fdc0525` 为 13/13 绿灯 + 原 Opus A01 探针 3/3 + 实桥探针 #3 PASS（`logs/03`） | **`CLOSED_INDEPENDENTLY_VERIFIED`** |
| `R3-SOL-03` (`DT04-CR-18`) | P1 Core Blocker（Gate B） | 本轮未改动 Core | 独立复跑 `TestR3A3_Core9ccc200_OpenStartsSchedulerBeforeReturn`（`-race`，`logs/02`）继续确认 Core `9ccc2007` `lcx.Open` 返回前执行 `applyMissed` | **`HB_S08_FINAL_GATE_BLOCKED_BY_CORE_DT04_CR18`** |

---

## 2. Finding 编号治理核对（核实 Opus `FINDING_DISPOSITION.md` §6 对照表）

本审核者已逐条比对 Sol Round 4 正式台账 `8ca6d8c0:bench/evidence/desktop-hb-s08-sol-round4-review-20261203/FINDING_REVALIDATION.md` 与 Opus `986645c5:FINDING_DISPOSITION.md` 中的编号映射表，**确认 Opus 的映射完全准确**。历史提交 `83ffa057` 不作改写；本轮及后续统一采用 `8ca6d8c0` 正式编号与严重度：

| 正式编号（`8ca6d8c0`） | 正式级别 | 主题 | Neon `83ffa057` 历史对照号 | 本轮状态 |
|---|---|---|---|---|
| `R3-SOL-01` | P1 | Hub Stream 重放续期循环（Round 4 局部） | `R4-SOL-01` | 继承已独立验证关闭（`975a1a51` 未改动该域） |
| `R3-SOL-02` / `R4-SOL-01` | P1 / P1 | Workspace 所有权 / 旧 State 回读；本轮扩展 `OPUS-R5-A01` | `R4-SOL-05`（部分） | `R4-SOL-01` 与 `OPUS-R5-A01` 均独立验证关闭 |
| `R3-SOL-03` (`DT04-CR-18`) | P1（Core 阻塞） | `lcx.Open` 返回前无条件启动 Scheduler | `R3-SOL-03` | **`HB_S08_FINAL_GATE_BLOCKED_BY_CORE_DT04_CR18`** |
| `R3-SOL-04` / `R4-SOL-02` | P2 / P2 | 更新 Live 游标跳过失败历史页 | `R4-SOL-04` | 继承已独立验证关闭 |
| `R3-SOL-04` / `R4-SOL-03` | P2 / P2 | 历史拒绝按文本分类 | `R4-SOL-02` | 继承已独立验证关闭 |
| `R3-SOL-05` | P2 | Steer / 持久事件去重有界与防重放 | `R4-SOL-03` | 继承已独立验证关闭 |
| `R3-SOL-06` / `R4-SOL-04` | P2 / P2 | AllSessions 墓碑复活与容量围栏 | `R4-SOL-05`（部分） | 继承并复验通过（`logs/03`） |
| `R3-SOL-07` / `R4-SOL-05` | P2（高风险） | Delete/Remove 目标绑定与漂移；本轮扩展 `OPUS-R5-D01` | `R4-SOL-06`（含工作包 D `wpd-local-discard-gap`） | Desktop 预检查与重读消耗闭环已独立验证；Core 原子 CAS 保持 **`PARTIAL_BLOCKED_BY_CORE_DT04_CR19`** |
| `R4-SOL-O1` | 观察 | Review 同线程草稿被旧回执误清 | `R4-SOL-O1` | 继承已独立验证关闭 |
| `R4-SOL-O2` | 治理漂移 | `frontend-call-map.json` 同步 | `R4-SOL-O2` | 本轮再次验证 0 差异（`logs/01`） |

---

## 3. 原样 Round 4 探针结果与失败分类（绝不计 PASS）

在 `5fdc0525` 上直接从 `8ca6d8c0` 提取全部 3 个原样 Round 4 探针（零修改）执行（`logs/04-verbatim-round4-probes-on-5fdc0525.log`），汇总为 **10/12 PASS + 2 项失败（不计 PASS）**：

1. **`projection-round4.review.test.tsx`**：**5/5 PASS**。
2. **`hub-round4.review.test.ts`**：**5/6 PASS + 1 项失败**（第 91–93 行原始字符串 `'NOT_SUPPORTED: ...'` mock 绕过结构化 `HostEventsHistoryError` —— **Round 5 旧接口差异**，不计 PASS）。
3. **`delete-round4.review.go.txt`**：**0/1 FAIL**（同一测试函数内出现两处预期失败，均不计 PASS）：
   - **第 30 行（Round 5 旧接口差异）**：断言裸 `errors.Is(err, ErrDeleteTargetStale)`，实测 `err=<nil> dispatch=0`（Round 5 改为 typed `WorktreeRefusalStale`）。
   - **第 37 行（本轮 D01 新增重读协议差异）**：单次 `InspectSessionWorktree` 后未重读即调用 `DeleteSessionBound`，按本轮 D01 协议被拒为 `Refusal!=nil, dispatch=0`。同一场景按新重读协议（先 `InspectSessionWorktree` 再 `DeleteSessionBound`）已在 `TestNeonTC_D01DistinguishesHostGrantRefusalFromPreDispatchStale` 与 `TestR5DeleteRefusesChangedCheckoutBeforeDispatch` 中独立验证恰好 1 次到达 Host 授权边界并返回 `PERMISSION_DENIED`（`logs/02`）。
