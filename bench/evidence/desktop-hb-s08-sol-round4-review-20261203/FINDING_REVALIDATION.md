# Round 4 Finding 台账

冻结对象为 21904818 × 9ccc2007。老 Finding 保留原 ID 和 owner。新增子项由 Sol 首报并登记为 owner，尚无整改提交或独立绿灯，实施需另有授权。下表的源码定位相对于冻结 Desktop。

| Finding | 独立状态 | 实证、影响和回签要求 |
|---|---|---|
| R3-SOL-01 · P1 | PARTIALLY_FIXED | 历史 Opened→Resync、重复 Opened、长健康流、手动单在途及代次控制转绿。useHubStream.ts:297–315 仅以批非空清预算，无法知道 useAgentHub.ts:257–275 是否去重丢弃。局部生产 hook 重试探针保有 c1，重放事件仅产生一次消费效果，之后仍观察到 9 次订阅且未耗尽。该探针控制回读 token。全 Hub 早期夹具无法保持 c1，见验证结果。回签要在生产组合中证明无进展的失败、重放、hole 路径共享有限预算，耗尽后轮询不重启，健康与手动恢复仍有效。 |
| R3-SOL-02 · P1 | PARTIALLY_FIXED | 原 partial B approval、同 ID、四域及 A→B→A 选择探针通过。R4-SOL-01 证实 useRuntimeEvents.ts:27–41 的旧回读绕过整个线程分片的 owner 来源，回写旧 Workspace。回签需生产状态单调接受新 owner，旧事件及旧 state 回执均不能覆盖，首帧及四域使用稳定 owner。 |
| R3-SOL-03 · P1 / DT04-CR-18 | BLOCKED_BY_CORE | 已有真实一次性计划被失败打开消耗的证据。单列 Gate B，参见 [Gate B](GATE_B_PENDING_REQUIREMENTS.md)。 |
| R3-SOL-04 · P2 | PARTIALLY_FIXED | 原 c6 瞬时失败、零 Live、退避有界及手动续读通过。R4-SOL-02/03 证实 Live 可抢占恢复游标和字符串分类错误。回签需固定待补页位置直到消费完成，分别传递稳定 terminal/reset 与 transient 语义，覆盖切换期间迟到页和有、无 Live 的恢复。 |
| R3-SOL-05 · P2 | PARTIALLY_FIXED | 5000 普通事件、4096 满容重放、4097 诚实 eventsLost、同 owner Reset 后幂等通过。源码中 useAgentHub.ts:209–215,340–357,637–655 的 steerTexts 与 unidentifiedAppliedEpoch 无统一回收上限。退出再进入会丢失保护，现有清空和重新订阅到最新通常避开旧 durable 事件，尚无真实跨实例重放复现（EVIDENCE_INSUFFICIENT）。回签需证明重放范围与保护寿命匹配，辅助表有界，在无法确认时保持诚实 unknown。精确命令关联仍由 DT04-CR-16 承担。 |
| R3-SOL-06 · P2 | PARTIALLY_FIXED | 两种历史反例和当前 live/fetched 引用、跨工作区、5000 capped 控制通过。R4-SOL-04 证实普通无压力交错仍复活已删行，两条容量扩展夹具也失败。回签需用明确的快照归属与先后保证晚到旧数据失效，完成或失败的权威回读均不能放回不可信投影，同时保持内存与显示上限。 |
| R3-SOL-07 · P2（高风险数据边界） | PARTIALLY_FIXED | 同 ID 的 A→B 和 A→B→A，缺绑定的 Wails 拒绝、正确绑定、参数不匹配、撤权和 stale digest 控制通过。R4-SOL-05 证实 operation 字段不等于 inspection 授权，旧 checkout 仍可到 Host。回签需当前 checkout 与检查时的 operation 在同一保护边界下核对，并保持注册路由和授权。 |

## Round 4 子项

| ID / 严重度 | 触发与实际影响 | 根因与最小回签 |
|---|---|---|
| R4-SOL-01 · P1 | [V06b](logs/06b-projection-round4.log) 真实生产组合 hook。A 的 session.complete 触发 State 读取，B 已打开并显示 B rows 后，A 回读令 UI 的 Workspace、generation、rows 全部倒退。观察到投影串台，未观察到跨项目写。 | useRuntimeEvents.ts:27–41 直接提交旧 bridge.state()，useWorkspaceController.ts:138–164 独立提交 Open。按真实 owner/代次拒绝迟到响应，并让 Runtime 事件到达时携带可验证的 owner。App emit 前的代次检查可拦住部分旧消息，覆盖不了已发出的读取或已排队 Wails 消息。后一窗口 EVIDENCE_INSUFFICIENT。 |
| R4-SOL-02 · P2 | [V05c](logs/05c-hub-round4.log) c1…c5 成功，c6 失败后 Live 带 c20，下一次从 c20 读取。独立探针控制 Wails 输入；原无 Live 正向仍绿。 | useAgentHub.ts:397,456–484,498–503 从共享 applied ref 取恢复起点，useHubStream.ts:378 允许视图回读推进。固定待补游标，证明先完成缺失段且不重复应用。 |
| R4-SOL-03 · P2 | [V05c](logs/05c-hub-round4.log) 用 Wails 字符串形态注入稳定码。NOT_SUPPORTED 标准消息被重试六次，eventsLost 为 false。UNAVAILABLE 的说明含 permission denied 时只请求一次、错误清游标且 eventsLost 变 true。 | useAgentHub.ts:43–81 对整个 Message 做字符串包含匹配。Desktop adapter 应依据 hostapi.Code/Retry、Go sentinel 与结构化 reset 分流，或至少从稳定边界提取精确枚举。后端真实 scope/reset、未知 required 拒绝仍绿。 |
| R4-SOL-04 · P2 | [V06b](logs/06b-projection-round4.log) 普通删除、live 乐观剪除、完整列表确认、旧 State 后到，行复活。额外容量测试显示非活跃条目被裁剪后也复活，活跃溢出重载失败后新引用可放回旧行。最后一项 2001 live rows 是压力夹具，实际 WorkspaceState live 页上限 100，未声称原生可产生超大 live 页。 | useAllSessions.ts:93–133,203–245,264,302–325 缺少真实 live 读取序号，invalidatedLive 只确认数组引用。使用读取次序与已确认删除边界淘汰，在仍不可信时作废投影并维持 bounded 状态。 |
| R4-SOL-05 · P2（高风险） | [G07](logs/07-delete-round4.log) 真实临时 Git/Core 用合法 attach 把已检查的 local session 改为 worktree。旧 bound Delete 到 Host 前计数为 1，由撤销 grant 拒绝，持久状态未变。正常 CLI 有同类 attach 路径。 | worktree.go:363–395 只比较缓存 token 字段与入参，未验证当前 checkout，空 path 跳过比较。token 记录不含 operation，mode 只与调用方法互校验（源码证据）。Runtime.mu.RLock 同段保护 Desktop owner 交换，不能替代 Core 对 checkout 的原子前提。回签需 stale 请求不进入 mutation，合法请求仍遵守 Host grant 和 digest，Remove 保持已登记 Embedded seam。 |
| R4-SOL-O1 · 观察 | [V06b](logs/06b-projection-round4.log) 延迟的同线程 sent 回执把之后输入的新草稿清空。跨线程 A→B 草稿正向控制通过。 | ReviewWorkspace.tsx:245–257 只比较 sessionId，按提交时 draft revision 认领成功回执。route 未显式用 workspace generation key，跨项目同 ID 的同实例保留未独立证实。 |
| R4-SOL-O2 · 治理漂移 | [G08](logs/08-binding-map.log) 193 枚举与 direct allowlist 全绿，生成器显示四处 metadata 差异。 | 更新两处 Core 类型计数、GetEventsHistory 与 GetState caller 元数据，重新生成后应零差异。没有看到新增绑定或未登记直连。 |

## 历史关联

- R2-SOL-01 / SR-01 保留 owner 资源释放已闭合部分。HB-D01、HB-D10、HBS08-NEON-F02 的 CR-18 风险仍按 R3-SOL-03 单列。
- R2-SOL-02 / SR-02 / HB-D02 / HBS08-NEON-F06 对应 R3-SOL-01/04。R2-SOL-03 / SR-03 / HB-D03 对应 R3-SOL-05。DT04-CR-16 的精确关联采用 DEFERRED_WITH_SAFE_BOUNDARY，前提是诚实 unknown。
- R2-SOL-04 / SR-04 / HB-D04 对应 R3-SOL-07。SR-05 / HB-D07 对应 R3-SOL-02。R2-SOL-05 / SR-07 / HB-D13 对应 R3-SOL-06。HB-D15 的 cap 控制仍绿。
- SR-06 / HB-D11（创建与真实 ID）复跑保留 FIX_CONFIRMED。HB-D05、HB-D06、HB-D08、HB-D09、HB-D12、HBS08-NEON-F01/F03 的未受影响结论继承。SR-09 的 child 授权继承，R3-SOL-O1/O2 的 UI 草稿与事件另列。
- SR-08 / HB-D14 / HBS08-NEON-R-F01 保留 DT04-CR-17 的安全拒绝边界。HBS08-NEON-F04 实施日志检验与独立执行口径见验证结果。HBS08-NEON-F05 绑定和 allowlist 仍成立，前端 call-map 部分 metadata 另见 R4-SOL-O2。既往 R3-SOL-O3/O4/O5 仍按 Round 3 的证据等级继承。
