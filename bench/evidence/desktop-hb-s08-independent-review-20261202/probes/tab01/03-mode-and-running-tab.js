// @timeout 60000
// @screenshot tab01-reopened
const goal = "[slow] independent TAB-01";
const tabs = () => probe.qa('.lc-window > .toolbar [role="tab"]');
const tab = () => tabs().find(el => (el.getAttribute("aria-label") || "").startsWith(goal));
probe.click(tabs()[0]);
await probe.wait(() => probe.exists(".new-thread textarea"), { label: "new-thread composer" });
probe.type(".new-thread textarea", goal);
await probe.wait(() => !probe.q(".new-thread .send-btn").disabled, { label: "send enabled" });
probe.click(".new-thread .send-btn");
await probe.wait(tab, { label: "session tab" });
const row = await probe.wait(async () => (await probe.api.GetState()).sessions.find(s => s.goal === goal), { label: "session row" });
const run = async () => (await probe.api.GetState()).activeRuns.find(r => r.sessionId === row.id);
const original = await probe.wait(async () => (await run())?.runId, { label: "live run ID" });
const mode = name => probe.q(`.mode-switch [data-mode="${name}"]`);
const switchTo = async name => {
  probe.click(mode(name));
  await probe.wait(() => mode(name)?.getAttribute("aria-checked") === "true", { label: `${name} mode selected` });
  return (await run())?.runId === original;
};
const sameInIDE = await switchTo("ide");
const sameBackInAgents = await switchTo("agents");
probe.click(tab().querySelector(".tab-close"));
await probe.wait(() => !tab(), { label: "running tab closed" });
const sameAfterClosing = (await run())?.runId === original;
await probe.wait(async () => !(await run()), { timeout: 40000, label: "run settled unaided" });
const finished = (await probe.api.GetSession(row.id)).status;
const sidebar = () => probe.qa(".thread-row").find(el => (el.getAttribute("aria-label") || "").startsWith(goal));
probe.click(await probe.wait(sidebar, { label: "persisted sidebar row" }));
await probe.wait(() => tab()?.getAttribute("aria-selected") === "true", { label: "closed tab reopened" });
const reply = await probe.wait(() => probe.text(".msg-assistant")?.includes("part 39"), { label: "complete persisted reply" });
return { sameInIDE, sameBackInAgents, sameAfterClosing, finished, reply,
  pass: sameInIDE && sameBackInAgents && sameAfterClosing && finished === "completed" && reply };
