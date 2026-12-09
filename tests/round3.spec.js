// Technology Check 3.5, round 3 (Paul, 1 Dec 2026; W48-19): the senior review's test plan T1 to T42
// (brain reviews/stack-check/2026-12-01-senior-review-3.5.md, section 4a), with Paul's four decisions of 1 Dec:
// plan first; How we work at the end of the questions; the Fits our values rule unchanged (its reason names the
// questions and opens them); sole traders read "Fits my values". Written against the app's own globals.
const { test, expect } = require("@playwright/test");
const crypto = require("node:crypto");
const fs = require("node:fs");
const { fresh, step, openDetail, kindsAgree, readPlan, parseBoard, pick, toJob } = require("./helpers");

const KEY = "stackcheck.v5";
// "best" in the test plan: every essential answered, nothing wrong.
const BEST = { owner: "Lead", account: "Organisation", admins: "Two or more", depend: "Important", data: "Personal", signin: "Yes", copy: "Yes", value: "Green", fits: "Yes" };
const best = (a) => Object.assign({}, BEST, a || {});

// A list of the person's own, made directly (org, place, country, currency, tools with answers), and saved.
async function ownState(page, org, tools, extra) {
  await fresh(page);
  await page.evaluate(([org, tools, extra]) => {
    state = blank(); state.mode = "own"; state.org = org; state.loc = "UK"; state.home = "GB"; state.ccy = "GBP";
    Object.assign(state, extra || {});
    state.tools = tools.map((x) => Object.assign(x.lib ? fromLib(BYID[x.lib]) : fromLib(x.custom), x.a || {}));
    state.cur = 0; render(); save();
  }, [org, tools, extra || {}]);
}
// own(ids) in the test plan: Start, then tick each tool's chip on the list of tools.
async function own(page, ids) {
  await fresh(page);
  await page.click("#startNew");
  await page.waitForFunction(() => state.step === 2 && state.mode === "own");
  for (const id of ids) await pick(page, id);
}
// set(i, o) in the test plan: answers given to one tool, then the page drawn again.
const set = (page, i, o) => page.evaluate(([i, o]) => { Object.assign(state.tools[i], o); render(); }, [i, o]);
// P() in the test plan.
const P = (page) => page.evaluate(() => planLines(state.tools.filter(scored)).map((l) => ({ k: l.k, text: l.text, who: l.who, key: lineKey(l), done: lineDone(l) })));
// The worked example as the person's own list, so ticks are kept.
async function exampleOwn(page) {
  await fresh(page);
  await page.evaluate(() => { state = example(); state.mode = "own"; state.step = 4; render(); save(); });
  await page.waitForFunction(() => state.step === 4);
}
async function openAll(page) {
  await openDetail(page);
  await page.evaluate(() => document.querySelectorAll("#view details").forEach((d) => { if (!d.closest('details[data-fold="cmp"]') && d.dataset.fold !== "cmp") d.open = true; }));
}
const viewText = (page) => page.evaluate(() => document.getElementById("view").innerText);
const tickLine = (page, re) => page.evaluate((src) => { const re = new RegExp(src); const li = [...document.querySelectorAll("section.todo li.pcard")].find((l) => re.test(l.querySelector("label > span").textContent)); const c = li.querySelector("input"); c.click(); return c.dataset.done; }, re.source);

// ---------- Counts and consistency ----------
// W48-19 review (phase 2, item 3): one action per tick box, so Dropbox's and ChatGPT's two-part fixes are two lines each: 8, not 6.
// Fix round (audience item 8): "Name someone responsible" for Dropbox and ChatGPT is one line: 7 to fix (was 8).
test("T1: the example: tiles, plan headings and summary sections all count 7, 1, 2", async ({ page }) => {
  await fresh(page);
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4);
  await page.evaluate(() => go(4));
  const { pb, tiles, plan } = await kindsAgree(page, "T1");
  expect(tiles.slice(2).map((t) => t.num)).toEqual([7, 1, 2]);
  expect(plan.map((c) => c.count)).toEqual([7, 1, 2]);
  expect(pb.secs.map((s) => s.n)).toEqual([7, 1, 2]);
});

test("T2: the example: the lead's needs and fine add to 9, and the filter chips say the same", async ({ page }) => {
  await fresh(page);
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4);
  const lead = await page.locator("section.todo p.lead").textContent();
  const m0 = lead.match(/^(\d+) of your 9 tools are fine\. (\d+) need attention\.$/); // 9 Dec design review (W48-19, item 10): what is fine first
  const m = m0 && [m0[0], m0[2], m0[1]];
  expect(m, lead).not.toBeNull();
  expect(+m[1] + +m[2]).toBe(9);
  await openAll(page);
  expect(await page.locator('tr[data-hrow="act"]').count()).toBe(+m[1]); // 9 Dec fix round (W48-19), design item 15: the table's rows (the filter chip is gone)
  expect(await page.locator('tr[data-hrow="ok"]').count()).toBe(+m[2]); // 9 Dec fix round (W48-19), design item 15: the table's rows (the filter chip is gone)
});

test("T3: no 'across N tools' that could disagree with the tools the lines name", async ({ page }) => {
  await fresh(page);
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4);
  expect(await page.locator("section.todo").innerText()).not.toMatch(/across \d+ tools?/);
  expect(await page.evaluate(() => board())).not.toMatch(/across \d+ tools?/);
});

for (const org of ["nonprofit", "cci", "sole"]) {
  test(`T4: one tool with one action (${org}): no '1 tools', '1 actions', '1 hold', '1 of your 1' or 'across 0 tools'`, async ({ page }) => {
    await ownState(page, org, [{ lib: "zoom", a: best({ owner: org === "sole" ? "Me" : "Lead", signin: "No", terms: "Yes", where: "UK, EU or EEA", exp: "Yes", recovery: "Yes" }) }]);
    await page.evaluate(() => go(4));
    expect((await P(page)).length).toBe(1);
    await openAll(page);
    for (const text of [await viewText(page), await page.evaluate(() => board())]) {
      expect(text).not.toMatch(/\b1 (tools|actions|hold)\b/);
      expect(text).not.toContain("across 0 tools");
      expect(text).not.toContain("1 of your 1");
    }
    await expect(page.locator("section.todo p.lead")).toHaveText("Your tool needs attention.");
    await expect(page.locator("#planProgress")).toHaveText("0 of 1 action done.");
  });
}

test("T5: the step bar and the questions' header count the same, and the header follows an answer at once", async ({ page }) => {
  await ownState(page, "nonprofit", [{ lib: "mailchimp", a: BEST }, { lib: "xero" }, { lib: "canva" }]);
  await page.evaluate(() => go(3));
  await expect(page.locator("#nav2 .sub")).toHaveText("1 of 3 answered");
  // 9 Dec design review (W48-19, item 8): the card's top says "Tool N of M" only; what is answered shows in the list of tools under the questions and in the step bar.
  await expect(page.locator("#askCount")).toHaveText("Tool 1 of 3");
  await expect(page.locator('[data-jump="0"]')).toHaveClass(/done/);
  // F13: the last essential answer on a tool turns its header to Answered, without a redraw.
  await page.evaluate(() => { state.cur = 1; Object.assign(state.tools[1], { owner: "Lead", account: "Organisation", admins: "Two or more", data: "Personal", signin: "Yes", recovery: "Yes", copy: "Yes" }); render(); });
  await expect(page.locator("#askCount")).toHaveText("Tool 2 of 3");
  await expect(page.locator('[data-jump="1"]')).not.toHaveClass(/done/);
  const k = await page.evaluate(() => state.tools[1].key);
  await page.click(`label[for="depend-${k}-1"]`);
  await expect(page.locator('[data-jump="1"]')).toHaveClass(/done/);
  await expect(page.locator('[data-jump="1"]')).toContainText("Answered:");
  await expect(page.locator("#nav2 .sub")).toHaveText("2 of 3 answered");
});

// ---------- Scoring and display of unanswered tools ----------
async function threeUnanswered(page) {
  await own(page, ["mailchimp", "xero", "canva"]);
  await set(page, 0, { data: "Personal" });
  await page.evaluate(() => go(4));
  await openAll(page);
}
test("T6: three tools, one answer on one: no row in the health table", async ({ page }) => {
  await threeUnanswered(page);
  await expect(page.locator("tr[data-hrow]")).toHaveCount(0);
  await expect(page.locator("table.reg tbody tr")).toHaveCount(0);
  await expect(page.locator("section.todo li.pcard")).toHaveCount(0);
});
test("T7: the same: the copied register and the CSV give no action and no checks", async ({ page }) => {
  await threeUnanswered(page);
  const rows = await page.evaluate(() => registerRows());
  for (const r of rows.slice(1, 4)) expect(r.slice(1, 7), r[0]).toEqual(["", "", "", "", "", ""]);
  const csv = await page.evaluate(() => csvText(registerRows()));
  expect(csv).not.toMatch(/Fix it ourselves|"Red"|"Amber"|"Green"/);
});
test("T8: the same: no map counts, and one 'Not answered yet' list names the three tools", async ({ page }) => {
  await threeUnanswered(page);
  const strip = await page.$$eval(".strip .zone :is(h2,h3) .muted", (s) => s.reduce((a, e) => a + +e.textContent.replace(/\D/g, ""), 0));
  expect(strip).toBe(0);
  await expect(page.locator("#view svg.map")).toHaveCount(0);
  await expect(page.locator("#notYet")).toContainText("Mailchimp, Xero and Canva are still to do."); // 9 Dec fix round (W48-19), walk-through item 9
  await expect(page.locator("#notYet #finish")).toHaveText("Answer them");
  expect((await viewText(page)).match(/are still to do\./g)).toHaveLength(1); // 9 Dec fix round (W48-19)
  // The tiles count only checked tools.
  expect(await page.$$eval(".tiles .tile .num", (n) => n.map((x) => +x.textContent))).toEqual([0, 0, 0, 0, 0]);
});
test("T9: the same: the summary says 3 tools are not answered yet", async ({ page }) => {
  await threeUnanswered(page);
  expect(await page.evaluate(() => board())).toContain("3 tools are not answered yet");
});

test("T10: scoring.js is byte for byte the file on main (Fits our values rule unchanged, decision 3)", async () => {
  const MAIN_SHA256 = "557e536b271def3d61d5967666dc37b92b72b809b698681c914dcbd8754a9549"; // git show main:assets/scoring.js, 1 Dec 2026
  expect(crypto.createHash("sha256").update(fs.readFileSync("assets/scoring.js")).digest("hex")).toBe(MAIN_SHA256);
});

test("T11: the nine-tool example's lights and actions are the register's (the table in tests/scoring.test.js)", async ({ page }) => {
  // Register v2.5 parity table (Drive doc 23 section 2, as in tests/scoring.test.js).
  const EXPECTED = [
    ["This year", "Green", "Green", "Red", "Green", "Amber"],
    ["Fix it ourselves, now", "Green", "Red", "Amber", "Amber", "Amber"],
    ["Keep", "Amber", "Green", "Amber", "Amber", "Amber"],
    ["Fix it ourselves, now", "Red", "Red", "Amber", "Red", "Not checked"],
    ["Keep", "Green", "Green", "Amber", "Green", "Not checked"],
    ["Keep", "Green", "Green", "Green", "Green", "Not checked"],
    ["Keep", "Green", "Green", "Green", "Green", "Not checked"],
    ["Fix it ourselves, now", "Red", "Green", "Red", "Red", "Not checked"],
    ["Fix it ourselves, now", "Red", "Red", "Amber", "Green", "Red"],
  ];
  await fresh(page);
  const got = await page.evaluate(() => example().tools.map((t) => [action(t), safety(t), control(t), exitL(t), t.value, mission(t)]));
  expect(got).toEqual(EXPECTED);
});

test("T12: Mailchimp with the best answers is in Worth a look, with every reason, and every amber has one", async ({ page }) => {
  await ownState(page, "nonprofit", [{ lib: "mailchimp", a: BEST }]);
  await page.evaluate(() => go(4));
  const wl = page.locator(".worthlook");
  await expect(wl).toContainText("Mailchimp:");
  const r = await page.evaluate(() => { const t = state.tools[0], w = why(t); return { missing: ["safety", "control", "exit", "mission"].filter((k) => ({ safety, control, exit: exitL, mission })[k](t) === "Amber" && !w[k].length), all: allReasons(t) }; });
  expect(r.missing).toEqual([]);
  for (const x of r.all) await expect(wl).toContainText(x);
  // Decision 3: the values Check names the three questions, and a button opens that tool's More questions.
  await expect(wl).toContainText("answer the values questions under More questions: AI training, human rights and the environment.");
  await wl.getByRole("button", { name: /Answer the values questions/ }).click();
  await expect.poll(() => page.evaluate(() => state.step)).toBe(3);
  await expect(page.locator("details.moredetail")).toHaveAttribute("open", "");
  await expect(page.getByRole("group", { name: /Does the supplier use our information to train its AI\?/ })).toBeVisible();
  expect(await page.evaluate(() => mission(state.tools[0]))).toBe("Amber"); // the rule itself is unchanged
});

// ---------- Ticks and keys ----------
test("T13: a tick stays with its fix: Xero ticked for sign-in, then sign-in Yes and one person with full access", async ({ page }) => {
  await ownState(page, "nonprofit", [{ lib: "xero", a: best({ signin: "No" }) }]);
  await page.evaluate(() => go(4));
  await tickLine(page, /^Xero: /);
  await expect(page.locator("#planProgress")).toHaveText("1 of 1 action done. Everything on the plan is done.");
  await set(page, 0, { signin: "Yes", admins: "One person" });
  await page.evaluate(() => go(4));
  await expect(page.locator("section.todo li.pcard")).toContainText(["Xero: Give a second person full access."]);
  await expect(page.locator("section.todo li.pcard input:checked")).toHaveCount(0);
  await expect(page.locator("#planProgress")).toHaveText("0 of 1 action done.");
  expect(await page.evaluate(() => board())).not.toContain("Done.");
});

test("T14: the example: Dropbox's line ticked, then someone named: the new Dropbox line is not ticked", async ({ page }) => {
  await exampleOwn(page);
  // Fix round (item 8): naming someone is one line for Dropbox and ChatGPT now.
  await tickLine(page, /^Name someone responsible for Dropbox/);
  const i = await page.evaluate(() => state.tools.findIndex((t) => t.lib === "dropbox"));
  await set(page, i, { owner: "Lead" });
  const p = (await P(page)).filter((l) => l.text.startsWith("Dropbox:"));
  expect(p.map((l) => l.text)).toEqual(["Dropbox: Move the work to an account in the organisation's name."]);
  expect(p[0].done).toBe(false);
  await expect(page.locator("section.todo li.pcard", { hasText: "Dropbox: Move the work" }).locator("input")).not.toBeChecked();
});

test("T15: a grouped line ticked, then another tool joins it: the line is not ticked", async ({ page }) => {
  await exampleOwn(page);
  await tickLine(page, /two-step sign-in \(MFA\).* in Dropbox, ChatGPT/);
  const i = await page.evaluate(() => state.tools.findIndex((t) => t.lib === "mailchimp"));
  await set(page, i, { signin: "No" });
  const l = (await P(page)).find((x) => /two-step sign-in \(MFA\)/.test(x.text) && !/^[^:]+: /.test(x.text));
  expect(l.text).toContain("Mailchimp");
  expect(l.done).toBe(false);
  // The tools already on it keep their ticks: the line is done again once Mailchimp's sign-in is fixed.
  await set(page, i, { signin: "Yes" });
  expect((await P(page)).find((x) => x.key === l.key).done).toBe(true);
});

// W48-19 review (phase 2, item 3): the plan has 11 lines now (two two-part fixes split), none of them among the four ticked.
// Fix round (item 8): 10 lines (naming someone for Dropbox and ChatGPT is one line).
test("T16: ticks saved by 3.4 (kind and words) are carried to the new keys once: 4 of 10 actions done", async ({ page }) => {
  // Made with main's own code (Technology Check 3.4.0) on the worked example as an own list, ticking:
  // "Agree how we work.", "Mailchimp: Give a second person full access.", "ChatGPT (staff personal accounts), after the
  // fix above: ... Your trustees decide whether to accept that." and "Microsoft 365 Business Basic: Keep your own copy of
  // everything in it, and check you can open it." Two of the four have new words in 3.5.
  const DONE_34 = { a1qdwj8w: true, an5un9h: true, a14pu9yl: true, at5ij4b: true };
  await fresh(page);
  await page.evaluate(([k, d]) => { const s = example(); s.mode = "own"; s.step = 4; s.done = d; localStorage.setItem(k, JSON.stringify(s)); }, [KEY, DONE_34]);
  await page.reload();
  await page.click("#carryOn");
  await page.waitForFunction(() => state.step === 4);
  await expect(page.locator("#planProgress")).toHaveText("4 of 10 actions done.");
  const ticked = (await readPlan(page)).flatMap((c) => c.lines).filter((l) => l.checked).map((l) => l.text);
  expect(ticked.sort()).toEqual([
    "Agree how we work: write down who to call if an account is taken over.",
    "ChatGPT (staff personal accounts), after the fix above: The supplier uses information about people that you keep in it to train its AI. Ask your trustees to decide whether to accept that.",
    "Mailchimp: Give a second person full access.",
    "Microsoft 365 Business Basic: Keep your own copy of everything in it, and check you can open it.",
  ]);
  // Once: the old keys are gone from the saved list, and a reload keeps the four.
  const saved = JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY));
  for (const k of Object.keys(DONE_34)) expect(saved.done[k]).toBeUndefined();
  await page.reload();
  await page.click("#carryOn");
  await expect(page.locator("#planProgress")).toHaveText("4 of 10 actions done.");
});

test("T17: a tick marks that line Done. in the summary, and no other", async ({ page }) => {
  await exampleOwn(page);
  await tickLine(page, /^Mailchimp: /);
  const done = parseBoard(await page.evaluate(() => board())).secs.flatMap((s) => s.items).filter((l) => / Done\.$/.test(l));
  expect(done).toHaveLength(1);
  expect(done[0]).toMatch(/^- Mailchimp: Give a second person full access\./);
});

test("T18: untick Mailchimp on step 1, press Undo: it comes back with its answers", async ({ page }) => {
  await own(page, ["mailchimp", "xero"]);
  await set(page, 0, BEST);
  await toJob(page, "mailchimp");
  await page.click('[data-lib="mailchimp"]');
  expect(await page.evaluate(() => state.tools.map((t) => t.lib))).toEqual(["xero"]);
  await expect(page.locator("p.undo")).toContainText("Removed Mailchimp and its answers.");
  await page.click("#undoRemove");
  expect(await page.evaluate(() => [state.tools.map((t) => t.lib), state.tools[0].signin, state.tools[0].owner])).toEqual([["mailchimp", "xero"], "Yes", "Lead"]);
  await expect(page.locator('[data-lib="mailchimp"]')).toBeFocused();
  await expect(page.locator("#pickCount")).toContainText("Put back Mailchimp with its answers.");
  // Shown until the next step.
  await page.click('[data-lib="mailchimp"]');
  await page.evaluate(() => go(3));
  await page.evaluate(() => go(2));
  await expect(page.locator("p.undo")).toHaveCount(0);
});

// ---------- Example mode ----------
test("T19: a saved list, then the example and five clicks: this browser's saved list is byte for byte the same", async ({ page }) => {
  await ownState(page, "nonprofit", [{ lib: "zoom", a: best({ signin: "No" }) }, { lib: "canva", a: BEST }]);
  await page.reload();
  await page.waitForFunction(() => typeof render === "function" && !!document.querySelector("#view").children.length);
  const before = await page.evaluate((k) => localStorage.getItem(k), KEY);
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4 && state.mode === "example");
  await page.locator("section.todo input[data-done]").first().check();
  await page.locator('details[data-fold="fits"] > summary').click();
  await page.click("#tab-holders");
  await page.click("#toMatters");
  await page.locator('[data-prio][data-v="High"]').first().click();
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBe(before);
});

test("T20: in the example, a chip then Keep exploring: focus is back on that chip, and it is visible", async ({ page }) => {
  await fresh(page);
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4);
  await page.evaluate(() => go(2));
  const chip = page.locator("section.job:not([hidden]) button.chip[data-lib]:visible").first();
  const id = await chip.getAttribute("data-lib");
  await chip.click();
  await expect(page.locator("#exampleEdit")).toBeVisible();
  await page.click("#exKeep");
  await expect(page.locator("#exampleEdit")).toBeHidden();
  expect(await page.evaluate(() => { const a = document.activeElement; return [a.dataset.lib, a.offsetParent !== null, a.getClientRects().length > 0]; })).toEqual([id, true, true]);
});

test("T21: in the example, who it is for cannot be changed", async ({ page }) => {
  await fresh(page);
  await page.click("#seeExample");
  await page.evaluate(() => go(2));
  await expect(page.locator('#view input[name="org"]')).toHaveCount(0);
  await expect(page.locator('#view input[name="loc"]')).toHaveCount(0);
  await expect(page.locator("#exampleBanner")).toBeVisible();
});

test("T22: a first visit: step 1 in the step bar starts your own list, and the example's banner is hidden", async ({ page }) => {
  await fresh(page);
  // 9 Dec design review (W48-19, item 9): the start screen shows no step bar; its buttons keep their rule (a first visit
  // starts the person's own list), checked here by pressing the hidden button from script.
  await expect(page.locator("nav.steps")).toBeHidden();
  await page.evaluate(() => document.getElementById("nav1").click());
  await page.waitForFunction(() => state.step === 2);
  expect(await page.evaluate(() => state.mode)).toBe("own");
  await expect(page.locator("#exampleBanner")).toBeHidden();
});

test("T23: sole trader and Europe chosen, then the example, then Start your own: the choice is kept", async ({ page }) => {
  await fresh(page);
  await page.getByLabel("A sole trader or freelancer").check();
  await page.locator('#view input[name="loc"][value="EU"]').evaluate((e) => e.click());
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4 && state.mode === "example");
  await page.locator("#exStart").evaluate((e) => e.click());
  await page.waitForFunction(() => state.mode === "own");
  expect(await page.evaluate(() => [state.org, state.loc])).toEqual(["sole", "EU"]);
});

// ---------- Types and locations ----------
async function placeList(page, loc, home) {
  await fresh(page);
  await page.locator(`#view input[name="loc"][value="${loc}"]`).evaluate((e) => e.click());
  if (home) await page.selectOption("#home", home);
  await page.click("#startNew");
  await page.waitForFunction(() => state.step === 2);
}
const visibleChips = (page) => page.$$eval("section.job:not([hidden]) [data-lib]", (cs) => cs.filter((c) => !c.hidden && c.getClientRects().length).map((c) => ({ id: c.dataset.lib, name: c.textContent.replace("✓", "").trim(), region: (BYID[c.dataset.lib] || {}).region || "" })));
const toJobN = (page, n) => page.evaluate((n) => { state.job = n; render(); }, n);

test("T24: Europe, Denmark: job 3 offers ForeningLet and no tool from the UK", async ({ page }) => {
  await placeList(page, "EU", "DK");
  await toJobN(page, 2);
  const chips = await visibleChips(page);
  expect(chips.map((c) => c.name)).toContain("ForeningLet");
  expect(chips.filter((c) => c.region === "UK")).toEqual([]);
});

test("T25: the USA: no tool from the UK in any job until it is searched for", async ({ page }) => {
  await placeList(page, "US");
  for (let n = 0; n < 10; n++) {
    await toJobN(page, n);
    expect((await visibleChips(page)).filter((c) => c.region === "UK"), `job ${n + 1}`).toEqual([]);
  }
  await page.fill("#findTool", "beacon");
  expect((await visibleChips(page)).map((c) => c.id)).toContain("beacon-crm");
});

test("T26: Denmark: job 5 names no UK product, and no heading stands without tools under it", async ({ page }) => {
  await placeList(page, "EU", "DK");
  await toJobN(page, 4);
  const job = page.locator('section.job[data-job="4"]');
  expect(await job.innerText()).not.toContain("BrightPay");
  const empty = await job.evaluate((s) => [...s.querySelectorAll(".group")].filter((g) => g.getClientRects().length && ![...g.querySelectorAll("[data-lib]")].some((c) => !c.hidden)).map((g) => g.querySelector(":is(h2,h3)").textContent));
  expect(empty).toEqual([]);
});

test("T27: a tool typed in: both country lists offer Norway, outside any closed fold", async ({ page }) => {
  await ownState(page, "nonprofit", [{ custom: { name: "Rota sheet", job: "Rota", k: "Software" } }]);
  await page.evaluate(() => go(3));
  const k = await page.evaluate(() => state.tools[0].key);
  for (const f of ["loc", "hq"]) {
    const sel = page.locator(`#${f}-${k}`);
    await expect(sel).toBeVisible();
    expect(await sel.evaluate((s) => !s.closest("details:not([open])"))).toBe(true);
    expect(await sel.locator("option").allTextContents()).toContain("Norway");
  }
  await expect(page.getByRole("group", { name: "Where is the supplier based?" })).toBeVisible();
});

// Every screen of a list, with its text: the list of tools (every job), each tool's questions with More questions
// open, How we work, What to do with every fold open (not the comparison), What matters, and the summary.
async function walk(page, opts) {
  const texts = [];
  const grab = async (where) => texts.push([where, await page.evaluate(() => document.getElementById("view").innerText)]);
  await page.evaluate(() => go(2));
  for (let n = 0; n < 10; n++) { await toJobN(page, n); await grab("job " + (n + 1)); }
  const n = await page.evaluate(() => state.tools.length);
  for (let i = 0; i < n; i++) {
    await page.evaluate((i) => { state.grid = false; state.cur = i; MORE_OPEN[state.tools[i].key] = true; go(3); }, i);
    await page.evaluate(() => document.querySelectorAll("#view details").forEach((d) => (d.open = true)));
    if (opts && opts.hide) await page.evaluate((sel) => document.querySelectorAll(sel).forEach((e) => { e.style.display = "none"; }), opts.hide);
    await grab("tool " + (i + 1));
  }
  // 9 Dec design review (W48-19, item 16): the all-tools grid is retired (Paul, 9 Dec 2026); question-first, the other way to
  // answer, is walked instead, every question (like for like: the same questions for every tool on one screen).
  for (const f of await page.evaluate(() => { go(3); state.qmode = true; return qfList().map((q) => q.f); })) {
    await page.evaluate((f) => { state.qmode = true; state.qf = f; render(); }, f);
    await grab("question " + f);
  }
  await page.evaluate(() => { state.qmode = false; state.grid = false; go(3); toHowPage(); });
  await grab("how we work");
  await page.evaluate(() => go(4));
  await openAll(page);
  if (opts && opts.hide) await page.evaluate((sel) => document.querySelectorAll(sel).forEach((e) => { e.style.display = "none"; }), opts.hide);
  await grab("what to do");
  await page.evaluate(() => go(1));
  await grab("what matters");
  texts.push(["summary", await page.evaluate(() => board())]);
  return texts;
}
const MIXED = [
  { lib: "zoom", a: best({ signin: "No" }) },
  { lib: "chatgpt", a: best({ owner: "", ai: "Yes", reads: "Yes", act: "Yes" }) },
  { lib: "canva", a: best({ fits: "No", value: "Amber" }) },
  { lib: "mailchimp", a: best({ admins: "One person", depend: "Critical", copy: "No" }) },
  { lib: "win11", a: { owner: "Lead", account: "Organisation", admins: "Two or more", depend: "Important", data: "Personal", enc: "No", upd: "Yes", signin: "No", copy: "Yes", value: "Green" } },
  { lib: "keepassxc", a: { owner: "Lead", admins: "One person", depend: "Important", data: "Internal", signin: "Yes", copy: "Yes", value: "Green" } },
  { custom: { name: "Rota sheet", job: "Rota", k: "Software" }, a: best({ where: "Elsewhere", based: "Elsewhere", exp: "No" }) },
];

test("T28: a Danish charity sees no trustee, ICO, NCSC or pound sign anywhere it goes", async ({ page }) => {
  await ownState(page, "nonprofit", MIXED, { loc: "EU", home: "DK", ccy: "DKK", how: { call: "No", rule: "No", written: "No" } });
  for (const [where, text] of await walk(page)) {
    expect(text, where).not.toMatch(/trustee/i);
    expect(text, where).not.toMatch(/\bICO\b|\bNCSC\b|£/);
  }
});

test("T29: a sole trader's questions, answers, summary and page title are in their own words", async ({ page }) => {
  const sole = MIXED.map((x) => ({ lib: x.lib, custom: x.custom, a: Object.assign({}, x.a, x.a.owner === "Lead" ? { owner: "Me" } : {}) }));
  await ownState(page, "sole", sole, { how: { call: "No", rule: "No", written: "No" } });
  const WORDS = /\b(we|our|us|staff|trustees?|everyone|organisation's|their own)\b/i;
  const qa = () => page.evaluate(() => [...document.querySelectorAll("#view fieldset legend, #view fieldset label, #view .field > label, #view section.job > :is(h2,h3), #view .pname, #view .qf h1, #view .qf h2")].map((e) => e.textContent.replace(/\s+/g, " ").trim()));
  const seen = [];
  await page.evaluate(() => go(2));
  for (let n = 0; n < 10; n++) { await toJobN(page, n); seen.push(...(await qa()).map((x) => ["job " + (n + 1), x])); }
  const n = await page.evaluate(() => state.tools.length);
  for (let i = 0; i < n; i++) {
    await page.evaluate((i) => { state.grid = false; state.cur = i; MORE_OPEN[state.tools[i].key] = true; KIND_OPEN[state.tools[i].key] = true; go(3); }, i);
    seen.push(...(await qa()).map((x) => ["tool " + (i + 1), x]));
  }
  // 9 Dec design review (W48-19, item 16): the all-tools grid is retired (Paul, 9 Dec 2026); question-first is walked instead.
  for (const f of await page.evaluate(() => { go(3); state.qmode = true; return qfList().map((q) => q.f); })) {
    await page.evaluate((f) => { state.qmode = true; state.qf = f; render(); }, f);
    seen.push(...(await qa()).map((x) => ["question " + f, x]));
  }
  await page.evaluate(() => { state.qmode = false; state.grid = false; go(3); toHowPage(); });
  seen.push(...(await qa()).map((x) => ["how I work", x]));
  await page.evaluate(() => go(1));
  seen.push(...(await qa()).map((x) => ["what matters", x]));
  seen.push(["title", await page.title()]);
  // Privacy check, 1 Dec 2026: the title goes to the visit counter, so it is the same for every type (the heading says "to me").
  expect(await page.title()).toBe("What matters: Technology Check");
  const b = await page.evaluate(() => board());
  seen.push(...b.split("\n").map((l) => ["summary", l]));
  // The sweep reached the questions, the answers, How I work, What matters and the summary.
  for (const x of ["Do you sign in with a second step, such as a code from your phone?", "I could not work for a week without it", "I need to think about it", "Which of these have you set yourself rules for: accounts, AI and bringing in new tools?" /* W48-19 review (wording) */, "Supporting my purpose and values", "Do you use AI tools for work?"]) expect(seen.map(([, y]) => y).join("\n"), x).toContain(x);
  expect(seen.filter(([w]) => w === "summary").length).toBeGreaterThan(10);
  expect(seen.filter(([, x]) => WORDS.test(x)), "words for an organisation, said to a sole trader").toEqual([]);
  expect(b).not.toContain("(You)");
  // Decision 4: "Fits my values" on screen and in the summary; the register keeps its words.
  await page.evaluate(() => go(4));
  await openAll(page);
  await expect(page.locator("table.health thead")).toContainText("Fits my values");
  expect(await page.evaluate(() => registerRows()[0][6])).toBe("FITS OUR VALUES");
});

for (const [name, org, loc, home] of [["UK charity", "nonprofit", "UK", "GB"], ["Danish charity", "nonprofit", "EU", "DK"], ["cultural organisation", "cci", "UK", "GB"], ["sole trader", "sole", "UK", "GB"]]) {
  test(`T30: ${name}: nobody is told "Your board decide" or "Your trustees decide"`, async ({ page }) => {
    await ownState(page, org, [{ lib: "chatgpt", a: best({ owner: "", ai: "Yes" }) }, { lib: "canva", a: best({ fits: "No" }) }], { loc, home });
    await page.evaluate(() => go(4));
    await openAll(page);
    const b = await page.evaluate(() => board());
    for (const text of [await viewText(page), b]) expect(text).not.toMatch(/Your (board|trustees) decide/);
    // F7: the summary is written to its reader.
    expect(b).not.toMatch(/Your trustees|Your board|\(You\)|\(Nobody yet\)/);
  });
}

for (const org of ["nonprofit", "sole"]) {
  test(`T31: one vocabulary on screen (${org}): no data, Opted out, PLAN FOR IT, Green, Amber, Red or service`, async ({ page }) => {
    await ownState(page, org, MIXED.concat([{ lib: "dropbox", a: best({ decision: "Replace" }) }, { lib: "google-workspace", a: best({ decision: "Reduce dependency" }) }]));
    // How this works is not visited; the supplier's own facts (their panel and the comparison) keep their words.
    const texts = await walk(page, { hide: "details.facts:not(.moredetail):has(dl.factlist), .moredetail > div > p.note, details[data-fold=\"cmp\"]" });
    // The walk reached every screen (ten jobs, nine tools, question-first in place of the grid since 3.8.0, How we work, What to do, What matters).
    // 9 Dec design review (W48-19, item 16): every question-first screen is walked where the grid was one screen.
    const qn = texts.filter(([w]) => w.startsWith("question ")).length;
    expect(qn).toBeGreaterThan(5);
    expect(texts.length).toBe(10 + 9 + qn + 3 + 1);
    expect(texts.find(([w]) => w === "what to do")[1]).toContain("Where your information is kept: the map");
    expect(texts.find(([w]) => w === "tool 1")[1]).toContain("More questions (optional)");
    for (const [where, text] of texts.filter(([w]) => w !== "summary")) {
      const t = text.replace(/data protection/gi, "").replace(/\([^)]*\)/g, "");
      expect(t.match(/\bdata\b/gi), where).toBeNull();
      expect(text, where).not.toMatch(/Opted out|PLAN FOR IT|Plan for it|\bservice\b/i);
      expect(text, where).not.toMatch(/\b(Green|Amber|Red)\b/);
    }
  });
}

test("T32: the whole list is looked at again once a year, on screen and in the summary; never '12 months'", async ({ page }) => {
  for (const tools of [[{ lib: "canva", a: BEST }], MIXED]) {
    await ownState(page, "nonprofit", tools);
    await page.evaluate(() => go(4));
    await openAll(page);
    const text = await viewText(page), b = await page.evaluate(() => board());
    expect(text).toContain("once a year");
    expect(b).toContain("once a year");
    expect(text + b).not.toContain("12 months");
  }
});

test("T33: the privacy line is word for word", async ({ page }) => {
  await fresh(page);
  await expect(page.locator(".privacy b")).toHaveText("No account. Your answers stay in this browser and are never sent anywhere.");
  await page.click("#seeExample");
  await expect(page.locator(".privacy b")).toHaveText("No account. Your answers stay in this browser and are never sent anywhere.");
});

// ---------- Phone (390 by 844) ----------
test("T34: the example at 390px: no sideways scroll on steps 1 to 4", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fresh(page);
  await page.click("#seeExample");
  for (const n of [1, 2, 3, 4]) {
    await step(page, n);
    if (n === 4) await openAll(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `step ${n}`).toBeLessThanOrEqual(390);
  }
});

test("T35: the example at 390px: What to do starts on the first screen; opened, the key comes before the cards", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fresh(page);
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4);
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(await page.evaluate(() => document.getElementById("todoH").getBoundingClientRect().top + scrollY)).toBeLessThan(900);
  // 9 Dec fix round (W48-19, design item 15): the checks are drawn once, with their key above the plan's list of checks;
  // the table has no fold and no second key. The key comes before the table's first row.
  await expect(page.locator('details[data-fold="health"]')).toHaveCount(0);
  await expect(page.locator(".hkey")).toHaveCount(0);
  await expect(page.locator("tr[data-hrow]")).toHaveCount(9);
  expect(await page.evaluate(() => document.getElementById("stripKey").getBoundingClientRect().top < document.querySelector("tr[data-hrow]").getBoundingClientRect().top)).toBe(true);
});

test("T36: copy refused by the browser: the summary is shown, focused and selected, with Select all", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fresh(page);
  await page.click("#seeExample");
  await page.evaluate(() => { Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => Promise.reject(new Error("no")) } }); });
  await page.click("#copyBoardTop");
  const area = page.locator("#copyAreaTop");
  await expect(area).toBeVisible();
  await expect(area).toBeFocused();
  expect(await area.evaluate((a) => [a.selectionStart, a.selectionEnd === a.value.length, a.value.startsWith("Technology check")])).toEqual([0, true, true]);
  await expect(page.locator("#selAllTop")).toBeVisible();
  await expect(page.locator("#copiedTop")).toHaveText("Select all and copy the text below.");
  // On a desktop browser the share button stays hidden: Copy copies.
  await expect(page.locator("#shareTop")).toBeHidden();
});

// ---------- Navigation and focus ----------
test("T37: a list saved with the grid on (before 3.8.0) opens a tool's own page, and so does Change answers", async ({ page }) => {
  await ownState(page, "nonprofit", [{ lib: "zoom", a: BEST }, { lib: "canva", a: BEST }]);
  // 9 Dec design review (W48-19, item 16): the all-tools grid is retired (Paul, 9 Dec 2026): an old flag opens one tool at a time.
  await page.evaluate(() => { state.grid = true; go(3); });
  await expect(page.locator("#askH")).toBeVisible();
  expect(await page.evaluate(() => state.grid)).toBe(false);
  await page.evaluate(() => go(4));
  await page.click("#back2");
  await expect(page.locator("#askH")).toBeVisible();
  await expect(page.locator("#gridH")).toHaveCount(0);
});

test("T38: a saved file with no tools says Opened, where it can be seen", async ({ page }) => {
  await fresh(page);
  const file = JSON.stringify({ app: "stack-check", state: { v: 7, org: "nonprofit", loc: "UK", tools: [] } });
  await page.setInputFiles("#openFile0", { name: "empty.json", mimeType: "application/json", buffer: Buffer.from(file) });
  await expect.poll(() => page.evaluate(() => state.step)).toBe(4);
  await expect(page.locator("#fileStatus")).toBeVisible();
  await expect(page.locator("#fileStatus")).toHaveText("Opened empty.json: 0 tools.");
  // Privacy #21: Delete all my answers is still offered.
  await expect(page.locator("#clearAll")).toBeVisible();
});

test("T39: every step puts focus on its first heading", async ({ page }) => {
  await ownState(page, "nonprofit", [{ lib: "zoom", a: best({ signin: "No" }) }, { lib: "canva", a: BEST }]);
  for (const [n, id] of [[1, "mattersH"], [2, "pickH"], [3, "askH"], [4, "todoH"]]) {
    await page.evaluate((n) => go(n), n);
    expect(await page.evaluate(() => [document.activeElement.id, document.activeElement === document.querySelector("#view h1")] /* 9 Dec design review (W48-19, item 11) */), `go(${n})`).toEqual([id, true]);
  }
});

// ---------- Privacy and escaping ----------
test("T40: a tool named as markup is shown as text in the first step, the undo notice, Worth a look and the summary", async ({ page }) => {
  const NAME = "<img src=x onerror=alert(1)>";
  const dialogs = [];
  page.on("dialog", (d) => { dialogs.push(d.message()); d.dismiss(); });
  await ownState(page, "nonprofit", [{ custom: { name: NAME, job: "x", k: "Software" }, a: best({ signin: "No", where: "UK, EU or EEA", exp: "Yes" }) }, { custom: { name: NAME + "2", job: "x", k: "Software" }, a: best({ value: "Amber", where: "UK, EU or EEA", exp: "Yes", terms: "Yes", recovery: "Yes" }) }]);
  await page.evaluate(() => go(4));
  await expect(page.locator("#firstStep")).toContainText(NAME + ": Turn on two-step sign-in");
  await expect(page.locator(".worthlook")).toContainText(NAME + "2:");
  expect(await page.locator("#view img").count()).toBe(0);
  expect(await page.evaluate(() => board())).toContain("- " + NAME + ": Turn on two-step sign-in");
  await page.evaluate(() => go(2));
  await page.locator("[data-remove]").first().click();
  await expect(page.locator("p.undo")).toContainText("Removed " + NAME + " and its answers.");
  expect(await page.locator("#view img").count()).toBe(0);
  expect(dialogs).toEqual([]);
});

test("T41: a name that starts like a formula is neutralised in the copied register and the CSV", async ({ page }) => {
  await ownState(page, "nonprofit", [{ custom: { name: '=HYPERLINK("http://x","y")', job: "x", k: "Software" }, a: BEST }]);
  const [tsvRow, csvRow] = await page.evaluate(() => [tsv().split("\n")[1], csvText(registerRows()).split("\r\n")[1]]);
  expect(tsvRow.startsWith("'=HYPERLINK(")).toBe(true);
  expect(csvRow.startsWith("\"'=HYPERLINK(")).toBe(true);
  expect(await page.evaluate(() => formulaSafe('=HYPERLINK("x")'))).toBe("'=HYPERLINK(\"x\")");
});

test("T42: a marker in every typed field, every screen visited: nothing leaves the page", async ({ page }) => {
  const MARKER = "ZQ-r3-marker-7731";
  const out = [];
  page.on("request", (r) => { const u = new URL(r.url()); if (u.hostname !== "127.0.0.1" && u.protocol !== "data:" && u.protocol !== "blob:") out.push(r.url()); });
  await ownState(page, "nonprofit", MIXED.map((x) => ({ lib: x.lib, custom: x.custom, a: Object.assign({}, x.a, { owner: MARKER, job: MARKER, next: MARKER, approved: MARKER, renewal: MARKER }) })), { how: { call: "No" } });
  await page.evaluate((m) => { state.tools[0].name = m; render(); }, MARKER);
  await walk(page);
  await page.evaluate(() => { showHow(); });
  await page.evaluate(() => go(4));
  await page.locator("section.todo input[data-done]").first().check();
  await page.click("#copyBoardTop").catch(() => {});
  // Only the analytics script itself may be fetched (it is stubbed; it sends nothing off check.juralabs.org).
  expect(out.filter((u) => !/^https:\/\/analytics\.juralabs\.org\/script\.js$/.test(u))).toEqual([]);
  expect(page.analyticsSent).toEqual([]);
  expect(JSON.stringify(out)).not.toContain(MARKER);
});

// ---------- After review: How we work can be reached again, Undo belongs to its list, a sole trader's reasons ----------
test("decision 2: How we work is offered after the last tool until answered or skipped, and can always be reached", async ({ page }) => {
  await ownState(page, "nonprofit", [{ lib: "zoom", a: BEST }, { lib: "canva", a: BEST }]);
  await page.evaluate(() => { state.cur = 1; go(3); });
  await page.click("#nextT");
  await expect(page.locator("#howH")).toBeVisible();
  // Back, and forward again: still asked (not yet answered or skipped).
  await page.click("#howBack");
  await expect(page.locator("#askH")).toHaveText("Canva");
  await page.click("#nextT");
  await expect(page.locator("#howH")).toBeVisible();
  await page.locator('#view input[name="how-rule"][value="No"]').evaluate((e) => e.click());
  await page.click("#howNext");
  await page.waitForFunction(() => state.step === 4);
  await expect(page.locator('ol.prio > li[data-card="how"]')).toHaveCount(1);
  // Once answered, See what to do goes straight to What to do; How we work is still there to change.
  await page.evaluate(() => { state.cur = 1; go(3); });
  await page.click("#nextT");
  await page.waitForFunction(() => state.step === 4);
  await page.evaluate(() => { state.cur = 0; go(3); });
  await page.click("#toHowW");
  await expect(page.locator('#view input[name="how-rule"][value="No"]')).toBeChecked();
  // 9 Dec design review (W48-19, item 16): the all-tools grid is retired (Paul, 9 Dec 2026); How we work is reached from a tool's "Other ways to answer".
  await page.evaluate(() => { state.grid = true; go(3); });
  await page.click("#toHowW");
  await expect(page.locator("#howH")).toBeVisible();
  await page.click("#howSkip");
  await page.waitForFunction(() => state.step === 4);
});

test("F5: Undo belongs to the list it came from: not after a file is opened, nor after another tab's change", async ({ page }) => {
  await own(page, ["mailchimp", "xero"]);
  await set(page, 0, BEST);
  await toJob(page, "mailchimp");
  await page.click('[data-lib="mailchimp"]');
  await expect(page.locator("#undoRemove")).toBeVisible();
  // A saved file opened on step 1 replaces the list: no Undo from the old one.
  const file = JSON.stringify({ app: "stack-check", state: { v: 7, org: "nonprofit", loc: "UK", tools: [{ name: "Canva", lib: "canva", key: "canva-abcde" }] } });
  await page.setInputFiles("#openAny", { name: "other.json", mimeType: "application/json", buffer: Buffer.from(file) });
  await page.click("#replaceYes");
  await expect.poll(() => page.evaluate(() => state.tools.map((t) => t.name).join())).toBe("Canva");
  await page.evaluate(() => go(2));
  await expect(page.locator("#undoRemove")).toHaveCount(0);
  // The same when another tab replaced the list (adoptSaved puts a new state in place without a step change).
  await toJob(page, "canva");
  await page.click('[data-lib="canva"]');
  await expect(page.locator("#undoRemove")).toBeVisible();
  await page.evaluate(() => { const s = blank(); s.mode = "own"; state = s; state.step = 2; render(); });
  await expect(page.locator("#undoRemove")).toHaveCount(0);
  expect(await page.evaluate(() => state.tools.length)).toBe(0);
});

test("F11: a sole trader's Worth a look lines in the summary are in 'I', with no 'you' or 'your'", async ({ page }) => {
  await ownState(page, "sole", [
    { lib: "zoom", a: best({ owner: "Me", recovery: "No", data: "Internal" }) },
    { lib: "mailchimp", a: best({ owner: "Me", signin: "Not offered", terms: "Yes", where: "UK, EU or EEA", exp: "Yes" }) },
    { lib: "canva", a: best({ owner: "Me", fits: "Needs discussion", data: "None" }) },
  ]);
  const b = await page.evaluate(() => board());
  expect(b).toContain("Worth a look (no action needed):");
  const wl = b.split("Worth a look (no action needed):\n")[1].split("\n\n")[0];
  expect(wl.split("\n").length).toBe(3);
  expect(wl).not.toMatch(/\byou\b|\byour\b/i);
  expect(wl).toContain("I said I need to think about whether I would be comfortable if my clients knew I used it."); // W48-19 review (wording)
});

// ---------- After review: acceptance lines from the fix list ----------
test("F4: Start with this is the first plan line, follows the ticks, and is absent with nothing to do", async ({ page }) => {
  await exampleOwn(page);
  const p = await P(page);
  // "Who:" is left out when nobody is named yet: the step itself says to name someone.
  await expect(page.locator("#firstStep")).toHaveText(`Start with this: ${p[0].text}${/[.!?]$/.test(p[0].text) ? "" : "."}${p[0].who && p[0].who !== "Nobody yet" ? ` Who: ${p[0].who}.` : ""}`);
  await expect(page.locator("#firstStep b")).toHaveText("Start with this:");
  await page.locator("section.todo li.pcard input").first().check();
  await expect(page.locator("#firstStep")).toContainText("Start with this: " + p[1].text);
  await ownState(page, "nonprofit", [{ lib: "canva", a: best({ data: "None", fits: "" }) }]);
  await page.evaluate(() => go(4));
  expect((await P(page)).length).toBe(0);
  await expect(page.locator("#firstStep")).toHaveCount(0);
});

test("F20: the example in Denmark still shows its costs in pounds, not relabelled", async ({ page }) => {
  await fresh(page);
  await page.locator('#view input[name="loc"][value="EU"]').evaluate((e) => e.click());
  await page.selectOption("#home", "DK");
  expect(await page.evaluate(() => state.ccy)).toBe("DKK");
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4);
  await openAll(page);
  await expect(page.locator(".tiles .tile").first()).toContainText("£2,106 a year listed");
  expect(await viewText(page)).not.toContain("DKK");
  expect(await page.evaluate(() => board())).toContain("£2,106");
});

test("F16: the example's Zoom Pro gives every reason in Worth a look (four)", async ({ page }) => {
  await fresh(page);
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4);
  const r = await page.evaluate(() => allReasons(state.tools.find((t) => t.lib === "zoom")));
  expect(r.length).toBeGreaterThanOrEqual(4);
  const li = page.locator(".worthlook li", { hasText: "Zoom Pro:" });
  for (const x of r) await expect(li).toContainText(x);
});

test("F9: plan lines say they are linked to a priority, and coming back from What matters says so", async ({ page }) => {
  await ownState(page, "nonprofit", [{ lib: "mailchimp", a: best({ admins: "One person" }) }, { lib: "zoom", a: best({ signin: "No" }) }], { prio: { independence: "High" } });
  await page.evaluate(() => go(4));
  const mc = page.locator("section.todo li.pcard", { hasText: "Mailchimp:" });
  // 9 Dec design review (W48-19, item 13): when half the actions or more are linked to a high priority, it is said once
  // above the plan instead of on each line.
  const n = await page.locator("section.todo li.pcard").count();
  await expect(page.locator("#prioOnce")).toHaveText(new RegExp(`(This action is|Every action here is|Most of these actions \\(\\d+ of ${n}\\) are) about what matters most to you: Staying in control of our technology\\.`)); // 9 Dec fix round (W48-19, walk-through string table)
  await expect(page.locator("section.todo li.pcard .whyprio")).toHaveCount(0);
  await expect(mc).toBeVisible();
  await expect(page.locator("#prioDone")).toHaveCount(0);
  await page.click("#toMatters");
  await page.click("#toResultsM");
  await expect(page.locator("#prioDone")).toHaveText("Your actions are now in the order of your priorities: Staying in control of our technology.");
});

test("F17: the questions with no tools say why", async ({ page }) => {
  await fresh(page);
  await page.click("#startNew");
  await page.evaluate(() => go(3));
  await expect(page.locator("#askH")).toHaveText("The questions");
  await expect(page.locator("#view")).toContainText("There are no tools on your list yet, so there are no questions to answer.");
  await page.click("#toTools1");
  await page.waitForFunction(() => state.step === 2);
});

// Paul, 2 Dec 2026, and the 3.5 privacy check: Share hands over the summary text only, with the line beside it.
test("Share: only the summary text goes to the share sheet, and the line beside it says so", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.addInitScript(() => { window.__shared = []; navigator.share = (d) => { window.__shared.push(d); return Promise.resolve(); }; });
  await page.goto("/index.html");
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4);
  await expect(page.locator("#shareTop")).toBeVisible();
  await expect(page.locator("#shareNote")).toHaveText("Share passes the summary to the app you choose.");
  await page.click("#shareTop");
  const sent = await page.evaluate(() => [window.__shared, board()]);
  expect(sent[0].length).toBe(1);
  expect(Object.keys(sent[0][0])).toEqual(["text"]);
  expect(sent[0][0].text).toBe(sent[1]);
  await context.close();
});

test("Share: hidden with its line on a desktop", async ({ page }) => {
  await page.goto("/index.html");
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4);
  await expect(page.locator("#shareTop")).toBeHidden();
  await expect(page.locator("#shareNote")).toBeHidden();
});
