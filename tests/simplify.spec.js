// Simpler steps for small charities, and three bug fixes (W44-15, Paul in the terminal, 28 Oct 2026:
// decisions/2026-10-28-stack-check-simplify.md in the brain). Scoring is unchanged: these test words,
// layout and what is shown, not the lights.
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { fresh, step, matters, openDetail, watchErrors, useTheme } = require("./helpers");

// 3.1: organisation type, place and currency are folded at the top of the list of tools.
async function openOrg(page) {
  const f = page.locator('details[data-fold1="org"]');
  if (!(await f.evaluate((d) => d.open))) await f.locator("> summary").click();
}

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const blocking = (r) => r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id + " " + v.nodes[0].target.join(" "));

async function own(page, org, loc, tools) {
  await fresh(page);
  await page.evaluate(([org, loc, tools]) => {
    state = blank(); state.mode = "own"; state.org = org; state.loc = loc; state.home = loc === "UK" ? "GB" : "DK"; state.ccy = loc === "UK" ? "GBP" : "EUR";
    state.tools = tools.map((x) => Object.assign(x.lib ? fromLib(BYID[x.lib]) : fromLib(x.custom), x.a || {}));
    state.cur = 0; render();
  }, [org, loc, tools]);
}
const ANSWERED = { owner: "Office manager", account: "Organisation", admins: "Two or more", depend: "Important", data: "Personal", signin: "Yes", copy: "No" };

// ---------- The three bugs ----------
test("B1: a currency the person chose stays when they change where they are based", async ({ page }) => {
  await fresh(page);
  await page.click("#startNew");
  await openOrg(page); // 3.1: folded at the top of the list of tools
  // Not chosen yet: the location sets it.
  await page.locator('label[for="loc-1"]').click(); // Europe
  await expect.poll(() => page.evaluate(() => state.ccy)).toBe("EUR");
  await page.locator('label[for="loc-0"]').click(); // UK
  await expect.poll(() => page.evaluate(() => state.ccy)).toBe("GBP");
  // Chosen: it stays, whatever the location.
  await page.locator("#ccySum").click();
  await page.selectOption("#ccy", "DKK");
  await expect(page.locator("#ccySum")).toContainText("Danish krone (DKK)");
  for (const i of [1, 2, 0]) {
    await page.locator(`label[for="loc-${i}"]`).click();
    await expect.poll(() => page.evaluate(() => state.loc)).toBe(["UK", "EU", "CA"][i]);
    expect(await page.evaluate(() => state.ccy), `after location ${i}`).toBe("DKK");
  }
  // Clear everything forgets the choice too, so the location sets it again.
  await page.evaluate(() => { state.tools = [fromLib(BYID["xero"])]; render(); });
  await step(page, 3);
  await page.click("#clearAll");
  await page.click("#clearYes");
  await expect.poll(() => page.evaluate(() => [state.ccy, !!state.ccyMine])).toEqual(["GBP", false]);
  // 3.1: Clear everything opens What matters to us, which no longer has the place; it is on the list of tools.
  await step(page, 1);
  await openOrg(page);
  await page.locator('label[for="loc-1"]').click();
  await expect.poll(() => page.evaluate(() => state.ccy)).toBe("EUR");
});

test("B2: a sole trader's summary is in one voice, and has no 'Nothing' above the recovery codes", async ({ page }) => {
  await own(page, "sole", "UK", [
    { lib: "xero", a: Object.assign({}, ANSWERED, { owner: "Me", admins: "One person", data: "Internal" }) },
    { lib: "canva", a: Object.assign({}, ANSWERED, { owner: "Me", admins: "One person", data: "None" }) },
  ]);
  const b = await page.evaluate(() => board());
  expect(b).toContain("1. What I depend on\nI use 2 tools.");
  // Fix round 1: "(0)" never sits above a line. 3.5: the recovery codes are a line under this year, counted there
  // (was a "Plan for it (1):" heading of its own), as on the plan.
  expect(b).toContain("2. What I am fixing now (0)\n- Nothing\n\n3. What I need to decide (0)\n- None\n\n4. What I will look at this year (1)\n- Write down the backup sign-in codes for Xero, Canva, and tell someone "); // 3.5 r3: one name for the codes (F18)
  expect(b).not.toContain("(0)\n- Write down");
  expect(b).not.toContain("Plan for it");
  expect(b).toContain("I look at this list again once a year, and whenever I start using a new tool."); // 3.2: plain wording
  for (const we of ["What we", "We use", "We review", "Your decision", "what we need you"]) expect(b, we).not.toContain(we);
  // One voice: the line the plan shows as "tell someone you trust" is "someone I trust" in the summary, as it was
  // before 3.5 ("Write down the recovery codes and tell someone I trust where they are"). Soft, so the rest still runs.
  expect.soft(b, "one voice in a sole trader's summary").not.toMatch(/\byou\b|\byour\b/);
  // A charity with nothing to fix still says "Nothing", in its own voice.
  await own(page, "nonprofit", "UK", [{ lib: "xero", a: Object.assign({}, ANSWERED, { data: "Internal", copy: "Yes", exp: "Yes" }) }]);
  const c = await page.evaluate(() => board());
  expect(c).toContain("2. What we are fixing now (0)\n- Nothing");
  expect(c).toContain("3. What we need you to decide (0)\n- None"); // 3.5: was "Decisions for the trustees (0):"
  await step(page, 3);
  await expect(page.locator("#outH").locator("xpath=..")).toContainText("what we depend on, what we are fixing now, and what we need you to decide");
});

test("B2: on Decide, a sole trader is told what the summary holds in the same words", async ({ page }) => {
  await own(page, "sole", "UK", [{ lib: "xero", a: Object.assign({}, ANSWERED, { owner: "Me" }) }]);
  await step(page, 3);
  await expect(page.locator("#outH").locator("xpath=..")).toContainText("what I depend on, what I am fixing now, and what I need to decide");
});

test("B3: step 1 no longer mentions online banking, and the example tool is not in the list", async ({ page }) => {
  await fresh(page);
  await page.click("#startNew");
  await expect(page.locator("#view")).not.toContainText("banking");
  await step(page, 1); // 3.1: Start your own already opens the list of tools
  await expect(page.locator("#view")).not.toContainText("banking");
  await expect(page.locator("#view")).toContainText("About 3 minutes a tool when you answer the questions"); // 3.2: the job-by-job intro
  const ph = await page.locator("#newName").getAttribute("placeholder");
  const name = ph.replace(/^For example: /, "");
  expect(await page.evaluate((n) => Object.keys(BYID).some((id) => BYID[id].name.toLowerCase() === n.toLowerCase()), name)).toBe(false);
  await page.fill("#findTool", name);
  await expect(page.locator("#findNone")).toContainText(`Nothing called "${name}"`);
});

// ---------- 1. Decide says which reasons rest on answers from our research or under More detail ----------
test("1: Decide marks reasons from our research and from More detail answers not given", async ({ page }) => {
  await fresh(page);
  expect(await page.evaluate(() => BYID["mailchimp"].w)).toBe("Elsewhere");
  await own(page, "nonprofit", "UK", [{ lib: "mailchimp", a: Object.assign({}, ANSWERED, { exp: "" }) }]);
  await step(page, 3);
  await openDetail(page); // 3.1: the cards are inside the detail fold
  const item = page.locator("ol.prio > li", { hasText: "Mailchimp" });
  await expect(item.locator("p.small.muted").first()).toContainText("Personal information is kept outside the UK, EU or EEA.");
  const note = item.locator("p.srcnote");
  // Fix round 1: one short line per item, the explanation once above the list, and a way to the answer.
  await expect(note).toHaveText("Filled in from the supplier's pages: where the information is kept. Not answered yet: a written agreement about people's information and downloading everything. Check it in step 2 for Mailchimp" /* 3.5 r3 (F18): information, not data */);
  await expect(note).not.toContainText("not your own answer");
  await expect(page.locator("#srcIntro")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Check it in step 2 for Mailchimp" })).toBeVisible();
  // Once the person answers, their answer is no longer marked.
  await page.evaluate(() => { state.tools[0].terms = "No"; state.tools[0].exp = "No"; state.tools[0].where = "Elsewhere"; render(); });
  await expect(note).toHaveText("Filled in from the supplier's pages: where the information is kept. Check it in step 2 for Mailchimp"); // 3.5 r3 (F18)
  // The button goes to that tool's More detail, open and focused.
  await note.getByRole("button").click();
  await expect.poll(() => page.evaluate(() => state.step)).toBe(3); // 3.0: the questions are state.step 3
  await expect(page.locator("#askH")).toHaveText("Mailchimp");
  await expect(page.locator("details.moredetail")).toHaveAttribute("open", "");
  await expect(page.locator("details.moredetail > summary")).toBeFocused();
  await step(page, 3);
  await page.evaluate(() => { state.tools[0].lib = null; render(); });
  await expect(item.locator("p.srcnote")).toHaveCount(0);
  await expect(page.locator("#srcIntro")).toHaveCount(0);
});

test("1: a blank answer is not called 'not answered' when the supplier does not say", async ({ page }) => {
  // Facebook does not publish where it keeps data: our research has "Don't know", so nothing is pre-filled.
  await own(page, "nonprofit", "UK", [{ lib: "facebook-page", a: Object.assign({}, ANSWERED, { where: "" }) }]);
  const r = await page.evaluate(() => { const t = state.tools[0]; const w = why(t); return { lib: BYID["facebook-page"].w || "", control: w.control, note: detailNote(t, w.control) }; });
  expect(["", "Don't know"]).toContain(r.lib);
  expect(r.control).toContain("The platform does not say where it keeps information."); // 3.2: plain wording
  expect(r.note).not.toContain("where the data is kept");
  // A tool added by hand with the same blank answer is told it is not answered.
  await page.evaluate(() => { state.tools[0].lib = null; });
  expect(await page.evaluate(() => { const t = state.tools[0]; return detailNote(t, why(t).control); })).toContain("Not answered yet: where the information is kept.");
});

test("1: step 2 says that some answers are pre-filled", async ({ page }) => {
  await own(page, "nonprofit", "UK", [{ lib: "mailchimp" }, { custom: { name: "Rota sheet", job: "Volunteer rota", k: "Software" } }]);
  await step(page, 2);
  // 3.1: the note outside the fold (#preNote) is gone. The pre-filled answers (where the data is, export) are in
  // More about this tool, closed, and its "Where the data is" heading says they were filled in: check them.
  await expect(page.locator("details.moredetail")).not.toHaveAttribute("open", "");
  await expect(page.locator("#preNote")).toHaveCount(0);
  await page.locator("details.moredetail > summary").click();
  await expect(page.locator("details.moredetail :is(h2,h3)", { hasText: "Where information is kept" }) /* W48-19 review (wording) */).toContainText( /* 3.5 r3 (F18) */"(some answers filled in from the supplier's pages: check them)");
  await page.click("#nextT");
  await expect(page.locator("details.moredetail")).not.toContainText("filled in from the supplier's pages");
});

// ---------- 2. A short header after the start screen ----------
test("2: after the start screen the header is short, and the privacy sentence stays", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await fresh(page);
  // 9 Dec design review (W48-19, item 11): the header is the wordmark and "Technology Check" on every screen; the slogan
  // and the tagline are the start screen's own (its h1), and each other screen's heading is its h1.
  for (const sel of ["header.top .pname", "#view .hero h1", "#view .hero .tagline"]) await expect(page.locator(sel), sel).toBeVisible();
  await page.click("#startNew");
  for (const n of [1, 2, 3, 4]) {
    if (n === 2) await page.evaluate(() => { state.tools = [fromLib(BYID["xero"])]; });
    await step(page, n);
    await expect(page.locator(".tagline"), `step ${n}: the tagline`).toHaveCount(0);
    await expect(page.locator("header.top h1")).toHaveCount(0);
    await expect(page.locator("#view h1")).toBeVisible();
    await expect(page.locator("header.top .pname")).toBeVisible();
    await expect(page.locator(".privacy b")).toHaveText("No account. Your answers stay in this browser and are never sent anywhere.");
    await expect(page.locator(".privacy b")).toBeVisible();
  }
  await expect(page.locator("header.top .pname")).toHaveText("Technology Check");
  // On a phone, the first question of step 2 starts on the first screen.
  await step(page, 2);
  const y = await page.locator("#askH").evaluate((e) => e.getBoundingClientRect().top + window.scrollY);
  expect(y).toBeLessThan(667);
});

// ---------- 3. Step 1 is shorter ----------
test("3: step 1 has no 'Are you returning?', the currency is folded, and asking the team is folded", async ({ page }) => {
  await fresh(page);
  await expect(page.locator("#openFile0")).toBeAttached(); // on the start screen
  await page.click("#startNew");
  // 3.1: Start your own opens the list of tools; the currency is folded inside "For: ..." at its top.
  await expect(page.locator("#view")).not.toContainText("Are you returning?");
  await expect(page.locator("#openFile1")).toHaveCount(0);
  await expect(page.locator("#ccy")).toBeHidden();
  await openOrg(page);
  await expect(page.locator("#ccy")).toBeHidden();
  await expect(page.locator("#ccySum")).toHaveText("More detail (optional: the currency for costs, now Pound sterling (£))");
  await step(page, 1);
  await expect(page.locator("#view")).not.toContainText("Are you returning?");
  await expect(page.locator("#openFile1")).toHaveCount(0);
  const ask = page.locator("details.fold", { hasText: "Before you start, ask your team" });
  await expect(ask).toHaveCount(1);
  await expect(ask).not.toHaveAttribute("open", "");
  await expect(page.locator("#copyAsk")).toBeHidden();
  await ask.locator("summary").click();
  await expect(page.locator("#copyAsk")).toBeVisible();
  // Sole traders have no team to ask.
  await openOrg(page); // 3.1: the organisation type is in the fold at the top of the list
  await page.locator('label[for="org-2"]').click();
  await expect.poll(() => page.evaluate(() => state.org)).toBe("sole");
  await step(page, 1);
  await expect(page.locator("#view")).not.toContainText("ask your team");
  await expect(page.locator("#copyAsk")).toHaveCount(0);
});

// ---------- 4. Plain questions ----------
test("4: plain question titles; the kind is folded for a tool from the list; More detail stays closed", async ({ page }) => {
  await own(page, "nonprofit", "UK", [{ lib: "xero" }, { lib: "win11" }, { custom: { name: "Rota sheet", job: "Volunteer rota", k: "" } }]);
  await step(page, 2);
  const k = await page.evaluate(() => state.tools[0].key);
  // 3.2: the plain questions on each tool's page.
  for (const name of ["Whose name is the account in?", "How many people can change its settings and add or remove people?"]) await expect(page.getByRole("group", { name })).toBeVisible();
  for (const name of ["Kind", "Account", "Admins"]) await expect(page.getByRole("group", { name, exact: true })).toHaveCount(0);
  await expect(page.locator(`#kindFold-${k} > summary`)).toHaveText("What kind of tool it is: Software (change)");
  await expect(page.getByRole("group", { name: "What kind of tool is it?" })).toBeHidden();
  await expect(page.locator(`label[for="owner-${k}"]`)).toHaveText("Who is responsible for it?"); // 3.2
  const hint = await page.locator(`label[for="owner-${k}"] ~ span`).textContent();
  expect(hint).toContain("Treasurer");
  expect(hint).not.toContain("If nobody owns it, leave it blank.");
  // Devices: their own words.
  await page.click("#nextT");
  // 3.2: devices' own plain questions.
  for (const name of ["Who owns the devices?", "If someone leaves, can another person get into their laptop or phone?"]) await expect(page.getByRole("group", { name })).toBeVisible();
  // A tool added by hand: the kind is asked, and More detail is not opened for it.
  await page.click("#nextT");
  await expect(page.getByRole("group", { name: "What kind of tool is it?" })).toBeVisible();
  // 3.1: More about this tool stays closed.
  await expect(page.locator("details.moredetail")).not.toHaveAttribute("open", "");
});

// ---------- 5. Text that only applies in the UK ----------
test("5: Gift Aid and Cyber Essentials are mentioned to UK organisations only", async ({ page }) => {
  await own(page, "nonprofit", "UK", [{ lib: "xero" }]);
  await step(page, 2);
  await expect(page.locator("#view")).toContainText("Gift Aid schedules");
  expect(await page.evaluate(() => reduceText(CARDS.windows10))).toContain("Cyber Essentials");
  await own(page, "nonprofit", "EU", [{ lib: "xero" }]);
  await step(page, 2);
  await expect(page.locator("#view")).not.toContainText("Gift Aid");
  await expect(page.locator("#view")).toContainText("For example statements or payslips downloaded"); // 3.2: the copy question's line
  expect(await page.evaluate(() => reduceText(CARDS.windows10))).not.toContain("Cyber Essentials");
  expect(await page.evaluate(() => reduceText(CARDS.windows10))).toContain("then double each year.");
});

// ---------- 6. Smaller fixes ----------
test("6: sole traders get their own data hint and example approver", async ({ page }) => {
  await own(page, "sole", "UK", [{ lib: "xero" }]);
  await step(page, 2);
  const k = await page.evaluate(() => state.tools[0].key);
  // 3.2: the data question has big answers; "People's details" says whose, in a sole trader's words.
  await expect(page.locator(`label[for="data-${k}-2"]`)).toContainText("Names, emails or addresses of clients");
  await expect(page.getByRole("group", { name: "What do you keep in it?" })).not.toContainText("staff");
  await expect(page.locator(`#approved-${k}`)).toHaveAttribute("placeholder", "For example: Me, June 2026");
  await own(page, "nonprofit", "UK", [{ lib: "xero" }]);
  await step(page, 2);
  await expect(page.locator("input[id^=approved-]")).toHaveAttribute("placeholder", "For example: Chair, June 2026");
});

test("6: the skip link names where it goes on each step", async ({ page }) => {
  await fresh(page);
  await expect(page.locator("a.skip")).toHaveText("Skip to the start");
  // 3.0: What matters to us is first, and the map (old step 4) is part of what to do.
  const want = { matters: "Skip to what matters", 1: "Skip to your tools", 2: "Skip to the questions", 3: "Skip to what to do", 4: "Skip to what to do" };
  for (const n of ["matters", 1, 2, 3, 4]) {
    if (n === "matters") await matters(page); else await step(page, n);
    await expect(page.locator("a.skip")).toHaveText(want[n]);
  }
});

test("6: on a 320px phone each step name in the bar is on one line", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await fresh(page);
  await step(page, 2);
  const lines = await page.$$eval("nav.steps .short", (els) => els.map((e) => { const r = document.createRange(); r.selectNodeContents(e); return [e.textContent, r.getClientRects().length]; }));
  expect(lines).toEqual([["Tools", 1], ["Questions", 1], ["To do", 1]]); // 3.1: Your tools, The questions, What to do
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("6: print leaves out the copy and save buttons and 'Thinking of changing', and prints the date", async ({ page }) => {
  await fresh(page);
  await step(page, 3);
  await openDetail(page); // 3.1: the register is inside the detail fold; opened, it should print
  await expect(page.locator("#printDate")).toBeHidden();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator('section[aria-labelledby="outH"]')).toBeHidden();
  await expect(page.locator('section[aria-labelledby="chgH"]')).toBeHidden();
  // 3.1: soft, so the checks after it still run while the opened detail fold does not print (print.css hides details.fold).
  await expect.soft(page.locator("#regH")).toBeVisible();
  await expect(page.locator("#printDate")).toBeVisible();
  const today = await page.evaluate(() => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }));
  await expect(page.locator("#printDate")).toHaveText(new RegExp(`^Printed ${today} from Technology Check \\d+\\.\\d+\\.\\d+\\.$`));
});

test("6: when two-step sign-in is 'Not sure', the step is to check it first; scoring is unchanged", async ({ page }) => {
  await own(page, "nonprofit", "UK", [{ lib: "dropbox", a: Object.assign({}, ANSWERED, { signin: "Don't know" }) }, { lib: "slack", a: Object.assign({}, ANSWERED, { signin: "No" }) }]);
  const r = await page.evaluate(() => state.tools.map((t) => [action(t), safety(t), nextStep(t)]));
  // 3.2: plain wording for the sign-in steps; the actions and lights are unchanged.
  expect(r[0]).toEqual(["Fix it ourselves, now", "Red", "Check everyone uses two-step sign-in (MFA), and turn it on where they do not."]);
  expect(r[1]).toEqual(["Fix it ourselves, now", "Red", "Turn on two-step sign-in (MFA) for everyone, so a password alone is not enough."]);
  await page.evaluate(() => { state.org = "sole"; state.tools[0].owner = "Me"; });
  expect(await page.evaluate(() => nextStep(state.tools[0]))).toBe("Check you use two-step sign-in (MFA), and turn it on if not.");
});

// ---------- Accessibility of the new folds ----------
test("axe: the new folds, open, in light and dark, at phone width", async ({ page }) => {
  const errors = watchErrors(page);
  for (const scheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.setViewportSize({ width: 320, height: 800 });
    // 3.1: the start screen asks who it is for, with the currency folded.
    await fresh(page);
    await useTheme(page, scheme); // the page's own switch: the light run is light (fix round, 8 Dec 2026)
    await page.evaluate(() => { localStorage.clear(); state = example(); state.step = 0; render(); }); // no list of their own yet
    // 9 Dec design review (W48-19, item 9): who it is for is folded behind "Set up for: ... Change"; opened here.
    await page.evaluate(() => { document.querySelector(`details[data-fold1="setup"]`).open = true; });
    await page.locator("#ccySum").click();
    expect(blocking(await new AxeBuilder({ page }).withTags(TAGS).analyze()), `start ${scheme}`).toEqual([]);
    await own(page, "nonprofit", "UK", [{ lib: "xero" }, { custom: { name: "Rota sheet", job: "Volunteer rota", k: "Software" } }]);
    // 3.1: the organisation and currency folds are at the top of the list, with asking the team.
    await step(page, 1);
    await openOrg(page);
    await page.locator("#ccySum").click();
    await page.locator("details.fold > summary", { hasText: "ask your team" }).click();
    expect(blocking(await new AxeBuilder({ page }).withTags(TAGS).analyze()), `step 1 ${scheme}`).toEqual([]);
    await matters(page);
    expect(blocking(await new AxeBuilder({ page }).withTags(TAGS).analyze()), `matters ${scheme}`).toEqual([]);
    await step(page, 2);
    const k = await page.evaluate(() => state.tools[0].key);
    // 3.1: the kind of a tool from the list is inside More about this tool.
    await page.locator("details.moredetail > summary").click();
    await page.locator(`#kindFold-${k} > summary`).click();
    expect(blocking(await new AxeBuilder({ page }).withTags(TAGS).analyze()), `step 2 ${scheme}`).toEqual([]);
    await page.evaluate(() => { state.tools[0].exp = ""; Object.assign(state.tools[0], { owner: "Treasurer", account: "Organisation", admins: "Two or more", depend: "Important", data: "Personal", signin: "Yes", copy: "No" }); });
    await step(page, 3);
    expect(blocking(await new AxeBuilder({ page }).withTags(TAGS).analyze()), `step 3 ${scheme}`).toEqual([]);
  }
  expect(errors).toEqual([]);
});
