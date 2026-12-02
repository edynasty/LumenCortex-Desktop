# HB-S08 冻结场景：Desktop 整改增量复核

`通过` 限所列观察；`继承` 指未变化的已验收边界；`REVISE` 不因总回归绿而放行。编号对应 [逐项账本](FINDING_REVALIDATION.md)，日志见 [执行记录](VALIDATION_RESULTS.md)。

| 场景 | 判定 | 消费者证据 |
|---|---|---|
| WS-01 | REVISE | 真实 canonical/alias 同 Run、Host/Hub 和 PTY 保留；失败回滚。SR-01 使 debug 空闲检查与 admission、App 并发 owner 尚不能接受。 |
| SES-01 | REVISE | 真 Host create/list/get/presentation、分 3 页、删除后读取拒绝绿；local 超长输入零行、持久后行读取失败身份可见；Worktree create 与历史删除并发分别见 SR-06/07。 |
| SES-02 | REVISE | 真 Host receipt、durable history 和消息，三类结构化拒绝；原 ID 不重发。Hub 单独的忠实 Retry 仍未证明（SR-08）。 |
| SES-03 | 通过 | 线程 Stop、任务卡 Stop、Timeline worker Stop 消费结果；界面不把 requested 当结束。真实精确单 Run Stop 走已登记 Embedded Hub 控制，Host 子树走 preview/apply；不要把前者说成 Host 路径。 |
| SES-04 | 通过 | `06` 实际 OS 子进程退出后再开并继续；一个单独子入口设计性 SKIP。 |
| APR-01 | REVISE | 同 basis 的真实审批、批准后正常运行绿；未知提示改正，仍有 SR-05 的入口/读失败缺口。 |
| PERM-01 | 通过（分层） | UI r3/r4 重放并显式保存；真实 Host CAS、撤权、禁用后工具不运行。并发 rebase 测试在组件层，不是同一条真机交错。 |
| PERM-02 | 通过 | 真只读 policy 拒写，未知 policy 拒绝。 |
| TAB-01 | 通过 | Chromium 真实壳层 + bridge stub 检查零控制/修改调用；独立打包 WKWebView 2/2：同 Run 经 Agents→IDE→Agents、关 Tab 后继续，最终 completed，重开完整 `part 39`。对普通 DOM 交互成立，不证明 AppKit/TCC/前台快捷键。 |
| HB-UNK-01 | 通过 | `24` 未知阶段与原因中性分组；不是 Core 任意未来枚举兼容声明。 |
| LIFE-01 / LIFE-02 | 顺序主路径通过；并发 REVISE | 真实不同 workspace 切换与 Embedded app shutdown 中止正在运行的请求、无 daemon detach。并发跨层收尾见 SR-01。 |
| HB-RC3-01 / 02 | 通过 | 193 个唯一 Wails 方法；真实 Go 源比对、三份清单生成结果、wire DTO、schema identity。18 个已迁移不是 193 个全部迁移。 |
| HB-RC3-03 / 04 | 通过（继承与回归） | 旧记录以角色与 origin 解析 runtime notice / task result；真实 `MessagePage` 与可信旧 `RecentMessages` 证据分开。无新的附带 ACK 声明。 |
| HB-RC3-05 | REVISE | child 页头 Start/Resume 和结果 Retry 已移除，但 Timeline 仍发普通 Hub Retry、composer 可发普通 Continue。Core 保持 fail-closed；父任务 `StartProposedTask` 仍经原 authority。见 SR-09。 |
| HP-P1C · Delete | REVISE | Host real revoke/dirty/stale/redelete guard 保持、无 Runtime delete fallback；UI 对交错目标仍缺完整请求身份（SR-04）。没有错误删除实证。 |
| HP-P1C · canonical root | 已证原 alias 安全边界 | 别名重指前后同一 Core/Checkout identity 的真实 probe；只在主动打开新目标后项目变更；独立于 SR-01 并发重建问题。 |
| HP-P1C · stream/history | REVISE | Host tracker 绑定 instance/filter/schema 和 scope；超版本 EventsHistory 页拒绝。恢复原丢通知反例转绿，但打开失败/尾部丢失、早到 Steer 重现。`DT04-CR-16` 只要求能稳定关联 accepted command 与 durable applied，Core 不改。 |
| V12-01 · presentation | 通过（同进程） | 同进程互斥与运行中归档拒绝，NEON-F05 本地化修正；跨进程原子性承接既有 Core 交接，未重新审。 |

## Governance 尺度

`GetHealth` 从 `useStorageHealth` → typed bridge → `App.GetHealth` → `Runtime.Health` → `Engine.Health`，登记为只读 Embedded transition (`DT04-CR-14`)；不是新迁移方法。`ControlHub` Retry 新增行读取的 Host 调用已登记。函数成员 hook（含 `providerHook`）、interface credential Store、`eventKnown` 等的当前赋值为测试 seam / Desktop predicate / 已列 provider 入口；不为这些边界建设通用扫描器。文档 §4.15 正确归因温度；§4.20 的“逐项红绿”与“§4.21”不能代替实际红日志，§4.16/§4.13 的旧恢复说明非现行为，§4.20 Retry 限制保证应在整改一并更新。
