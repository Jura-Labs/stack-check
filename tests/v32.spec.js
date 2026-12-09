// Technology Check 3.2 (Paul, 1 Dec 2026): plain English; the list of tools guided by job, one job at a time; one
// page per tool with big answers; all tools in one grid; the results opening with a health table of the five
// checks, the map outside the detail fold, and a summary whose counts match the lines under them.
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { fresh, step, openDetail, kindsAgree, useTheme } = require("./helpers");

async function own(page, org, tools, extra) {
  await fresh(page);
  await page.evaluate(([org, tools, extra]) => {
    state = blank(); state.mode = "own"; state.org = org; state.loc = "UK"; state.home = "GB"; state.ccy = "GBP";
    state.tools = tools.map((x) => Object.assign(x.lib ? fromLib(BYID[x.lib]) : fromLib(x.custom), x.a || {}));
    Object.assign(state, extra || {});
    state.cur = 0; render();
  }, [org, tools, extra]);
}
const OK = { owner: "Office manager", account: "Organisation", admins: "Two or more", data: "Personal", signin: "Yes", recovery: "Yes", depend: "Important", terms: "Yes", where: "UK, EU or EEA", copy: "Yes", exp: "Yes", value: "Green" };
const ok = (a) => Object.assign({}, OK, a || {});
// Fix (sign-in), Fix (nobody responsible), a decision, This year, and one with no action needed.
const MIX = [
  { lib: "zoom", a: ok({ signin: "No" }) },
  { lib: "trello", a: ok({ owner: "", where: "Elsewhere", based: "Elsewhere" }) },
  { lib: "chatgpt", a: ok({ ai: "Yes", data: "Personal" }) },
  { lib: "sage-accounting", a: ok({ exp: "No", copy: "No" }) },
  { lib: "canva", a: OK },
];
const visibleJobs = (page) => page.$$eval("section.job", (ss) => ss.filter((s) => s.checkVisibility()).map((s) => +s.dataset.job));

// ---------- The list of tools, one job at a time ----------
test("jobs: one job at a time, with Next, Skip and Previous, and the heading and progress for each", async ({ page }) => {
  await fresh(page);
  await page.click("#startNew");
  await expect(page.locator("#pickH")).toHaveText("Find your tools, one job at a time");
  const jobs = await page.evaluate(() => JOBS.map((j, i) => jobQ(i)));
  expect(jobs).toHaveLength(10);
  expect(jobs[0]).toBe("How do you send email, keep shared files and keep passwords?"); // W48-19 review: passwords moved to job 1
  expect(jobs[2]).toBe("How do you keep in touch with supporters and send newsletters?"); // a charity's word
  await expect(page.locator("section.job[data-job]")).toHaveCount(10);
  await expect(page.locator("#jobProgress")).toHaveText("Job 1 of 10.");
  expect(await visibleJobs(page)).toEqual([0]);
  await expect(page.locator("#jobPrev")).toHaveCount(0);
  await expect(page.locator("#jobNext")).toHaveText("Next job (2 of 10)");
  // Each job's section holds its library groups, and only those.
  const groups = await page.evaluate(() => JOBS.map((j, i) => [[...document.querySelectorAll(`section.job[data-job="${i}"] .group > h3`)].map((h) => h.textContent), j[1].filter((g) => LIB.some((l) => l.g === g))]));
  for (const [i, [shown, want]] of groups.entries()) expect(shown, `job ${i + 1}`).toEqual(want);

  await page.click("#jobNext");
  await expect(page.locator("#jobProgress")).toHaveText("Job 2 of 10.");
  expect(await visibleJobs(page)).toEqual([1]);
  await expect(page.locator("#jobH1")).toBeFocused();
  // 3.2 a11y: the heading carries "Job N of 10: " for screen readers.
  await expect(page.locator("#jobH1")).toHaveText("Job 2 of 10: " + jobs[1]);
  await page.click("#jobSkip");
  expect(await page.evaluate(() => state.job)).toBe(2);
  expect(await visibleJobs(page)).toEqual([2]);
  await expect(page.locator("#jobH2")).toBeFocused();
  await page.click("#jobPrev");
  expect(await visibleJobs(page)).toEqual([1]);
  await expect(page.locator("#jobH1")).toBeFocused();
  // Skipping chooses nothing; ticking a chip keeps the job on screen.
  expect(await page.evaluate(() => state.tools.length)).toBe(0);
  const chip = page.locator('section.job[data-job="1"] button.chip[data-lib]:visible').first();
  const id = await chip.getAttribute("data-lib");
  await chip.click();
  await expect(page.locator(`[data-lib="${id}"]`)).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => [state.job, state.tools.map((t) => t.lib)])).toEqual([1, [id]]);
  expect(await visibleJobs(page)).toEqual([1]);
  // The last job has no Next or Skip.
  for (let i = 2; i < 10; i++) await page.click("#jobNext");
  await expect(page.locator("#jobProgress")).toHaveText("Job 10 of 10.");
  await expect(page.locator("#jobH9")).toHaveText("Job 10 of 10: What laptops and phones do people use for work?");
  await expect(page.locator("#jobNext")).toHaveCount(0);
  await expect(page.locator("#jobSkip")).toHaveCount(0);
  await expect(page.locator("#jobPrev")).toBeVisible();
});

test("jobs: a sole trader is asked about clients, a cultural organisation about audiences", async ({ page }) => {
  await own(page, "sole", []);
  expect(await page.evaluate(() => jobQ(2))).toBe("How do you keep in touch with clients and send newsletters?");
  await page.evaluate(() => { state.org = "cci"; });
  expect(await page.evaluate(() => jobQ(2))).toBe("How do you keep in touch with audiences and send newsletters?");
});

test("jobs: Find a tool shows the matching tools in every job, and clearing it goes back to the job", async ({ page }) => {
  await fresh(page);
  await page.click("#startNew");
  await page.click("#jobNext");
  await page.click("#jobNext"); // job 3
  // "zoom" matches Zoom (talking and meeting) and Zoom AI Companion (AI tools): two jobs.
  await page.fill("#findTool", "zoom");
  await expect(page.locator("#jobProgress")).toHaveText("Showing every job that matches.");
  await expect(page.locator(".jobnav")).toBeHidden();
  const want = await page.evaluate(() => [...document.querySelectorAll("section.job")].filter((s) => [...s.querySelectorAll("[data-lib]")].some((c) => c.dataset.find.includes("zoom"))).map((s) => +s.dataset.job));
  expect(want.length).toBeGreaterThan(1);
  const chips = await page.$$eval("[data-lib]", (cs) => cs.filter((c) => c.checkVisibility()).map((c) => [c.dataset.lib, c.dataset.find.includes("zoom"), +c.closest("section.job").dataset.job]));
  expect(chips.length).toBeGreaterThan(1);
  for (const [lib, match] of chips) expect(match, lib).toBe(true);
  expect([...new Set(chips.map((c) => c[2]))].sort()).toEqual(want);
  // Suspected app bug (3.2): every job's section is shown while searching, so the eight jobs with no match show
  // their question heading and nothing under it, below "Showing every job that matches."
  expect.soft(await visibleJobs(page), "only the jobs that match are shown").toEqual(want);
  // A chip found in another job can be ticked from the search.
  await page.click('[data-lib="zoom"]');
  expect(await page.evaluate(() => state.tools.map((t) => t.lib))).toEqual(["zoom"]);
  // Clearing the search goes back to the job the person was on.
  await page.fill("#findTool", "");
  await expect(page.locator("#jobProgress")).toHaveText("Job 3 of 10.");
  expect(await visibleJobs(page)).toEqual([2]);
  await expect(page.locator(".jobnav")).toBeVisible();
});

test("jobs: Something else for this job? adds a tool by hand, on any job, with what it is used for", async ({ page }) => {
  await fresh(page);
  await page.click("#startNew");
  await page.click("#jobNext");
  await expect(page.locator(".s7 h3")).toHaveText("Something else for this job?");
  await expect(page.locator('label[for="newJob"]')).toHaveText("What you use it for");
  await page.click("#addTool"); // no name: an error, nothing added
  await expect(page.locator("#newName")).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#newNameErr")).toHaveText("Type the tool's name first.");
  await page.fill("#newName", "Rota <b>sheet</b>");
  await page.fill("#newJob", "Volunteer shifts");
  await page.click("#addTool");
  expect(await page.evaluate(() => state.tools.map((t) => [t.name, t.job, t.lib || ""]))).toEqual([["Rota <b>sheet</b>", "Volunteer shifts", ""]]);
  expect(await page.evaluate(() => state.job)).toBe(1);
  await expect(page.locator(".s9.chip")).toHaveText("Rota <b>sheet</b> Remove");
  await expect(page.locator(".s9.chip b")).toHaveCount(0); // escaped
  await expect(page.locator("#newName")).toBeFocused();
  await page.click('[data-remove]');
  expect(await page.evaluate(() => state.tools.length)).toBe(0);
});

// ---------- One page per tool, big answers ----------
// The plain questions and their stored values: the same names and values as before 3.2, so the rules are unchanged.
const LEGENDS = {
  account: "Whose name is the account in?",
  admins: "How many people can change its settings and add or remove people?",
  depend: "How much do you rely on it?",
  data: "What do you keep in it?",
  signin: "Does everyone sign in with a second step, such as a code from their phone?",
  copy: "Do you keep your own copy, and have you tried getting it back?",
  value: "Is it worth the money and staff time?",
  fits: "Would you be comfortable if your supporters knew you used it?", // W48-19 review (wording)
};
const bigs = (page) => page.$$eval("fieldset.q.big", (fs) => fs.map((f) => {
  const ins = [...f.querySelectorAll("input[type=radio]")];
  const field = ins[0].name.slice(0, ins[0].name.lastIndexOf("-" + state.tools[state.cur].key));
  return { field, legend: f.querySelector("legend").textContent, values: ins.map((i) => i.value), labels: [...f.querySelectorAll("label.bopt b")].map((b) => b.textContent), all: OPT[field] };
}));

test("big answers: plain questions, every stored value offered, and clicking a card sets the same answer as before", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "xero" }, { custom: { name: "Rota sheet", job: "Volunteer rota", k: "Software" } }, { lib: "win11" }]);
  await step(page, 2);
  let qs = await bigs(page);
  expect(qs.map((q) => q.field)).toEqual(["account", "admins", "depend", "data", "signin", "copy", "value", "fits"]);
  for (const q of qs) {
    expect(q.legend, q.field).toBe(LEGENDS[q.field]);
    // W48-19 review (phase 4b): Xero has two-step sign-in on every plan (our research), so "This tool does not have it"
    // is not offered for it; a tool typed in (below) still offers every value.
    expect(q.values, q.field).toEqual(q.field === "signin" ? q.all.filter((v) => v !== "Not offered") : q.all);
  }
  expect(qs.find((q) => q.field === "data").labels).toEqual(["Nothing about people", "Our own documents", "People's details", "Sensitive details"]);
  expect(qs.find((q) => q.field === "value").labels).toEqual(["Yes", "Partly", "No"]);
  await expect(page.locator("details.moredetail > summary")).toHaveText("More questions (optional)");
  // Clicking each card (the label, as a person would) stores the value the register uses.
  const k = await page.evaluate(() => state.tools[0].key);
  const pickAns = async (f, v) => page.locator(`label.bopt[for="${await page.locator(`input[name="${f}-${k}"][value="${v}"]`).getAttribute("id")}"]`).click();
  const answers = { account: "Organisation", admins: "One person", depend: "Critical", data: "Personal", signin: "Yes", recovery: "No", copy: "No", value: "Amber", fits: "Needs discussion" };
  for (const [f, v] of Object.entries(answers)) {
    await pickAns(f, v);
    await expect(page.locator(`input[name="${f}-${k}"][value="${v}"]`)).toBeChecked();
  }
  await page.fill(`#owner-${k}`, "Treasurer");
  const got = await page.evaluate(() => state.tools[0]);
  for (const [f, v] of Object.entries(answers)) expect(got[f], f).toBe(v);
  // The same lights, action, reasons and next step as the same answers set directly.
  const same = await page.evaluate((a) => {
    const t = state.tools[0], u = Object.assign(fromLib(BYID.xero), a, { owner: "Treasurer" });
    const f = (x) => [safety(x), control(x), exitL(x), x.value, mission(x), action(x), JSON.stringify(why(x)), nextStep(x)];
    return [f(t), f(u)];
  }, answers);
  expect(same[0]).toEqual(same[1]);
  // The recovery question (asked once sign-in is Yes) is a big question too.
  qs = await bigs(page);
  expect(qs.find((q) => q.field === "recovery").values).toEqual(["Yes", "No", "Don't know"]);

  // A tool added by hand: its kind, export and where are big questions with every stored value.
  await page.click("#nextT");
  qs = await bigs(page);
  for (const f of ["kind", "exp", "where"]) expect(qs.find((q) => q.field === f).values, f).toEqual(await page.evaluate((f) => OPT[f], f));
  // Changing the kind redraws the questions and says so.
  const k2 = await page.evaluate(() => state.tools[1].key);
  await page.locator(`label.bopt[for="${await page.locator(`input[name="kind-${k2}"][value="Devices"]`).getAttribute("id")}"]`).click();
  expect(await page.evaluate(() => state.tools[1].kind)).toBe("Devices");
  await expect(page.locator("#askStatus")).toHaveText(/^Questions changed for Devices: \d+ questions now\.$/);
  await expect(page.locator(`input[name="enc-${k2}"]`).first()).toBeAttached();

  // Devices: who owns them, locked if lost and updates, as big questions with every stored value.
  await page.click("#nextT");
  qs = await bigs(page);
  expect(qs.map((q) => q.field)).toEqual(["account", "admins", "depend", "data", "enc", "upd", "copy", "value", "fits"]);
  for (const q of qs) expect(q.values, q.field).toEqual(q.all);
  const k3 = await page.evaluate(() => state.tools[2].key);
  for (const [f, v] of [["enc", "Some of them"], ["upd", "Yes"]]) await page.locator(`label.bopt[for="${await page.locator(`input[name="${f}-${k3}"][value="${v}"]`).getAttribute("id")}"]`).click();
  expect(await page.evaluate(() => { const t = state.tools[2]; return [t.enc, t.upd, t.signin]; })).toEqual(["Some of them", "Yes", "No"]);
});

// ---------- All tools in one grid ----------
test("the grid edits the same answers as the per-tool pages, and its status cell follows them", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "xero" }, { lib: "canva", a: ok() }, { lib: "win11" }]);
  await step(page, 2);
  await expect(page.locator("#toGrid")).toHaveText("Answer all tools in one grid");
  await page.click("#toGrid");
  await expect(page.locator("#gridH")).toBeFocused();
  expect(await page.evaluate(() => state.grid)).toBe(true);
  await expect(page.locator("table.grid tbody tr")).toHaveCount(3);
  const [k0, k1, k2] = await page.evaluate(() => state.tools.map((t) => t.key));
  const stat = (k) => page.locator(`[data-stat="${k}"]`);
  const actOf = (i) => page.evaluate((i) => { const t = state.tools[i]; return essentialsDone(t) ? ACT(action(t)) : "Not answered"; }, i); // 3.5: shown once fully answered
  await expect(stat(k0)).toHaveText("Not answered");
  await expect(stat(k1)).toHaveText("No action needed");
  // Answer Xero in the grid: each radio is named field-key, as on its page, with ids prefixed g-.
  const g = (f, k, v) => page.locator(`label.segopt:has(input[name="${f}-${k}"][value="${v}"])`);
  for (const [f, v] of [["account", "Organisation"], ["admins", "Two or more"], ["depend", "Important"], ["data", "Personal"], ["signin", "No"], ["copy", "Yes"], ["value", "Green"], ["fits", "Yes"]]) {
    await g(f, k0, v).click();
    expect(await page.evaluate(([f, i]) => state.tools[i][f], [f, 0]), f).toBe(v);
    expect(await page.locator(`input[name="${f}-${k0}"][value="${v}"]`).getAttribute("id")).toMatch(/^g-/);
  }
  await page.fill(`[data-owner="${k0}"]`, "Treasurer");
  expect(await page.evaluate(() => state.tools[0].owner)).toBe("Treasurer");
  await expect(stat(k0)).toHaveText(await actOf(0));
  await expect(stat(k0)).toHaveText("Fix it ourselves, now"); // no two-step sign-in, with people's details
  await g("signin", k0, "Yes").click();
  await expect(stat(k0)).toHaveText(await actOf(0));
  await expect(stat(k0)).toHaveText("No action needed");
  // Nobody responsible: the status follows the owner field as it is typed.
  await page.fill(`[data-owner="${k1}"]`, "");
  await expect(stat(k1)).toHaveText("Fix it ourselves, now");
  await page.fill(`[data-owner="${k1}"]`, "Office manager");
  await expect(stat(k1)).toHaveText("No action needed");
  // Devices: the sign-in column asks whether they are locked if lost, and sets enc and the Safety answer.
  await g("enc", k2, "No").click();
  expect(await page.evaluate(() => { const t = state.tools[2]; return [t.enc, t.signin]; })).toEqual(["No", "No"]);
  // The grid's answers are on the tool's own page...
  await page.click('[data-page="0"]');
  expect(await page.evaluate(() => [state.grid, state.cur])).toEqual([false, 0]);
  await expect(page.locator("#askH")).toHaveText("Xero");
  for (const [f, v] of [["account", "Organisation"], ["admins", "Two or more"], ["data", "Personal"], ["signin", "Yes"], ["value", "Green"]]) {
    await expect(page.locator(`#view input[name="${f}-${k0}"][value="${v}"]`), f).toBeChecked();
    expect(await page.locator(`#view input[name="${f}-${k0}"][value="${v}"]`).getAttribute("id"), f).not.toMatch(/^g-/);
  }
  await expect(page.locator(`#owner-${k0}`)).toHaveValue("Treasurer");
  // ...and the page's answers are in the grid.
  await page.locator(`label.bopt:has(input[name="depend-${k0}"][value="Critical"])`).click();
  await page.click("#toGrid");
  await expect(page.locator(`input[name="depend-${k0}"][value="Critical"]`)).toBeChecked();
  await expect(stat(k0)).toHaveText(await actOf(0));
  // One tool at a time, back to the list, and see what to do.
  await page.click("#toPages");
  await expect(page.locator("#askH")).toBeVisible();
  await page.click("#toGrid");
  await page.click("#gridBack");
  expect(await page.evaluate(() => state.step)).toBe(2);
  await page.click("#nav2");
  await expect(page.locator("#gridH")).toBeVisible(); // the grid is remembered
  // 3.5 r3 (decision 2): the first time, See what to do asks How we work (skippable), then shows What to do.
  await page.click("#gridDone");
  await expect(page.locator("#howH")).toBeVisible();
  expect(await page.evaluate(() => state.step)).toBe(3);
  await page.click("#howNext");
  expect(await page.evaluate(() => state.step)).toBe(4);
});

test("the grid escapes tool names and owners", async ({ page }) => {
  await own(page, "nonprofit", [{ custom: { name: '<img src=x onerror="window.__x=1">', job: "" }, a: { owner: '"><b>o</b>' } }, { lib: "xero" }]);
  await page.evaluate(() => { state.grid = true; state.step = 3; render(); });
  await expect(page.locator("#gridH")).toBeVisible();
  await expect(page.locator("table.grid img, table.grid b")).toHaveCount(0);
  await expect(page.locator('[data-page="0"]')).toHaveText('<img src=x onerror="window.__x=1">');
  const k = await page.evaluate(() => state.tools[0].key);
  await expect(page.locator(`[data-owner="${k}"]`)).toHaveValue('"><b>o</b>');
  expect(await page.evaluate(() => window.__x)).toBeUndefined();
});

// ---------- The results: how each tool is doing ----------
test("health table: rows in action order, the five checks in plain words, and the action", async ({ page }) => {
  await own(page, "nonprofit", MIX.slice().reverse());
  await step(page, 3);
  await expect(page.locator("#healthH")).toHaveText("How each tool is doing");
  expect(await page.$$eval("table.health thead th", (ths) => ths.map((t) => t.textContent))).toEqual(["Tool", "Safe to use", "Someone in charge", "Free to leave", "Worth the cost", "Fits our values", "What to do", "Reasons"]);
  const rows = await page.$$eval("table.health tr[data-hrow]", (trs) => trs.map((tr) => [tr.querySelector("th").firstChild.textContent, tr.dataset.hrow, [...tr.querySelectorAll("td .pill")].map((p) => p.textContent), tr.querySelector("td .when").textContent]));
  expect(rows.map((r) => r[0])).toEqual(["Trello", "Zoom", "ChatGPT", "Sage Accounting", "Canva"]);
  expect(rows.map((r) => r[3])).toEqual(["Fix it ourselves, now", "Fix it ourselves, now", "A decision for the trustees", "This year", "No action needed"]);
  expect(rows.map((r) => r[1])).toEqual(["act", "act", "act", "act", "ok"]);
  // Each pill is the light the scoring gives.
  const want = await page.evaluate(() => state.tools.filter(essentialsDone).map((t) => // 3.5: checked tools only
 [t.name, ["safety", "control", "exit", "value", "mission"].map((k) => ({ Green: "OK", Amber: "Check", Red: "Problem" }[checkVal(t, k)] || "Not checked"))]));
  for (const [name, pills] of want) expect(rows.find((r) => r[0] === name)[2], name).toEqual(pills);
  // Who is responsible, under the name.
  await expect(page.locator("table.health tr[data-hrow] th").filter({ hasText: /^Trello/ }).locator("div")).toHaveText("Nobody responsible yet");
  await expect(page.locator("table.health tr[data-hrow] th").filter({ hasText: /^Zoom/ }).locator("div")).toHaveText("Office manager");
  await page.locator("details.facts", { has: page.locator("summary", { hasText: "What the five checks mean" }) }).locator("summary").click();
  await expect(page.locator("text=Safe to use: A stolen password or laptop is not enough to get in.")).toBeVisible();
  // A sole trader's second check is "Not just me".
  await own(page, "sole", [{ lib: "zoom", a: ok({ owner: "Me", signin: "No" }) }]);
  await step(page, 3);
  await expect(page.locator("table.health thead th").nth(2)).toHaveText("Not just me");
  await expect(page.locator("table.health tr[data-hrow] .when")).toHaveText("Fix now");
});

test("health table: Why shows each tool's reasons and next step, and hides them again", async ({ page }) => {
  await own(page, "nonprofit", MIX);
  await step(page, 3);
  const btns = page.locator("table.health [data-hwhy]");
  await expect(btns).toHaveCount(4); // Canva has no reason and nothing to do
  for (const b of await btns.all()) {
    const id = await b.getAttribute("aria-controls");
    const row = page.locator(`#${id}`);
    await expect(b).toHaveAttribute("aria-expanded", "false");
    await expect(row).toBeHidden();
    await b.click();
    await expect(b).toHaveAttribute("aria-expanded", "true");
    await expect(row).toBeVisible();
    const want = await page.evaluate((id) => { const t = state.tools.find((x) => "hw-" + x.key === id), w = why(t), ns = nextStep(t); return "Reasons for " + t.name + ": " + [].concat(w.safety, w.control, w.exit, w.mission).join(" ") + (ns ? " " + ns : ""); }, id);
    expect((await row.textContent()).trim()).toBe(want.trim());
    await b.click();
    await expect(row).toBeHidden();
  }
  // The 3.2 plain reasons and steps.
  await btns.first().click();
  await expect(page.locator("tr.hwhy").first()).toHaveText(/^Reasons for [^:]+: It holds people's details, and a password alone gets in\. Turn on two-step sign-in \(MFA\) for everyone, so a password alone is not enough\.$/);
  await btns.nth(1).click();
  await expect(page.locator("tr.hwhy").nth(1)).toHaveText(/^Reasons for [^:]+: Nobody is responsible for it\..* Name someone responsible\.$/);
  await expect(btns.first()).toHaveAccessibleName("Why for Zoom");
});

test("health table: the filters show the tools that need something, or those that need nothing", async ({ page }) => {
  await own(page, "nonprofit", MIX);
  await step(page, 3);
  const f = (k) => page.locator(`[data-hf="${k}"]`);
  await expect(f("all")).toHaveText("All 5");
  await expect(f("act")).toHaveText("Needs something (4)");
  await expect(f("ok")).toHaveText("No action needed (1)");
  const shown = () => page.$$eval("tr[data-hrow]", (trs) => trs.filter((t) => !t.hidden).map((t) => t.querySelector("th").firstChild.textContent));
  // An open Why stays with its tool.
  await page.locator("table.health [data-hwhy]").first().click();
  await f("ok").click();
  await expect(f("ok")).toHaveAttribute("aria-pressed", "true");
  await expect(f("all")).toHaveAttribute("aria-pressed", "false");
  expect(await shown()).toEqual(["Canva"]);
  await expect(page.locator("tr.hwhy:visible")).toHaveCount(0);
  await f("act").click();
  expect(await shown()).toEqual(["Zoom", "Trello", "ChatGPT", "Sage Accounting"]);
  await expect(page.locator("tr.hwhy:visible")).toHaveCount(1);
  await f("all").click();
  expect(await shown()).toHaveLength(5);
  await expect(page.locator("tr.hwhy:visible")).toHaveCount(1);
});

test("What to do: the lead counts, the No action needed line and the button to What matters", async ({ page }) => {
  await own(page, "nonprofit", MIX);
  await step(page, 3);
  await expect(page.locator("section.todo p.lead")).toHaveText("1 of your 5 tools is fine. 4 need attention."); // 9 Dec design review (W48-19, item 10): what is fine first
  await expect(page.locator("section.todo")).toContainText("No action needed: Canva.");
  await expect(page.locator("#toMatters")).toHaveText("Choose what matters most to us");
  await page.click("#toMatters");
  await expect(page.locator("#pcount")).toHaveText("0 of 3 chosen. Lower priority: none chosen.");
  await expect(page.locator("#toResultsM")).toHaveText("Show my actions");
  await page.click("#toResultsM");
  expect(await page.evaluate(() => state.step)).toBe(4);
});

test("What to do: the number said to be fine matches the tools named under No action needed", async ({ page }) => {
  // Canva needs no action, but is worth it only partly, so it is named in the costs line, not under No action needed.
  await own(page, "nonprofit", [{ lib: "zoom", a: ok({ signin: "No" }) }, { lib: "canva", a: ok({ value: "Amber" }) }, { lib: "xero", a: OK }]);
  await step(page, 3);
  const lead = await page.locator("section.todo p.lead").textContent();
  const named = (await page.locator("section.todo p.small", { hasText: "No action needed:" }).textContent()).replace(/^No action needed: |\.$/g, "").split(", ");
  // Suspected app bug (3.2): the lead says "2 are fine" while one tool is named under "No action needed:".
  expect.soft(lead, `named: ${named.join(", ")}`).toBe(`${named.length} of your 3 tools ${named.length === 1 ? "is" : "are"} fine. 1 needs attention.`); // 9 Dec design review (W48-19, item 10): what is fine first
});

// ---------- The map, outside the detail fold ----------
test("the map is outside the detail fold: health, what to do, the map, then the detail", async ({ page }) => {
  await own(page, "nonprofit", MIX);
  await step(page, 3);
  const d = page.locator("details.detail");
  await expect(d).not.toHaveAttribute("open", "");
  await expect(d.locator("> summary")).toHaveText("See the detail: results for each tool, who does what, and downloads");
  await expect(page.locator("#whereH")).toHaveText("Where your information is kept: the map"); // 3.5 r3: information, not data
  await expect(page.locator("#whereH")).toBeVisible();
  await expect(page.locator("#view svg.map").first()).toBeVisible();
  await expect(page.locator("details.detail #whereH, details.detail svg.map")).toHaveCount(0);
  // 3.3: Your technology at a glance sits before the map. 3.5 r3 (decision 1): What to do comes first.
  const order = await page.evaluate(() => [...document.querySelectorAll("#healthH, #todoH, #glanceH, #whereH, details.detail")].map((e) => e.id || "detail"));
  expect(order).toEqual(["todoH", "healthH", "glanceH", "whereH", "detail"]);
  await openDetail(page);
  for (const [sel, text] of [["#regH", "Your list of tools"], ["#ownH", "Who does what"], ["#clearAll", "Delete all my answers"]]) await expect(page.locator(sel)).toHaveText(text);
  await expect(page.locator(".s4 h3", { hasText: "Save your check" })).toBeVisible();
  // 3.3: the glance tables also have class "reg"; the register is the one in the detail fold.
  expect(await page.$$eval("details.detail table.reg thead th", (t) => t.map((x) => x.textContent))).toEqual(["Tool", "The five checks", "What to do", "What we decided"]);
  // The decision words are plain; the stored values are the register's.
  const k = await page.evaluate(() => state.tools[0].key);
  expect(await page.$$eval(`#dec-${k} option`, (os) => os.map((o) => [o.value, o.textContent]))).toEqual([["", "Choose"], ["Keep", "Keep"], ["Reduce dependency", "Rely on it less"], ["Replace", "Replace"], ["Retire", "Stop using"]]);
  await page.selectOption(`#dec-${k}`, { label: "Rely on it less" });
  expect(await page.evaluate(() => state.tools[0].decision)).toBe("Reduce dependency");
});

// ---------- The summary's counts match the lines under them ----------
// 3.5 (Paul, 1 Dec 2026): sections 2 to 4 of the summary are the plan's three kinds of action, one line per action,
// counted the same as the plan's headings and the tiles (kindsAgree in helpers.js). The decisions after a fix are
// lines under section 3 (there is no "To decide after the fix" or "Also to decide" heading now). The counts per kind
// below are worked out by hand from the rules (planLines in assets/app.js): a single sign-in tool keeps its own line;
// two or more share one; two or more one-admin tools share one; a sole trader's one-admin tools are one "recovery
// codes" line under this year; a tool whose only fix is in shared lines has no line of its own.
const CASES = [
  // Zoom and Trello fixes; ChatGPT a decision; Sage this year; Canva nothing.
  ["the mix", "nonprofit", MIX, [2, 1, 1]],
  // The sign-in line (Zoom, Slack), the admin line (Zoom, Canva), and Trello's own line.
  ["sign-in grouped, one admin grouped", "nonprofit", [{ lib: "zoom", a: ok({ signin: "No", admins: "One person" }) }, { lib: "slack", a: ok({ signin: "No" }) }, { lib: "canva", a: ok({ admins: "One person" }) }, { lib: "trello", a: ok({ owner: "" }) }], [3, 0, 0]],
  // ChatGPT's own fix, and its decision after the fix.
  ["only a decision after a fix", "nonprofit", [{ lib: "chatgpt", a: ok({ ai: "Yes", owner: "" }) }], [1, 1, 0]],
  ["a decision, and one after a fix", "nonprofit", [{ lib: "chatgpt", a: ok({ ai: "Yes", owner: "" }) }, { lib: "claude", a: ok({ ai: "Yes" }) }], [1, 2, 0]],
  ["nothing to fix", "nonprofit", [{ lib: "canva", a: OK }, { lib: "sage-accounting", a: ok({ exp: "No", copy: "No" }) }], [0, 0, 1]],
  // Zoom's sign-in fix; the recovery codes for Zoom and Canva under this year ("Only me" is not a fix).
  ["a sole trader", "sole", [{ lib: "zoom", a: ok({ owner: "Me", signin: "No", admins: "One person" }) }, { lib: "canva", a: ok({ owner: "Me", admins: "One person" }) }], [1, 0, 1]],
];
for (const [name, org, tools, want] of CASES) {
  test(`summary: every count matches the lines under it (${name})`, async ({ page }) => {
    await own(page, org, tools);
    await step(page, 3);
    const { pb, board: b } = await kindsAgree(page, name);
    const me = org === "sole";
    expect(pb.secs.map((x) => x.n), b).toEqual(want);
    expect(pb.total, b).toBe(want[0] + want[1] + want[2]);
    expect(b, b).not.toMatch(/To decide after the fix|Also to decide|Also on (our|my) list|Plan for it/);
    // Every decision, and every decision waiting on a fix, is one line under section 3, naming its tool; an AI tool's
    // line has the three options under it.
    const decs = await page.evaluate(() => state.tools.filter((t) => essentialsDone(t) && action(t) === DECIDE).map((t) => [t.name, t.kind === "AI tool"]));
    const after = await page.evaluate(() => state.tools.filter((t) => essentialsDone(t) && action(t) === FIX && pendingMission(t)).map((t) => [t.name, t.kind === "AI tool"]));
    const sec3 = pb.secs[1];
    for (const [n] of decs) expect(sec3.items.filter((l) => l.startsWith(`- ${n}: `)), b).toHaveLength(1);
    for (const [n] of after) expect(sec3.items.filter((l) => l.startsWith(`- ${n}, once its fix in section 2 is done: `)), b).toHaveLength(1);
    expect(sec3.items.length, b).toBe(decs.length + after.length);
    expect(sec3.options.length, b).toBe(3 * decs.concat(after).filter((x) => x[1]).length);
    // This year: one line per This year tool (none of these cases has an organisation card), plus a sole trader's
    // recovery codes.
    const years = await page.evaluate(() => state.tools.filter((t) => essentialsDone(t) && action(t) === YEAR).map((t) => t.name));
    for (const n of years) expect(pb.secs[2].items.filter((l) => l.startsWith(`- ${n}: `)), b).toHaveLength(1);
    expect(pb.secs[2].items.length, b).toBe(years.length + (me ? 1 : 0));
    // 3.5 r3: the sole trader's summary is in "I" throughout (my() in board()), so "someone I trust"; and one name for
    // the codes, "backup sign-in codes" (F18).
    if (me) expect(pb.secs[2].items, b).toContain("- Write down the backup sign-in codes for Zoom, Canva, and tell someone I trust where they are.");
    // 1. What we depend on: the critical count.
    const crit = await page.evaluate(() => state.tools.filter((t) => essentialsDone(t) && t.depend === "Critical").length);
    expect(b).toContain(`${me ? "I could" : "We could"} not work without ${crit}.`);
  });
}

// ---------- The start screen ----------
test("the start screen: Start, and See an example first", async ({ page }) => {
  await fresh(page);
  await expect(page.locator("#startNew")).toHaveText("Start");
  await expect(page.locator("#seeExample")).toHaveText("See an example first (2 minutes, nothing to fill in)"); // W48-19 review (start screen 4)
});

// ---------- axe on the new screens ----------
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const summary = (v) => v.map((x) => `${x.impact} ${x.id}: ${x.help} (${x.nodes.length}) e.g. ${x.nodes[0].target.join(" ")}`);
const SCREENS = {
  // The job screen with a chip ticked, a later job, and the search showing every match.
  jobs: async (page) => { await page.click("#startNew"); await page.click("#jobNext"); await page.locator("section.job:not([hidden]) button.chip[data-lib]:visible").first().click(); },
  search: async (page) => { await page.click("#startNew"); await page.fill("#findTool", "o"); },
  question: async (page) => {
    await own(page, "nonprofit", [{ custom: { name: "Rota sheet", job: "Volunteer rota", k: "Software" }, a: { signin: "Yes", data: "Personal" } }, { lib: "xero" }]);
    await step(page, 2);
    await page.locator("label.bopt").first().click();
  },
  grid: async (page) => { await own(page, "nonprofit", MIX.concat([{ lib: "win11" }, { lib: "keepassxc" }])); await step(page, 2); await page.click("#toGrid"); },
  // 3.5 r3: How we work (end of the questions), step 1 with the Undo notice, and the report with its folds closed.
  how: async (page) => { await own(page, "nonprofit", MIX); await step(page, 2); await page.evaluate(() => toHowPage()); await page.locator('#view input[name="how-rule"]').first().evaluate((e) => e.click()); },
  undo: async (page) => { await page.click("#startNew"); await page.locator("section.job:not([hidden]) button.chip[data-lib]:visible").first().click(); await page.locator("section.job:not([hidden]) button.chip[data-lib][aria-pressed=true]").first().click(); await expect(page.locator("#undoRemove")).toBeVisible(); },
  reportClosed: async (page) => { await own(page, "nonprofit", MIX); await page.evaluate(() => go(4)); },
  report: async (page) => {
    await own(page, "nonprofit", MIX);
    await step(page, 3);
    // 3.5 r3 (decision 1): at 320px the health cards are in a fold that starts closed; open it, so axe sees the cards
    // with a Why row open.
    await page.evaluate(() => { const h = document.querySelector('details[data-fold="health"]'); if (h) h.open = true; });
    await page.locator("table.health [data-hwhy]").first().click();
    await page.locator("details.facts", { has: page.locator("summary", { hasText: "What the five checks mean" }) }).locator("summary").click();
  },
};
for (const scheme of ["light", "dark"]) {
  for (const width of [1280, 320]) {
    for (const [name, go] of Object.entries(SCREENS)) {
      test(`axe 3.2: ${name}, ${scheme}, ${width}px`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await page.setViewportSize({ width, height: 900 });
        await fresh(page);
        await useTheme(page, scheme); // the page's own switch: the light run is light (fix round, 8 Dec 2026)
        // The page's own theme button follows the scheme asked for (the page starts dark).
        await page.evaluate((s) => { document.documentElement.dataset.theme = s; }, scheme);
        await go(page);
        await page.evaluate((s) => { document.documentElement.dataset.theme = s; }, scheme);
        const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        const blocking = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
        const other = r.violations.filter((v) => !blocking.includes(v));
        if (other.length) console.log(`${name} ${scheme} ${width}px, moderate or minor:\n  ` + summary(other).join("\n  "));
        expect(summary(blocking)).toEqual([]);
      });
    }
  }
}

// Privacy check, 1 Dec 2026: a tool whose lib is "constructor" or "__proto__" in an opened file is kept, and the
// grid with a devices row raises no Content Security Policy violation (an inline style once did).
test("an opened file keeps tools whose lib name is a JavaScript built-in", async ({ page }) => {
  await fresh(page);
  const names = await page.evaluate(() => stateFromFile(JSON.stringify({ app: FILE_APP, state: { v: 7, tools: [{ name: "A", lib: "constructor" }, { name: "B", lib: "constructor" }, { name: "C", lib: "__proto__" }, { name: "D" }] } })).tools.map((t) => t.name));
  expect(names).toEqual(["A", "B", "C", "D"]);
});
test("the grid with a devices row raises no security policy violation and has no inline style", async ({ page }) => {
  await fresh(page);
  await page.evaluate(() => { window.__csp = []; document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(e.violatedDirective)); });
  await page.evaluate(() => { state = blank(); state.mode = "own"; state.tools = [fromLib(BYID["win11"]), fromLib(BYID["mailchimp"])]; state.grid = true; go(3); });
  expect(await page.locator("#view [style]").count()).toBe(0);
  expect(await page.evaluate(() => window.__csp)).toEqual([]);
});
