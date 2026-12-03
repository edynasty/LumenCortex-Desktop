# Gate B 待满足条件

**HB_S08_FINAL_GATE_BLOCKED_BY_CORE_DT04_CR18**。R3-SOL-03 仍为 P1，Core 9ccc2007 的独立接受结论继续有效。

Round 3 的真实 Embedded 探针返回 B 打开 CANCELLED，A 仍为 owner，同时 B 的一次性 Scheduler 计划已持久化为 fired，fire_count=1，Job 已接纳。此证据没有证明 Job 执行完成。归档的原始 [探针](https://github.com/edynasty/LumenCortex-Desktop/blob/155d59b5e5c20908ed1181a8bc78d26c4dda30af/bench/evidence/desktop-hb-s08-sol-round3-review-20261203/probes/scheduler-failed-open.review.go.txt) 和 [原始日志](https://github.com/edynasty/LumenCortex-Desktop/blob/155d59b5e5c20908ed1181a8bc78d26c4dda30af/bench/evidence/desktop-hb-s08-sol-round3-review-20261203/logs/08-scheduler-failed-open.log) 均保留，哈希见 [取证日志](logs/01b-validation-provenance.log)。Neon 的 Round 4 实施者日志 10b 在冻结候选确认同样副作用，exit 1。本轮不重复已确证的探针。

Round 4 在 Runtime 的两条 open 分支继续直接使用 lcx.Open，未新增跳过 Scheduler 或重写 go.mod、go.sum 的改动。CR-18 文档将依赖标为 P1。关闭候选或取消 context 不能撤销已经持久化的 claim。

1. Core 先以精确 Commit/Tree 正式接受 CR-18。契约应允许候选准备、握手、状态预检与带副作用的 Scheduler 启动分离，从而在 owner 提交前对此路径没有 durable claim、Job/Run。
2. Desktop 另获授权后最小接线。固定实际 Core 依赖，只有候选通过校验且正式成为 owner 后才激活调度。明确并发切换、Close、取消、同 canonical root debug rebuild、重复激活和激活失败的语义。
3. 真实双 Workspace 复跑原始失败打开探针。A 保持工作、Run、流与资源 owner，B 持久状态仍未消费且无接纳 Job。覆盖跨根和同根重建中候选失败的窗口。
4. 正向集成证明成功切换后一次性计划按既定策略只启动一次，正常调度没有被禁用。重复打开与关停保持现有生命周期。保存真 Core 的 race、持久回读与定向消费者证据。
5. 最终裁决在 Gate A 与 Gate B 均独立通过后另行提交。本轮仅签发 Gate A 裁决，HP-P2 依 Owner 既有授权。
