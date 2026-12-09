// Technology Check (W48-19): the fix round after the verifiers of 8 December 2026 (accessibility, audience and
// privacy), with Paul's decisions of the same day. scoring.js is unchanged: where a test touches the plan, it checks
// that each tool's light values and suggested action are as scoring.js gives them, and that the plan only regroups
// the words of nextStep.
const { test, expect } = require("@playwright/test");
const { watchErrors, fresh } = require("./helpers");

async function ownList(page, tools, org = "nonprofit", loc = "UK") {
  await page.evaluate(({ tools, org, loc }) => {
    state = blank(); state.mode = "own"; state.org = org; state.loc = loc; state.home = loc === "UK" ? "GB" : loc === "EU" ? "DK" : "";
    tools.forEach((x) => { const t = Object.assign(fromLib(x.lib ? BYID[x.lib] : { name: x.name, job: "" }), x.a || {}); state.tools.push(t); });
    render();
  }, { tools, org, loc });
}
const toTool = (page, i) => page.evaluate((i) => { go(3); state.allPage = false; state.grid = false; state.qmode = false; state.cur = i; render(); }, i);
const FULL = { owner: "Office manager", account: "Organisation", admins: "Two or more", depend: "Important", data: "Personal", signin: "Yes", recovery: "Yes", copy: "Yes", value: "Green" };

test("item 1: Not now on the save prompt gives focus to the next button, in question-first mode too", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await ownList(page, [{ lib: "microsoft-365" }, { lib: "zoom" }]);
  await toTool(page, 0);
  await page.evaluate(() => { SAVE_SHOW = true; drawSavePrompt(); });
  await page.click("#savePromptLater");
  await expect(page.locator("#nextT")).toBeFocused();
  await page.click("#toQF");
  await expect(page.locator("#qfH")).toBeVisible();
  await page.evaluate(() => { SAVE_SHOW = true; drawSavePrompt(); });
  await page.click("#savePromptLater");
  await expect(page.locator("#savePromptLater")).toHaveCount(0);
  await expect(page.locator("#qfNext")).toBeFocused();
  expect(errors).toEqual([]);
});

test("item 11: the map does not offer the UK for an organisation outside it; a UK one is as before", async ({ page }) => {
  await fresh(page);
  const tool = [{ name: "Rota sheet", a: Object.assign({}, FULL, { kind: "Software", exp: "Yes", where: "UK, EU or EEA", based: "UK, EU or EEA" }) }];
  for (const [loc, want, not] of [["EU", "EU or EEA, country not stated", "UK, EU or EEA, country not stated"], ["UK", "UK, EU or EEA, country not stated", null]]) {
    await ownList(page, tool, "nonprofit", loc);
    const labels = await page.evaluate(() => { go(4); const d = document.querySelector('details[data-fold="fits"]'); d.open = true; return document.querySelector("#whereH").closest("section").textContent; });
    expect(labels).toContain(want);
    if (not) expect(labels).not.toContain(not);
  }
});

test("item 13: the all-jobs button says what it will do next, and stays a toggle", async ({ page }) => {
  await fresh(page);
  await page.click("#startNew");
  const b = page.locator("#allJobs");
  await expect(b).toHaveText("Show all jobs on one page");
  await expect(b).toHaveAttribute("aria-pressed", "false");
  await b.click();
  await expect(page.locator("#allJobs")).toHaveText("Show one job at a time");
  await expect(page.locator("#allJobs")).toHaveAttribute("aria-pressed", "true");
  await page.click("#allJobs");
  await expect(page.locator("#allJobs")).toHaveText("Show all jobs on one page");
});

test("item 15: the third answer to the questions for all tools says what happens, and stores the same value", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "mailchimp" }, { lib: "zoom" }]);
  await page.evaluate(() => { go(3); state.allPage = true; render(); });
  for (const k of ["account", "admins"]) {
    const card = page.locator(`label.bopt:has(input[name="all-${k}"][value="Mixed"])`);
    await expect(card).toContainText("It varies, or not sure");
    await expect(card).toContainText("You answer it on each tool");
    await expect(card).not.toContainText("Nothing is filled in");
    await card.click();
    expect(await page.evaluate((k) => state.all[k], k)).toBe("Mixed");
  }
});

test("item 20: a cell is a formula even behind invisible characters, in the CSV and in copied text", async ({ page }) => {
  await fresh(page);
  const r = await page.evaluate(() => ["​=1+1", "﻿+1", "‌-1", "‍@SUM(A1)", "\u0001=1", "\u0007 ​=1", "=1", " @x", "ok", "a=b", "​\"=1"]
    .map((v) => [formulaSafe(v), tsvCell(v)]));
  const quoted = (s) => s.startsWith("'");
  // Every one with a formula character after invisible characters is made safe; the plain ones are left alone.
  expect(r.slice(0, 8).map((x) => quoted(x[0]) && quoted(x[1]))).toEqual(Array(8).fill(true));
  expect(r[8]).toEqual(["ok", "ok"]);
  expect(r[9]).toEqual(["a=b", "a=b"]);
  // Copied text also guards a double quote after invisible characters (it could be unwrapped on paste).
  expect(quoted(r[10][1])).toBe(true);
  // The cell keeps its own characters: only the apostrophe is added.
  expect(r[0][0]).toBe("'​=1+1");
  // And in a downloaded CSV, a tool named so is written as text.
  const csv = await page.evaluate(() => csvText([["Tool"], ["​=HYPERLINK(\"x\")"]]));
  expect(csv).toContain("\"'​=HYPERLINK(\"\"x\"\")\"");
});

test("key tools (Paul's decision): choosing one is the person's answer, Critical with no mark; unticking takes back only what it set", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await ownList(page, [{ lib: "microsoft-365" }, { lib: "zoom", a: { depend: "Important" } }, { lib: "xero", a: { depend: "Critical" } }, { lib: "canva" }]);
  await page.evaluate(() => { go(2); state.review = true; render(); });
  await expect(page.locator("#topHint")).toHaveText("Choose up to five you could not manage without for a week. We ask about those first, and you can see results after them."); // 9 Dec fix round (W48-19), walk-through item 7: the build note is gone
  const chip = (name) => page.locator("[data-top]", { hasText: name });
  for (const n of ["Microsoft 365", "Zoom", "Xero", "Canva"]) await chip(n).click();
  const dep = () => page.evaluate(() => state.tools.map((t) => [t.name, t.depend, isPre(t, "depend"), (t.pre || "").includes("depend")]));
  expect(await dep()).toEqual([["Microsoft 365", "Critical", false, false], ["Zoom", "Critical", false, false], ["Xero", "Critical", false, false], ["Canva", "Critical", false, false]]);
  // Unticking a tool whose answer the tick set gives back the answer it had (blank, or Important).
  await chip("Microsoft 365").click();
  await expect(page.locator("#topCount")).toHaveText("Not chosen: Microsoft 365. 3 of 5.");
  await chip("Zoom").click();
  // Xero was Critical before it was chosen: that is the person's answer, so it stays, and the status line says so.
  await chip("Xero").click();
  await expect(page.locator("#topCount")).toHaveText("Not chosen: Xero. 1 of 5. It is still marked as one you could not work for a week without: you can change that on its page.");
  // Canva: answered on its page after the tick, so the answer is the person's and stays too.
  await page.evaluate(() => { writeAnswer(state.tools[3], "depend", "Critical"); render(); });
  await chip("Canva").click();
  await expect(page.locator("#topCount")).toContainText("It is still marked as one you could not work for a week without");
  expect(await dep()).toEqual([["Microsoft 365", "", false, false], ["Zoom", "Important", false, false], ["Xero", "Critical", false, false], ["Canva", "Critical", false, false]]);
  // Nothing on a key tool's page says its reliance answer was filled in.
  await chip("Microsoft 365").click();
  await page.evaluate(() => { const i = state.tools.findIndex((t) => t.name === "Microsoft 365"); go(3); state.allPage = false; state.cur = i; render(); });
  await expect(page.locator('#view [id^="pre-depend-"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("marker (Paul's decision): a check is marked only when another answer to the filled-in question would change it", async ({ page }) => {
  await fresh(page);
  // Nobody responsible: Someone in charge is a Problem whatever the filled-in access answer says, so it is not marked.
  await ownList(page, [{ lib: "mailchimp", a: Object.assign({}, FULL, { owner: "" }) }]);
  const r = await page.evaluate(() => {
    const t = state.tools[0]; t.admins = "Two or more"; markPre(t, "admins", true);
    const a = preChecks(t).control || "";
    t.owner = "Office manager"; // now the access answer decides between OK and Problem: marked
    return [a, preChecks(t).control, control(t)];
  });
  expect(r).toEqual(["", "admins", r[2]]);
});

test("item 7: counts leave out answers we filled in; question-first counts this question only", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "mailchimp" }, { lib: "zoom" }]);
  await page.evaluate(() => { state.all = { account: "Organisation", admins: "Two or more" }; applyAllDefaults(); });
  await toTool(page, 0);
  // Two answers are filled in (account, access): neither counts until the person answers.
  // 9 Dec design review (W48-19, item 8): the card's top says "Tool N of M" only; what is answered shows in the list of tools under the questions and in the step bar.
  // Filled-in answers still do not count: the tool is not marked answered until the person answers.
  await expect(page.locator("#askCount")).toHaveText("Tool 1 of 2");
  await expect(page.locator('[data-jump="0"]')).not.toHaveClass(/done/);
  await page.getByRole("group", { name: "Whose name is the account in?" }).locator("label", { hasText: "The organisation's" }).click();
  await expect(page.locator('[data-jump="0"]')).not.toHaveClass(/done/);
  await expect(page.locator("#nav2 .sub")).toHaveText("0 of 2 answered");
  await page.evaluate(() => { state.qmode = true; state.qf = "admins"; render(); });
  await expect(page.locator("#qfCount")).toHaveText("Question 3 of 9. This question is answered for 0 of 2 tools. 2 more were filled in by us: check them.");
  await expect(page.locator("#qfCount")).not.toContainText("tools answered");
});

// Fourteen tools, two of them key tools answered in full.
async function quickList(page) {
  const ids = ["microsoft-365", "zoom", "mailchimp", "xero", "canva", "trello", "slack", "dropbox", "bitwarden", "chatgpt", "beacon-crm", "wordpress-com", "eventbrite", "sumup"];
  await ownList(page, ids.map((lib, i) => ({ lib, a: i < 2 ? Object.assign({}, FULL, { top: true, depend: "Critical" }) : {} })));
}

test("item 5: the first results open at What to do; on a phone a long list still to answer is a count with the names folded", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 390, height: 800 });
  await fresh(page);
  await quickList(page);
  await toTool(page, 1);
  await expect(page.locator("#quickGo")).toBeVisible();
  await page.click("#quickGo");
  await page.waitForFunction(() => state.step === 4);
  await expect(page.locator("#todoH")).toBeFocused();
  const ny = page.locator("#notYet");
  await expect(ny).toContainText("12 tools are still to do."); // 9 Dec fix round (W48-19), walk-through item 9
  await expect(ny.locator("details > summary")).toHaveText("Which ones");
  await expect(ny.locator("details p")).toBeHidden();
  await ny.locator("details > summary").click();
  await expect(ny.locator("details p")).toContainText("Mailchimp, Xero");
  // Wider: the names are said in full, as before.
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.evaluate(() => render());
  await expect(page.locator("#notYet")).toContainText("Mailchimp, Xero, "); // 9 Dec fix round (W48-19), walk-through item 9: "X, Y and Z are still to do."
  expect(errors).toEqual([]);
});

test("item 14: question-first mode offers the first results once the key tools are answered", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await quickList(page);
  // One key tool not answered yet: no offer.
  await page.evaluate(() => { state.tools[1].copy = ""; go(3); state.allPage = false; state.qmode = true; state.qf = "copy"; render(); });
  await expect(page.locator("#quickGo")).toHaveCount(0);
  // Answering it brings the offer, without redrawing the screen.
  await page.getByRole("group", { name: /^Zoom/ }).locator("label", { hasText: "Yes, and we have tried it" }).click();
  await expect(page.locator("#quickT")).toHaveText("Your key tools are answered. You can see your first results now. The other 12 tools will show as waiting for answers until you answer them.");
  await page.click("#quickGo");
  await page.waitForFunction(() => state.step === 4);
  await expect(page.locator("#todoH")).toBeFocused();
  expect(errors).toEqual([]);
});

test("item 6: two steps that come after a fix are numbered, not run together", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "dropbox", a: Object.assign({}, FULL, { owner: "", where: "Don't know", exp: "No", copy: "No", depend: "Critical" }) }]);
  const r = await page.evaluate(() => { const t = state.tools[0]; go(4); return { a: action(t), notes: gapNotes(t), next: nextStep(t) }; });
  expect(r.a).toBe("Fix it ourselves, now");
  expect(r.notes.join(" ")).toMatch(/After the fix, there are 2 This year actions: 1\. .+\. 2\. .+\.$/);
  expect(r.notes.join(" ")).not.toContain("shows Problem");
  await expect(page.locator("#gaps summary")).toHaveText("What comes after the first fix (1)"); // 9 Dec design review (W48-19): the heading in warmer words
});

test("item 9: the summary reads on its own: counts of the tools answered, critical tools and devices apart, whose job, which fix", async ({ page }) => {
  await fresh(page);
  const crit = Object.assign({}, FULL, { depend: "Critical" });
  await ownList(page, [
    { lib: "microsoft-365", a: crit }, { lib: "zoom", a: Object.assign({}, crit, { admins: "One person" }) }, { lib: "canva", a: Object.assign({}, FULL, { admins: "One person" }) },
    { lib: "win11", a: { owner: "Office manager", account: "Organisation", admins: "Two or more", depend: "Critical", data: "Personal", enc: "Yes", upd: "Yes", signin: "Yes", copy: "Yes", value: "Green" } },
    { lib: "chatgpt", a: Object.assign({}, FULL, { owner: "", ai: "Yes" }) }, { lib: "mailchimp" },
  ]);
  const b = await page.evaluate(() => board());
  expect(b).toContain("We use 6 tools, including 1 AI tool. So far we have answered for 5 of them. Of those, we could not work without 3 (2 tools and 1 device or desktop app), and 5 hold information about people.");
  expect(b).toContain("(Whoever is responsible for each tool)");
  expect(b).not.toContain("Each tool's person responsible");
  expect(b).toMatch(/- ChatGPT, once its fix in section 2 is done: The supplier uses information about people that we keep in it to train its AI\. Please decide whether we accept that\./);
  expect(b).not.toContain("after the fix above");
  // Nothing answered yet: no counts of nothing.
  await ownList(page, [{ lib: "zoom" }, { lib: "canva" }]);
  const b0 = await page.evaluate(() => board());
  expect(b0).toContain("We use 2 tools. None of them is answered yet.");
  expect(b0).not.toContain("could not work without 0");
});

test("item 12 (report): a typed-in tool's Fits our values is Green only from the person's own four answers", async ({ page }) => {
  await fresh(page);
  const r = await page.evaluate(() => {
    const t = Object.assign(fromLib({ name: "My own tool", job: "" }), { owner: "A", account: "Organisation", admins: "Two or more", depend: "Important", data: "Personal", signin: "Yes", recovery: "Yes", copy: "Yes", value: "Green" });
    const out = [[t.fits, t.rights, t.env, t.ai].join("|"), mission(t)];
    Object.assign(t, { fits: "Yes", rights: "None known", env: "None known", ai: "No" }); out.push(mission(t));
    t.env = ""; out.push(mission(t));
    return out;
  });
  expect(r).toEqual(["|||", "Not checked", "Green", "Amber"]);
});

test("item 16: with nothing to fix now, the verdict counts the plan's actions; Worth a look does not repeat an action", async ({ page }) => {
  await fresh(page);
  const solo = { owner: "Me", account: "Organisation", admins: "One person", depend: "Important", data: "Internal", signin: "Yes", recovery: "No", copy: "Yes", value: "Green" };
  await ownList(page, [{ lib: "xero", a: solo }, { lib: "canva", a: solo }, { lib: "google-workspace", a: Object.assign({}, solo, { value: "Amber" }) }], "sole");
  const r = await page.evaluate(() => { go(4); return { acts: state.tools.map(action), lines: planLines(state.tools.filter(scored)).map((l) => [l.k, l.text]) }; });
  expect(r.acts).toEqual(["Keep", "Keep", "Keep"]);
  const yr = r.lines.filter((l) => l[0] === 2).length;
  expect(yr).toBeGreaterThan(0);
  await expect(page.locator("#verdict")).toHaveText(`Nothing needs fixing now. ${yr} thing${yr === 1 ? "" : "s"} to do this year.`);
  // The backup sign-in codes are an action already: Worth a look does not say them again.
  expect(r.lines.some((l) => /backup sign-in codes/.test(l[1]))).toBe(true);
  const wl = page.locator(".worthlook");
  await expect(wl).not.toContainText("backup sign-in codes");
  await expect(wl).toContainText("Xero: You can only download some of the information.");
  // Google Workspace still has something to say (only partly worth the cost).
  await expect(wl).toContainText("Google Workspace: You said it is only partly worth the cost.");
  const b = await page.evaluate(() => board());
  expect(b.split("Worth a look")[1] || "").not.toContain("backup sign-in codes");
});

test("item 10: the list's group headings and a sole trader's account words follow who it is for; stored values unchanged", async ({ page }) => {
  await fresh(page);
  const heads = async (org) => { await ownList(page, [], org); await page.evaluate(() => { go(2); state.allJobs = true; render(); }); return page.locator(".group :is(h2,h3)").allTextContents(); };
  const n = await heads("nonprofit");
  expect(n).toContain("Supporters and fundraising");
  expect(n).toContain("Staff, payroll and HR");
  const c = await heads("cci");
  expect(c).toContain("Audiences, supporters and fundraising");
  const s = await heads("sole");
  expect(s).toContain("Clients and contacts");
  expect(s).toContain("Payroll and HR");
  expect(s.join(" ")).not.toMatch(/Supporters|Staff/);
  // A sole trader's account question: their work account in their trading name, stored as before.
  await ownList(page, [{ lib: "dropbox" }, { lib: "win11" }], "sole");
  await toTool(page, 0);
  const g = page.getByRole("group", { name: "Whose name is the account in?" });
  await expect(g.getByRole("radio", { name: /My work account, in my trading name/ })).toHaveCount(1);
  await g.getByRole("radio", { name: /My work account, in my trading name/ }).check();
  expect(await page.evaluate(() => state.tools[0].account)).toBe("Organisation");
  await toTool(page, 1);
  const dv = page.getByRole("group", { name: "Are they work devices, or your personal ones?" });
  await expect(dv).toHaveCount(1);
  // Still about who owns them, as the stored value means.
  await expect(dv).toContainText("Bought for my work");
  await expect(dv).toContainText("Bought for myself, and used for work too");
  await page.evaluate(() => { state.allPage = true; render(); });
  await expect(page.getByRole("group", { name: "Are your tools’ accounts usually work accounts, in your own trading name?" })).toHaveCount(1);
  await expect(page.locator("main")).not.toContainText(/business’s|business's/);
});

test("item 8: over many lists, each tool's plan parts (its own lines and the grouped lines it is on) are exactly nextStep", async ({ page }) => {
  await fresh(page);
  const bad = await page.evaluate(() => {
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pickOne = (a) => a[Math.floor(rnd() * a.length)];
    const kinds = ["Software", "AI tool", "Devices", "App on our computers", "Account on a platform"];
    const out = []; let grouped = 0;
    for (const org of ["nonprofit", "cci", "sole"]) for (let n = 0; n < 60; n++) {
      state = blank(); state.mode = "own"; state.org = org;
      for (let i = 0; i < 5; i++) {
        const t = fromLib({ name: "Tool " + i, job: "", k: pickOne(kinds) });
        Object.assign(t, { owner: pickOne(["", "", "Treasurer"]), account: pickOne(OPT.account), admins: pickOne(OPT.admins), depend: pickOne(OPT.depend), data: pickOne(OPT.data),
          signin: pickOne(OPT.signin), recovery: pickOne(OPT.recovery), copy: pickOne(OPT.copy), exp: pickOne(OPT.exp), value: pickOne(OPT.value), fits: pickOne(["Yes", "No"]) });
        if (t.kind === "Devices") { t.enc = pickOne(OPT.enc); t.upd = pickOne(OPT.upd); t.signin = deviceSignin(t); }
        state.tools.push(t);
      }
      const done = state.tools.filter(scored), lines = planLines(done);
      const grp = (id, t) => { const l = lines.find((x) => x.id === id); return !!(l && l.members.includes(t.key)); };
      if (lines.some((l) => l.id === "owners")) grouped++;
      for (const t of done) {
        if (action(t) !== FIX) continue;
        const own = lines.filter((l) => l.t === t && l.k === 0).map((l) => l.text.slice(t.name.length + 2)).join(" ");
        const ps = nextParts(t), inGroup = (p) => (p.c === "o" && grp("owners", t)) || (p.c === "a" && grp("admins", t)) || (p.c === "s" && grp("signin", t));
        const rest = ps.filter((p) => !inGroup(p)).map((p) => p.s).join(" ");
        if (own !== rest || ps.map((p) => p.s).join(" ") !== nextStep(t)) out.push(org + " " + JSON.stringify({ own, rest, step: nextStep(t) }));
        // The owners line says the same words as the part it stands for.
        if (grp("owners", t) && !ps.some((p) => p.c === "o")) out.push(org + " on the owners line without the part: " + t.name);
      }
    }
    return { out, grouped };
  });
  expect(bad.out).toEqual([]);
  expect(bad.grouped).toBeGreaterThan(20);
});

test("item 8: two tools with nobody responsible share one card and one line; earlier ticks carry; scoring unchanged", async ({ page }) => {
  await fresh(page);
  const noOwner = Object.assign({}, FULL, { owner: "" });
  await ownList(page, [{ lib: "dropbox", a: noOwner }, { lib: "canva", a: noOwner }, { lib: "zoom", a: Object.assign({}, noOwner, { admins: "One person" }) }]);
  const before = await page.evaluate(() => state.tools.map((t) => [action(t), safety(t), control(t), exitL(t), mission(t), nextStep(t)]));
  expect(before.map((x) => x[5])).toEqual(["Name someone responsible.", "Name someone responsible.", "Name someone responsible. Give a second person full access."]);
  // A tick saved on Zoom's "Name someone responsible." part, and on Dropbox's whole step, before the line was grouped.
  await page.evaluate(() => { const z = state.tools[2], d = state.tools[0]; state.done = { [djb("t0|" + z.key + "|o")]: true, [djb("t0|" + d.key + "|o")]: true }; go(4); });
  const card = page.locator("ol.prio > li", { has: page.locator(":is(h2,h3)", { hasText: "Nobody is responsible for 3 tools" }) });
  await expect(card).toHaveCount(1);
  await expect(card).toContainText("Dropbox, Canva, Zoom.");
  await expect(card).toContainText("Name someone responsible for each.");
  await expect(card).toContainText("Whoever runs the charity day to day");
  await expect(page.locator("ol.prio > li :is(h2,h3)", { hasText: /^(Dropbox|Canva)$/ })).toHaveCount(0);
  const r = await page.evaluate(() => ({ lines: planLines(state.tools.filter(scored)).map((l) => [l.id, l.text, lineDone(l)]), after: state.tools.map((t) => [action(t), safety(t), control(t), exitL(t), mission(t), nextStep(t)]),
    keys: Object.keys(state.done).filter((k) => state.done[k]), z: djb("owners|" + state.tools[2].key), d: djb("owners|" + state.tools[0].key), c: djb("owners|" + state.tools[1].key) }));
  expect(r.after).toEqual(before);
  const ow = r.lines.find((l) => l[0] === "owners");
  expect(ow[1]).toBe("Name someone responsible for Dropbox, Canva, Zoom.");
  expect(ow[2]).toBe(false);
  expect(r.keys).toContain(r.z);
  expect(r.keys).toContain(r.d);
  expect(r.keys).not.toContain(r.c);
  // Zoom keeps its other part as its own line; the summary has the one line.
  expect(r.lines.map((l) => l[1])).toContain("Zoom: Give a second person full access.");
  const b = await page.evaluate(() => board());
  expect(b).toContain("- Name someone responsible for Dropbox, Canva, Zoom. (Whoever runs the charity day to day)");
  expect(b).not.toContain("Dropbox: Name someone responsible.");
});

test("key tools: a file saved before the decision opens with the key tools' Critical as the person's answer", async ({ page }) => {
  await fresh(page);
  const out = await page.evaluate(() => {
    const a = fromLib(BYID["microsoft-365"]), b = fromLib(BYID["zoom"]);
    Object.assign(a, { top: true, depend: "Critical", pre: "where depend based" });
    Object.assign(b, { depend: "Critical", pre: "depend" }); // filled in from a key tool that is no longer one
    const s = stateFromFile(JSON.stringify({ app: FILE_APP, saved: "x", state: Object.assign(blank(), { tools: [a, b] }) }));
    return s.tools.map((t) => [t.depend, t.pre, t.top]);
  });
  expect(out).toEqual([["Critical", "where based", true], ["", "", undefined]]);
});
