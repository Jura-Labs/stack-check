// Technology Check 3.5 (Paul, 1 Dec 2026, after a flow review; W48-19): one list of actions for the plan, the tiles and
// the copied summary; a tool counts once it is fully answered; every amber has a reason, and "Worth a look" sits
// beside the plan; priorities and ticks can be tried in the example without saving; ticks follow the tool and the
// kind of action; phone cards for the health table; one vocabulary for the five checks; other-country tools only
// when searched; start-screen choices kept; the step bar on a first visit; an empty What to do.
const { test, expect } = require("@playwright/test");
const { fresh, step, openDetail, kindsAgree, readPlan, parseBoard, pick, toJob } = require("./helpers");

const KEY = "stackcheck.v5";
async function own(page, org, tools, extra) {
  await fresh(page);
  await page.evaluate(([org, tools, extra]) => {
    state = blank(); state.mode = "own"; state.org = org; state.loc = "UK"; state.home = "GB"; state.ccy = "GBP";
    state.tools = tools.map((x) => Object.assign(x.lib ? fromLib(BYID[x.lib]) : fromLib(x.custom), x.a || {}));
    Object.assign(state, extra || {});
    state.cur = 0; render(); save();
  }, [org, tools, extra || {}]);
}
async function results(page) { await page.evaluate(() => go(4)); await page.waitForFunction(() => state.step === 4); }
const OK = { owner: "Office manager", account: "Organisation", admins: "Two or more", data: "Personal", signin: "Yes", recovery: "Yes", depend: "Important", terms: "Yes", where: "UK, EU or EEA", copy: "Yes", exp: "Yes", value: "Green" };
const ok = (a) => Object.assign({}, OK, a || {});
const DEV = { owner: "Office manager", account: "Organisation", admins: "Two or more", depend: "Important", data: "Personal", enc: "Yes", upd: "Yes", signin: "Yes", copy: "Yes", value: "Green" };

// ---------- 1. One list: the plan, the tiles and the summary agree, kind by kind ----------
// W48-19 review (phase 2, item 3): one action per tick box: Dropbox's and ChatGPT's two-part fixes are two lines each (8 to fix).
// Fix round (audience item 8): naming someone for Dropbox and ChatGPT is one line: 7 to fix (was 8), 10 actions (was 11).
test("item 1: the worked example: plan, tiles and summary agree (7 to fix, 1 decision, 2 this year)", async ({ page }) => {
  await fresh(page);
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4);
  // Worked out by hand: the sign-in line (Dropbox, ChatGPT), Mailchimp, Dropbox, Windows 10, ChatGPT and Agree how we
  // work; ChatGPT after the fix; Microsoft 365 and the costs card.
  const { pb, tiles, board } = await kindsAgree(page, "example");
  expect(pb.secs.map((s) => s.n)).toEqual([7, 1, 2]);
  expect(board).toContain("10 actions.\n");
  expect(tiles.slice(2).map((t) => t.sub)).toEqual(["actions", "including 1 once ChatGPT (staff personal accounts) is fixed", "actions"]);
  // An AI decision line has the options under it.
  expect(pb.secs[1].options).toHaveLength(3);
  // The health table and its chips still count tools: 5 need something, 4 are fine.
  await expect(page.locator('tr[data-hrow="act"]')).toHaveCount(5); // 9 Dec fix round (W48-19, design item 15: the table's rows; the filter chips are gone)
  await expect(page.locator('tr[data-hrow="ok"]')).toHaveCount(4);
  await expect(page.locator("section.todo p.lead")).toHaveText("4 of your 9 tools are fine. 5 need attention."); // 9 Dec design review (W48-19, item 10): what is fine first
  // 3.5 r3 (text review no. 1): no "across N tools" (it counted five while the lines named six).
  await expect(page.locator("section.todo p.small").filter({ hasText: /^10 actions\./ })).toContainText("10 actions. Ticking marks the job as done. To update the checks, change your answer in step 2."); // 9 Dec design review (W48-19, item 10): one line with the progress
});

test("item 1: a charity with grouped lines, an organisation card and a decision after a fix: the three agree", async ({ page }) => {
  await own(page, "nonprofit", [
    { lib: "zoom", a: ok({ signin: "No" }) },
    { lib: "slack", a: ok({ signin: "No" }) },
    { lib: "xero", a: ok({ admins: "One person" }) },
    { lib: "canva", a: ok({ admins: "One person", value: "Amber" }) },
    { lib: "chatgpt", a: ok({ owner: "", ai: "Yes" }) },
    { lib: "sage-accounting", a: ok({ exp: "No", copy: "No" }) },
  ], { how: { call: "No" } });
  await results(page);
  // By hand: the sign-in line (Zoom, Slack), the admin line (Xero, Canva), ChatGPT, Agree how we work; ChatGPT after
  // the fix; Sage, and the costs card (Canva).
  const { pb, board, plan } = await kindsAgree(page, "charity");
  expect(pb.secs.map((s) => s.n)).toEqual([4, 1, 2]);
  expect(plan[0].lines.map((l) => l.text)).toEqual(expect.arrayContaining([
    "Turn on two-step sign-in (MFA) for everyone in Zoom, Slack, so a password alone is not enough.",
    "Give a second person full access to Xero, Canva.",
    "ChatGPT: Name someone responsible.",
    // 3.5 r3 (F7, text review no. 6): the card's first step after a colon.
    "Agree how we work: write down who to call if an account is taken over.",
  ]));
  // 3.5 r3 (F7, text review no. 4): the plan asks the trustees; the summary, written to them, asks them directly.
  expect(plan[1].lines.map((l) => l.text)).toContain("ChatGPT, after the fix above: The supplier uses information about people that you keep in it to train its AI. Ask your trustees to decide whether to accept that.");
  expect(pb.secs[1].items[0]).toMatch(/^- ChatGPT, once its fix in section 2 is done: The supplier uses information about people that we keep in it to train its AI\. Please decide whether we accept that\. \(/);
  expect(pb.secs[1].options).toHaveLength(3);
  expect(board).not.toMatch(/Also on our list|To decide after the fix|Also to decide|for everyone in these/);
  // The tools are counted by the chips: Zoom, Slack, Xero, Canva, ChatGPT and Sage need something.
  await expect(page.locator('tr[data-hrow="act"]')).toHaveCount(6); // 9 Dec fix round (W48-19, design item 15)
});

test("item 1: a sole trader's plan, tiles and summary agree; the recovery codes are this year", async ({ page }) => {
  await own(page, "sole", [
    { lib: "zoom", a: ok({ owner: "Me", signin: "No", admins: "One person" }) },
    { lib: "canva", a: ok({ owner: "Me", admins: "One person" }) },
    { lib: "chatgpt", a: ok({ owner: "Me", ai: "Yes" }) },
  ]);
  await results(page);
  // By hand: Zoom's sign-in; ChatGPT's decision; the recovery codes (Zoom, Canva).
  const { pb, plan } = await kindsAgree(page, "sole");
  expect(pb.secs.map((s) => s.n)).toEqual([1, 1, 1]);
  // 3.5 r3 (F18): one name for them, "backup sign-in codes", as in the questions.
  expect(plan[2].lines.map((l) => l.text)).toEqual(["Write down the backup sign-in codes for Zoom, Canva, and tell someone you trust where they are."]);
  expect(pb.secs[0].head).toBe("2. What I am fixing now (1)");
});

// ---------- 2. A tool counts once it is fully answered ----------
test("item 2: a half-answered tool is left out of the plan, health table, glance and summary, and the banner says so", async ({ page }) => {
  // Zoom would be a fix (no two-step sign-in, people's details) once answered; depend and copy are not answered yet.
  await own(page, "nonprofit", [
    { lib: "canva", a: OK },
    { lib: "zoom", a: { owner: "Office manager", account: "Organisation", admins: "Two or more", data: "Personal", signin: "No" } },
    { lib: "trello", a: ok({ owner: "" }) },
  ]);
  expect(await page.evaluate(() => state.tools.map((t) => [answered(t), essentialsDone(t)]))).toEqual([[true, true], [true, false], [true, true]]);
  await results(page);
  const banner = page.locator("#notYet") /* 9 Dec design review (W48-19): after the plan now, in What to do */;
  // 3.5 r3 (F2): the banner names the tools not fully answered.
  await expect(banner).toContainText("Zoom is still to do."); // 9 Dec fix round (W48-19, walk-through item 9)
  const plan = await readPlan(page);
  expect(plan.flatMap((c) => c.lines.map((l) => l.text)).filter((t) => /Zoom/.test(t))).toEqual([]);
  expect(await page.$$eval("table.health tr[data-hrow] th", (ths) => ths.map((th) => th.firstChild.textContent))).toEqual(["Trello", "Canva"]);
  expect(await page.locator("section.glance").textContent()).not.toContain("Zoom");
  expect(await page.locator('details[data-fold="fits"] .strip').textContent()).not.toContain("Zoom"); // 3.5 r3 (F2): nor the map's strip
  const b = await page.evaluate(() => board());
  expect(b).not.toMatch(/- Zoom|Zoom:/);
  expect(b).toContain("1 tool is not answered yet and not included below.");
  await kindsAgree(page, "half answered");
  // "Answer them" opens that tool's own page (not the grid), and answering it through the questions counts it.
  await page.evaluate(() => { state.grid = true; });
  await page.click("#finish");
  await page.waitForFunction(() => state.step === 3);
  expect(await page.evaluate(() => [state.grid, state.cur])).toEqual([false, 1]);
  const k = await page.evaluate(() => state.tools[1].key);
  await page.click(`label[for="depend-${k}-1"]`); // It would hurt to lose it
  await page.click(`label[for="copy-${k}-0"]`); // Yes, and we have tried it
  expect(await page.evaluate(() => essentialsDone(state.tools[1]))).toBe(true);
  await results(page);
  await expect(page.locator("#notYet") /* 9 Dec design review (W48-19): after the plan now, in What to do */).toHaveCount(0);
  const plan2 = await readPlan(page);
  expect(plan2[0].lines.map((l) => l.text)).toContain("Zoom: Turn on two-step sign-in (MFA) for everyone, so a password alone is not enough.");
  await kindsAgree(page, "answered");
});

test("item 2: a device and an app can be finished through their own questions, and then count", async ({ page }) => {
  await own(page, "nonprofit", [
    { lib: "win10", a: { owner: "Office manager", account: "Organisation", admins: "Two or more", data: "Personal", copy: "Yes", value: "Green" } },
    { lib: "keepassxc", a: { owner: "Office manager", admins: "One person", data: "Internal", copy: "Yes", value: "Green" } },
  ]);
  expect(await page.evaluate(() => state.tools.map(essentialsDone))).toEqual([false, false]);
  await results(page);
  await expect(page.locator("#notYet") /* 9 Dec design review (W48-19): after the plan now, in What to do */).toContainText("Laptops on Windows 10 and KeePassXC are still to do."); // 9 Dec fix round (W48-19, walk-through item 9) // 3.5 r3 (F2)
  await expect(page.locator("#notYet")).toContainText("Answer the questions for at least one tool to see what to do."); // 9 Dec, Paul's test of 3.8.0 (W48-19): one line, the banner
  await page.click("#finish");
  await page.waitForFunction(() => state.step === 3);
  const [d, a] = await page.evaluate(() => state.tools.map((t) => t.key));
  // The device: locked (Yes) but no longer updated (No), and how much you rely on it.
  await page.click(`label[for="enc-${d}-0"]`);
  await page.click(`label[for="upd-${d}-1"]`);
  await page.click(`label[for="depend-${d}-1"]`);
  expect(await page.evaluate(() => [state.tools[0].signin, essentialsDone(state.tools[0])])).toEqual(["No", true]);
  // The app: sign-in and how much you rely on it.
  await page.evaluate(() => { state.cur = 1; render(); });
  await page.click(`label[for="signin-${a}-2"]`); // This tool does not have it
  await page.click(`label[for="depend-${a}-1"]`);
  expect(await page.evaluate(() => [state.tools[1].signin, essentialsDone(state.tools[1])])).toEqual(["Not offered", true]);
  await results(page);
  await expect(page.locator("#notYet") /* 9 Dec design review (W48-19): after the plan now, in What to do */).toHaveCount(0);
  const { plan } = await kindsAgree(page, "device and app");
  expect(plan[0].lines.map((l) => l.text)).toEqual(expect.arrayContaining([
    "Laptops on Windows 10: Some no longer get security updates: move them to a system that does, or replace them.",
    "KeePassXC: Make sure someone else can open the files, and knows where the master password is kept.",
  ]));
});

// ---------- 3. Every amber has a reason; Worth a look ----------
test("item 3: every amber or red check has a reason, in the Why of the health table", async ({ page }) => {
  for (const setUp of [
    async () => { await fresh(page); await page.click("#seeExample"); await page.waitForFunction(() => state.step === 4); },
    async () => {
      await own(page, "nonprofit", [
        { lib: "canva", a: ok({ fits: "Yes" }) }, // values amber: the three values questions are not answered
        { lib: "xero", a: ok({ exp: "", copy: "Yes" }) }, // exit amber: download not answered
        { lib: "trello", a: ok({ value: "Amber" }) },
        { lib: "zoom", a: ok({ admins: "Don't know" }) }, // control amber: not sure who has full access
        { lib: "facebook-page", a: ok({ where: "" }) },
      ]);
      await results(page);
    },
  ]) {
    await setUp();
    const rows = await page.evaluate(() => state.tools.filter(essentialsDone).map((t) => {
      const w = why(t), checks = { safety: safety(t), control: control(t), exit: exitL(t), mission: mission(t) };
      const missing = Object.keys(checks).filter((k) => (checks[k] === "Amber" || checks[k] === "Red") && !w[k].length);
      const row = document.getElementById("hw-" + t.key);
      return [t.name, missing, t.value === "Amber" || t.value === "Red" || Object.values(checks).some((v) => v === "Amber" || v === "Red"), row ? row.textContent : null];
    }));
    for (const [name, missing, any, text] of rows) {
      expect(missing, name).toEqual([]);
      if (any) { expect(text, name).not.toBeNull(); expect(text.replace(`Reasons for ${name}: `, "").trim().length, name).toBeGreaterThan(0); }
    }
  }
  // The fallback reasons, word for word.
  const r = await page.evaluate(() => state.tools.map((t) => [t.name, [].concat(why(t).control, why(t).exit, why(t).mission)]));
  // 3.5 r3 (decision 3): the reason names the values questions to answer, and a button opens them.
  expect(r.find((x) => x[0] === "Canva")[1]).toEqual(["To check it fully, answer the values questions under More questions: AI training, human rights and the environment."]);
  await expect(page.locator(`#hw-${await page.evaluate(() => state.tools[0].key)} [data-detail]`)).toHaveText(/^Answer the values questions/);
  expect(r.find((x) => x[0] === "Xero")[1]).toEqual(["You may not be able to get your information out."]);
  await expect(page.locator(`#hw-${await page.evaluate(() => state.tools[2].key)}`)).toContainText("You said it is only partly worth the cost.");
});

test("item 3: Worth a look lists the tools with no action needed and an amber, each with its first reason", async ({ page }) => {
  await fresh(page);
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4);
  // From the example's lights (register rows): Zoom Pro AGAAA and Canva GGAGN are No action needed with an amber.
  const worth = page.locator("section.todo .worthlook");
  await expect(worth.locator(":is(h2,h3)")).toHaveText("Worth a look");
  expect(await worth.locator("li b").allTextContents()).toEqual(["Zoom Pro:", "Canva:"]);
  for (const li of await worth.locator("li").all()) expect((await li.textContent()).split(": ").slice(1).join(": ").length).toBeGreaterThan(0);
  // The old list in the detail is gone; "No action needed:" names every tool that is fine.
  await openDetail(page);
  await expect(page.locator("details.detail :is(h2,h3)", { hasText: /^Worth a look$/ })).toHaveCount(0);
  await expect(page.locator("section.todo p.small").filter({ hasText: /^No action needed:/ })).toHaveText("No action needed: Zoom Pro, Canva, Donor CRM (UK-hosted), Plausible Analytics.");
  // A tool with no action needed and a red but no amber is not listed; one with only an amber value is.
  await own(page, "nonprofit", [{ lib: "canva", a: ok({ value: "Red" }) }, { lib: "xero", a: ok({ value: "Amber" }) }, { lib: "trello", a: OK }]);
  await results(page);
  expect(await page.locator("section.todo .worthlook li").allTextContents()).toEqual(["Xero: You said it is only partly worth the cost."]);
  // Nothing amber: no Worth a look.
  await own(page, "nonprofit", [{ lib: "trello", a: OK }]);
  await results(page);
  await expect(page.locator("section.todo .worthlook")).toHaveCount(0);
});

// ---------- 4. The example: priorities and ticks can be tried, and nothing is saved ----------
async function tryExample(page) {
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4);
  await page.evaluate(() => go(1));
  await expect(page.locator("#view p.note").first()).toContainText("This is the example.");
  await page.getByRole("button", { name: "High priority: Keeping costs manageable" }).click();
  await page.locator('#view input[name="pace"]').last().evaluate((e) => e.click());
  await expect(page.locator("#exampleEdit")).toBeHidden();
  await page.click("#toResultsM");
  await page.waitForFunction(() => state.step === 4);
  // 3.5 r3 (decision 2): How we work ends the questions: the last tool's See what to do asks it once.
  await page.evaluate(() => { state.cur = state.tools.length - 1; go(3); });
  await page.click("#nextT");
  await expect(page.locator("#howH")).toBeVisible();
  await expect(page.locator("#view p.note").first()).toContainText("This is the example.");
  await page.locator('#view input[name="how-call"][value="Yes"]').evaluate((e) => e.click());
  await expect(page.locator("#exampleEdit")).toBeHidden();
  expect(await page.evaluate(() => [state.mode, state.prio.money, !!state.pace, state.how.call])).toEqual(["example", "High", true, "Yes"]);
  await page.click("#howNext");
  await page.waitForFunction(() => state.step === 4);
  await expect(page.locator("section.todo .planmeta .muted").filter({ hasText: "This is the example" })).toHaveText("This is the example: you can tick actions to see how the plan works, but nothing is saved."); // 9 Dec design review (W48-19, item 10): in the plan's one line
  const box = page.locator("section.todo input[data-done]").first();
  await box.check();
  await expect(box).toBeChecked();
  await expect(page.locator("#exampleEdit")).toBeHidden();
  const n = await page.locator("section.todo input[data-done]").count();
  await expect(page.locator("#planProgress")).toHaveText(`1 of ${n} actions done.`);
  expect(await page.evaluate(() => state.mode)).toBe("example");
  const pb = parseBoard(await page.evaluate(() => board()));
  expect(pb.done).toBe(1);
}
test("item 4: a first-time visitor can try priorities, pace, How we work and ticks in the example; nothing is saved", async ({ page }) => {
  await fresh(page);
  await tryExample(page);
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBeNull();
});

test("item 4: trying the example leaves a returning visitor's saved list exactly as it was", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "zoom", a: ok({ signin: "No" }) }, { lib: "canva", a: OK }], { prio: { people: "High" } });
  await page.reload();
  await page.waitForFunction(() => typeof render === "function" && !!document.querySelector("#view").children.length);
  // As saved after the visit starts (loading tidies the saved list once: no ticks, the glance tab).
  const saved = await page.evaluate((k) => localStorage.getItem(k), KEY);
  expect(saved).toContain("Zoom");
  await tryExample(page);
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBe(saved);
});

// ---------- 5. Ticks follow the tool and the kind ----------
test("item 5: a ticked decision stays ticked when the place changes its words (UK trustees to Europe board)", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "chatgpt", a: ok({ ai: "Yes" }) }, { lib: "zoom", a: ok({ signin: "No" }) }]);
  await results(page);
  const dec = page.locator("section.todo .pcol.k1 li.pcard");
  await expect(dec).toHaveCount(1);
  await expect(dec).toContainText("ChatGPT: The supplier uses information about people that you keep in it to train its AI. Take it to your trustees.");
  const key = await dec.locator("input").getAttribute("data-done");
  await dec.locator("input").check();
  // Change the place through the list of tools (the fold at the top), then come back.
  await step(page, 1);
  await page.locator('details[data-fold1="org"] > summary').click();
  await page.locator('#view input[name="loc"][value="EU"]').evaluate((e) => e.click());
  await expect.poll(() => page.evaluate(() => state.loc)).toBe("EU");
  await step(page, 3);
  const dec2 = page.locator("section.todo .pcol.k1 li.pcard");
  await expect(dec2).toContainText("Take it to your board.");
  await expect(dec2).not.toContainText("trustees");
  expect(await dec2.locator("input").getAttribute("data-done")).toBe(key);
  await expect(dec2.locator("input")).toBeChecked();
  const b = await page.evaluate(() => board());
  // 3.5 r3 (F7): the summary, written to the board, asks it directly.
  expect(b).toMatch(/\n- ChatGPT: The supplier uses information about people that we keep in it to train its AI\. Please decide whether we accept it\. \([^\n]*\) Done\.\n/);
  expect(b).toContain("2 actions, 1 done.");
  // An answer that changes the line's words but keeps the line (Zoom: No to Not sure) keeps its tick too.
  const fix = page.locator("section.todo .pcol.k0 li.pcard");
  await fix.locator("input").check();
  await page.evaluate(() => { state.tools[1].signin = "Don't know"; render(); });
  await expect(page.locator("section.todo .pcol.k0 li.pcard")).toContainText("Zoom: Check everyone uses two-step sign-in (MFA), and turn it on where they do not.");
  await expect(page.locator("section.todo .pcol.k0 li.pcard input")).toBeChecked();
  // And the ticks are saved with the list.
  expect(Object.keys(JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY)).done)).toHaveLength(2);
});

// ---------- 6. Phone: the health table as cards, and the key above the glance boxes ----------
test("item 6: at 390px the health table is one card per tool, each check named, with no sideways scroll", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // 9 Dec brand round (W48-19): the table shows from five tools (four or fewer are drawn as blocks), so five tools here.
  await own(page, "nonprofit", [{ lib: "zoom", a: ok({ signin: "No" }) }, { lib: "canva", a: OK }, { lib: "sage-accounting", a: ok({ exp: "No", copy: "No" }) }, { lib: "mailchimp", a: OK }, { lib: "trello", a: OK }]);
  await results(page);
  const t = await page.evaluate(() => {
    const tb = document.querySelector("table.health"), head = tb.querySelector("thead").getBoundingClientRect();
    return {
      head: [Math.round(head.width), Math.round(head.height)],
      rows: [...tb.querySelectorAll("tr[data-hrow]")].map((tr) => [getComputedStyle(tr).display, [...tr.querySelectorAll("td[data-label]")].map((td) => [td.dataset.label, getComputedStyle(td, "::before").content, getComputedStyle(td).display])]),
      wide: document.documentElement.scrollWidth,
    };
  });
  expect(t.head).toEqual([1, 1]);
  expect(t.rows).toHaveLength(5);
  for (const [disp, tds] of t.rows) {
    expect(disp).toBe("block");
    expect(tds.map((x) => x[0])).toEqual(["Safe to use", "Someone in charge", "Free to leave", "Worth the cost", "Fits our values", "What to do"]);
    for (const [label, before, d] of tds) { expect(before).toBe(JSON.stringify(label)); expect(d).toBe("flex"); }
  }
  expect(t.wide).toBeLessThanOrEqual(390);
  // At desktop width it is a table again.
  await page.setViewportSize({ width: 1280, height: 900 });
  expect(await page.evaluate(() => getComputedStyle(document.querySelector("table.health tr[data-hrow]")).display)).toBe("table-row");
});

test("item 6: the key to the five marks is above the glance boxes", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "zoom", a: ok({ signin: "No" }) }, { lib: "canva", a: OK }]);
  await results(page);
  const r = await page.evaluate(() => {
    // 3.5 r3 (text review no. 11): the key is three short rows (colour, size, marks) and the marks' order.
    const p = document.querySelector("#panel-layers > ul.key3"), l = document.querySelector("#panel-layers .layers");
    return [[...p.querySelectorAll("li")].map((li) => li.textContent.split(":")[0]).join(","), !!(p.compareDocumentPosition(l) & Node.DOCUMENT_POSITION_FOLLOWING)];
  });
  expect(r).toEqual(["Colour,Size,Marks,In order", true]);
  for (const li of await page.locator("#panel-layers > ul.key3 li").allTextContents()) if (!li.startsWith("In order")) expect(li.split(/\s+/).length, li).toBeLessThan(11);
  await expect(page.locator("#panel-layers > ul.key3")).toContainText("In order: Safe to use, Someone in charge, Free to leave, Worth the cost, Fits our values.");
});

// ---------- 7. Wording ----------
test("item 7: one vocabulary: the values concern, the checks' names in the register and the minis", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "chatgpt", a: ok({ ai: "Yes" }) }, { lib: "mailchimp", a: ok({ fits: "No" }) }]);
  expect(await page.evaluate(() => nextStep(state.tools[0]))).toBe("Take the values concern to your trustees. Record who approved the trade-off, or plan a change.");
  expect(await page.evaluate(() => why(state.tools[1]).mission)).toEqual(["It does not fit your mission."]); // charities keep "mission"
  await results(page);
  await openDetail(page);
  const reg = page.locator("details.detail table.reg").last();
  await expect(reg.locator("td[data-label='The five checks']").first()).toBeVisible();
  expect(await reg.locator("tbody tr").first().locator(".minis .light").allTextContents()).toEqual(["Safe to use: OK", "Someone in charge: OK", "Free to leave: OK", "Worth the cost: OK", "Fits our values: Problem"].map((x) => x)); // 3.5 r3 (F18): OK, Check, Problem
  await page.evaluate(() => { state.org = "cci"; render(); });
  expect(await page.evaluate(() => why(state.tools[1]).mission)).toEqual(["It does not fit your values."]);
});

test("item 7: a sole trader's words, and one tool", async ({ page }) => {
  await own(page, "sole", [{ lib: "byod", a: Object.assign({}, DEV, { owner: "Me", account: "Personal" }) }, { lib: "dropbox", a: ok({ owner: "Me", account: "Personal" }) }]);
  expect(await page.evaluate(() => why(state.tools[0]).control)).toContain("They are your own personal devices.");
  await page.evaluate(() => { state.cur = 1; go(3); });
  await expect(page.getByRole("group", { name: "Is it worth the money and your time?" })).toBeVisible();
  await results(page);
  await expect(page.locator("#panel-layers .stile.personal")).toContainText("In your personal account: Dropbox. If you lose that account, the work goes with it."); // 3.5 r3 (text review no. 10)
  await own(page, "nonprofit", [{ lib: "canva", a: OK }]);
  await results(page);
  await expect(page.locator("section.todo p.lead")).toHaveText("Your tool is working well. Look at this list again once a year."); // 3.5 r3 (F8, F18)
  expect(await page.evaluate(() => board())).toContain("We use 1 tool. ");
});

test("item 7: a tool typed in offers 'In the UK, EU or EEA', with what the EEA adds", async ({ page }) => {
  await own(page, "nonprofit", [{ custom: { name: "Rota sheet", job: "Rota", k: "Software" } }]);
  await page.evaluate(() => go(3));
  const k = await page.evaluate(() => state.tools[0].key);
  await expect(page.locator(`label[for="where-${k}-0"]`)).toHaveText("In the UK, EU or EEAThe EEA adds Norway, Iceland and Liechtenstein");
});

test("item 7: Danish tools are found by a search in a UK list, and shown for Denmark; UK tools likewise in Europe", async ({ page }) => {
  await fresh(page);
  await page.click("#startNew");
  await page.waitForFunction(() => state.step === 2);
  const [dk, uk] = await page.evaluate(() => {
    const all = LIB.flatMap((g) => g.items).filter((t) => !SEARCH_ONLY[t.id]);
    return [all.find((t) => t.region === "DK"), all.find((t) => t.region === "UK")].map((t) => [t.id, t.name]);
  });
  const chip = (id) => page.locator(`#view button.chip[data-lib="${id}"]`);
  // UK list: the Danish tool is not in the main list, a search finds it.
  await toJob(page, dk[0]);
  await expect(chip(dk[0])).toBeHidden();
  await expect(chip(uk[0]).first()).toHaveCount(1);
  await page.fill("#findTool", dk[1]);
  await expect(chip(dk[0])).toBeVisible();
  await pick(page, dk[0]);
  await page.fill("#findTool", "");
  // Once chosen, it stays in view on its job.
  await toJob(page, dk[0]);
  await expect(chip(dk[0])).toBeVisible();
  // Denmark: in the main list.
  await page.evaluate(() => { state.loc = "EU"; state.home = "DK"; render(); });
  await toJob(page, dk[0]);
  await expect(chip(dk[0])).toBeVisible();
  // Elsewhere in Europe: a UK-only tool is found by a search, not shown in the main list.
  await page.evaluate(() => { state.loc = "EU"; state.home = "FR"; render(); });
  await toJob(page, uk[0]);
  await expect(chip(uk[0])).toBeHidden();
  await page.fill("#findTool", uk[1]);
  await expect(chip(uk[0])).toBeVisible();
});

// ---------- 8. Navigation ----------
test("item 8: the organisation and place chosen on the start screen survive a look at the example", async ({ page }) => {
  await fresh(page);
  await page.getByLabel("A cultural or creative organisation").check();
  await page.locator('#view input[name="loc"][value="EU"]').evaluate((e) => e.click());
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4 && state.mode === "example");
  await page.click("#startOwn");
  await page.waitForFunction(() => state.step === 2);
  expect(await page.evaluate(() => [state.mode, state.org, state.loc, state.tools.length])).toEqual(["own", "cci", "EU", 0]);
  // Delete all my answers forgets them: the defaults come back.
  await pick(page, "canva");
  await step(page, 3);
  await openDetail(page);
  await page.click("#clearAll");
  await page.click("#clearYes");
  // 3.5 r3 (F17): Clear and start lands on step 1, with the defaults and no start-screen choice kept.
  await page.waitForFunction(() => state.step === 2);
  expect(await page.evaluate(() => [state.org, state.loc, START_CHOICE])).toEqual(["nonprofit", "UK", null]);
});

test("item 8: the currency chosen on the start screen survives a look at the example", async ({ page }) => {
  await fresh(page);
  await page.locator("#ccySum").click();
  await page.selectOption("#ccy", "SEK");
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4 && state.mode === "example");
  await page.click("#startOwn");
  await page.waitForFunction(() => state.step === 2);
  expect(await page.evaluate(() => [state.ccy, !!state.ccyMine])).toEqual(["SEK", true]);
});

test("item 8: on a first visit, the step bar starts your own empty list; What to do with no tools says to add them", async ({ page }) => {
  await fresh(page);
  expect(await page.evaluate(() => [state.mode, state.step])).toEqual(["example", 0]);
  // 9 Dec design review (W48-19, item 9): the start screen shows no step bar; its buttons keep their rule (a first visit
  // starts the person's own list), checked here by pressing the hidden button from script.
  await expect(page.locator("nav.steps")).toBeHidden();
  await page.evaluate(() => document.getElementById("nav3").click());
  await page.waitForFunction(() => state.step === 4);
  expect(await page.evaluate(() => [state.mode, state.tools.length])).toEqual(["own", 0]);
  await expect(page.locator("#exampleBanner")).toBeHidden();
  await expect(page.locator("#todoH")).toHaveText("What to do");
  await expect(page.locator("#view")).toContainText("Add your tools first, and answer the questions for each. Then this page shows what to do.");
  await expect(page.locator("table.health, section.todo .plan, .tiles")).toHaveCount(0);
  await page.click("#toTools0");
  await page.waitForFunction(() => state.step === 2);
  expect(await page.evaluate(() => [state.mode, state.tools.length])).toEqual(["own", 0]);
});

test("item 8: with a list saved, the step bar from the start screen after the example opens that list", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "canva", a: OK }]);
  await page.reload();
  await page.waitForFunction(() => typeof render === "function" && !!document.querySelector("#view").children.length);
  await page.click("#seeExample");
  await page.waitForFunction(() => state.mode === "example" && state.step === 4);
  await page.evaluate(() => go(0));
  // 9 Dec design review (W48-19, item 9): the start screen shows no step bar; its buttons keep their rule (a first visit
  // starts the person's own list), checked here by pressing the hidden button from script.
  await expect(page.locator("nav.steps")).toBeHidden();
  await page.evaluate(() => document.getElementById("nav1").click());
  await page.waitForFunction(() => state.step === 2);
  expect(await page.evaluate(() => [state.mode, state.tools.map((t) => t.name)])).toEqual(["own", ["Canva"]]);
});

test("item 8: Check it in step 2 opens that tool's own page, not the grid", async ({ page }) => {
  // Trello's export answer is filled in from the supplier's pages and gives an Exit reason, so its card says so,
  // with "Check it in step 2".
  const tr = Object.assign({}, OK, { owner: "", depend: "Critical", copy: "No" }); delete tr.exp; delete tr.where;
  await own(page, "nonprofit", [{ lib: "canva", a: OK }, { lib: "trello", a: tr }], { grid: true });
  await results(page);
  await openDetail(page);
  const b = page.locator("[data-detail]").first();
  await expect(b).toHaveCount(1);
  const key = await b.getAttribute("data-detail");
  await b.click();
  await page.waitForFunction(() => state.step === 3);
  expect(await page.evaluate((k) => [state.grid, state.tools[state.cur].key === k], key)).toEqual([false, true]);
  await expect(page.locator("#askH")).toBeVisible();
});
