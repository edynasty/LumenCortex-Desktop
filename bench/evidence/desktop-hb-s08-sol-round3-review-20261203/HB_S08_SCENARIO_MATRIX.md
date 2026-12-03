# HB-S08 冻结消费者场景 · 独立复验矩阵

G02/G04/G06 = 真 Embedded/App 路径；V03/V07/V09 = 生产 hooks/components、替代 Wails；P05 = Chromium，替代 Wails；N = 实施者实际 WKWebView；H = 已冻结的既往独立证据。各命令/限制见 [VALIDATION_RESULTS](VALIDATION_RESULTS.md)。

| 场景 | 生产路径及证据 | 裁决 |
|---|---|---|
| WS-01 | canonical root、alias、同目录保 Run/Hub/PTY、Debug 空闲重建 G02；候选副作用 G08 另记 | owner 原例 FIX_CONFIRMED；失败打开边界 REVISE |
| SES-01 | Create → Host readback，真实回读/attach 失败保 ID G02；token/cap V03；墓碑 V07 | REVISE |
| SES-02 | startIntent/receipt/history 与转录 G02/G06/H；Retry 限额仍故意不替代 | Run 主路径 PASS；stream/history 另判 |
| SES-03 | stop preview/apply 替代 Run 与真实中止 G02、结构化 status V03 | PASS |
| SES-04 | G02 真子进程退出后重开/继续；N m1-s0 PID 36884→38812；单独 FirstProcess 辅助入口设计跳过 | PASS（进程证据） |
| APR-01 | G02 真 gate，P05 收件箱 1440/560，N m2-a3；V07 部分回读串 transcript | REVISE；审批/Start 权威写主路正向通过 |
| PERM-01 | G02 真实禁工具、Host 能力，G06 撤权；V03 r3/r4 保留他方限制且二次 Save | PASS（分层验证） |
| PERM-02 | G02 本地模型尝试写被拒，未生成文件；typed 失效配置拒绝 | PASS |
| TAB-01 | P05 关运行 Tab、切模式无变更/Stop；H/N 实际 ongoing Run + WKWebView step 15 | PASS（非人工 AppKit UAT） |
| HB-UNK-01 | H/N 未知状态不当作 completed；V03/V07 分开验证 Steer unknown 的边界 | PASS（普通未知状态；Steer 去重另判） |
| LIFE-01 | G02 真切项目停止旧 Run、B 新资源存活；G08 候选未提交仍接纳 job | REVISE（正常切换正向通过） |
| LIFE-02 | G02 App shutdown/Open 串行，真实旧 Run 停止、资源释放 | PASS（Embedded 范围） |
| HB-RC3-01 | G04 193 bindings / direct allowlist / baseline / frontend call-map，GetHealth 为登记读取 | PASS |
| HB-RC3-02 | G02 schema identity | PASS |
| HB-RC3-03 | H/G02 真 MessagePage 顺序、origin，G06 scope；V07 UI owner 错显独立阻塞 | 协议读取 PASS；消费者投影 REVISE |
| HB-RC3-04 | H/G02 Task result 不代 ACK；G02/V03 WorkerMessage 原地 ACK（独立概念） | PASS（已测范围） |
| HB-RC3-05 | G02/V03 普通 child 启动拒绝、合法 parent proposal 启动；Review guard 不丢同线程草稿 | PASS（授权；跨线程反馈另记） |
| HP-P1C · Delete | G06 Host 撤权、stale discard、重复删除；V03 UI 见 B 后拦截；从检查到 mutation 无真实 owner 绑定 | REVISE |
| HP-P1C · Canonical workspace | G02 alias retarget、信任及 checkout 保 canonical，候选副作用另判 | PASS（根身份） |
| HP-P1C · Scoped stream/history | G06 真 scope、filter、gap、required unknown；V07/V09 的游标、去重和重连仍失败 | REVISE |
| V12-01 | H 同进程展示 patch/运行保护；G02 持久展示和读回 | PASS（不声称跨进程原子写） |
