# Round 5 Finding 处置（实施者）

候选：Desktop `975a1a511c2420198286374a3168296fa3e19a2b` × 固定 Core `9ccc20075de0f07d472e2d250348a4cb66df616c`。原始 Finding、严重度、发现者与独立结果以 Round 4 `8ca6d8c0782dfcea407845fa5d894aef529620e9` 的 `FINDING_REVALIDATION.md` 为准；这里不覆写独立裁决。源代码整改提交为上述 Desktop 候选。表中「自验」均待独立审核。

| ID | Round 5 处置及证据 |
|---|---|
| R3-SOL-01 / R2-SOL-02 / SR-02 / HB-D02 / HBS08-NEON-F06 | 自验：受控重复投递、升级到完整 Hub 消费者后的预算耗尽、健康流续预算及手动恢复。原 R4 replay 由 9 次仍未耗尽变为 PASS；健康控制仍通过。 |
| R3-SOL-02 / R4-SOL-01 / R3-SOL-O2 / SR-05 / HB-D07 | 自验：原 A→B 旧 State 探针绿色；`useWorkspaceProjection.r5.test.ts` 验证反序读取、A→B→A、同 ID 与排队旧 Runtime 通知。历史 partial approval / transcript 探针继续通过。 |
| R3-SOL-03 / DT04-CR-18 / R2-SOL-01 / SR-01 / HB-D01 / HB-D10 / HBS08-NEON-F02 | 资源所有权和 Debug 重开沿用已验证约束，历史 Go 与冻结定向 race 通过。候选打开的 Scheduler 副作用仍为 Core Gate B 阻塞；旧红证据未改、未重跑。 |
| R3-SOL-04 / R4-SOL-02 | 自验：原 c6 失败后 Live c20 的探针绿色；包括回到 c6、完成后续页、无新 Live 自动恢复、预算耗尽手动续读。 |
| R3-SOL-04 / R4-SOL-03（NOT_SUPPORTED 分支） | 原样探针仍红：直接 mock 已迁移 bridge 的字符串拒绝，没有生产 DTO 的 `retry`。新 Go Host/App 与 TS bridge、完整 Hub 结构化探针通过：`NOT_SUPPORTED/never` 终止、未知 required 不推进。 |
| R3-SOL-04 / R4-SOL-03（UNAVAILABLE 分支） | 原样探针绿色。生产型探针另外证明 `UNAVAILABLE/after_reconcile` 即使说明含权限字样也按稳定字段处理；schema、权限、scope 和 cursor/reset 仍按契约处理。 |
| R3-SOL-05 / R2-SOL-03 / SR-03 / HB-D03 | 自验：原同 owner Reset 后重复 Steer 探针绿色；普通高量事件、专用容量和饱和诚实降级继续通过。组件重挂载/旧流拒绝已定向测试，不等于跨 Core 实例复播实证。DT04-CR-16 保留。 |
| R3-SOL-06 / R4-SOL-04（容量裁剪） / R2-SOL-05 / SR-07 / HB-D13 | 原非活跃条目容量淘汰后旧行返回：绿色。上限为 2000 ID／workspace，不通过扩容替代时序。 |
| R3-SOL-06 / R4-SOL-04（普通交错） | 原旧 State 迟于完整分页返回：绿色。新增同一生产组合中 State／分页同时迟到，只有新读取可提交。 |
| R3-SOL-06 / R4-SOL-04（溢出回读失败） | 原压力探针绿色：继续隐藏已失效 live 投影。2001 行为压力夹具，不是实时 WorkspaceState 的可达大小。HB-D15 保留 5000 cap 测试（恰好、越界及还有页）。 |
| R3-SOL-07 / R4-SOL-05 / R2-SOL-04 / SR-04 / HB-D04 | 部分关闭。原样 Go 探针 `dispatch=0`、新确认仍到 Host grant，旧断言仍期待 Go 裸错误而候选返回 typed `stale`。`TestR5DeleteRefusesChangedCheckoutBeforeDispatch` 等在新契约下通过；凭证绑定 operation、双 workspace/Git、A→B→A、Host 拒绝及 digest 路径通过。Core 同 branch 清理缺原子身份比较：`PARTIAL_BLOCKED_BY_CORE_DT04_CR19`。 |
| R4-SOL-O1 | 原新 Review 草稿被旧回执清空的探针绿色；以 workspace、session、草稿版本识别。 |
| R4-SOL-O2 / HBS08-NEON-F05 | 193 Wails bindings；Go manifest/allowlist 测试通过，正式生成器零差异；两项 Core 类型计数与两个 caller 清单条目已同步。 |

以上逐一映射 Round 4 的 10 个原失败断言：Hub 四项（含两种错误各自）、投影五项（含 Review 观察）、Delete 一项。现有三份原样 Round 4 探针为 10/12 PASS；两项原接口断言保留 RED，标准生产协议替代证据另列。不得将 10 项原断言当作 10 个独立生产缺陷。

其他历史 ID 不重判：SR-06 / HB-D11 的真实创建结果原历史 Go 探针仍通过；HB-D05、HB-D06、HB-D08、HB-D09、HB-D12、HBS08-NEON-F01/F03、SR-09 继承未受影响结论；SR-08 / HB-D14 / HBS08-NEON-R-F01 保留 CR-17 安全拒绝；HBS08-NEON-F04 延续实现测试与独立验证分栏；R3-SOL-O1/O3/O4/O5 继承上一轮证据等级。具体原 ID 对照沿用 Round 4 台账，不把未重跑场景标为本轮通过。
