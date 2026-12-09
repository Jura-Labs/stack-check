// Technology Check review of 8 December 2026 (W48-19), phase 6: question-first mode, role chips for "Who is responsible?",
// a mark on a check that rests on an answer we filled in and the person has not confirmed, and two small wording fixes.
// scoring.js is unchanged, and so are the stored values: these tests compare stored answers, not only the lights.
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { watchErrors, fresh, step, useTheme } = require("./helpers");

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const summary = (v) => v.map((x) => `${x.impact} ${x.id}: ${x.help} (${x.nodes.length}) e.g. ${x.nodes[0].target.join(" ")}`);

async function ownList(page, tools, org = "nonprofit") {
  await page.evaluate(({ tools, org }) => {
    state = blank(); state.mode = "own"; state.org = org; state.loc = "UK"; state.home = "GB";
    tools.forEach((x) => { const t = Object.assign(fromLib(x.lib ? BYID[x.lib] : { name: x.name, job: "" }), x.a || {}); state.tools.push(t); });
    render();
  }, { tools, org });
}
const toTool = (page, i) => page.evaluate((i) => { go(3); state.allPage = false; state.grid = false; state.qmode = false; state.cur = i; render(); }, i);

test("phase 6 (leftovers): the updates question's hints follow the device, and the tick note speaks of checks", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "win11" }, { lib: "work-phones" }, { lib: "chromebooks" }, { lib: "linux-laptops" }, { lib: "mac" }]);
  const upd = () => page.getByRole("group", { name: "Do they still get security updates?" });
  await toTool(page, 0);
  await expect(upd()).toContainText("Windows 10 stopped getting free updates in October 2025");
  for (const [i, words] of [[1, "The phone's Settings shows"], [2, "About ChromeOS"], [3, "Ask whoever set them up"], [4, "Software Update in System Settings"]]) {
    await toTool(page, i);
    await expect(upd()).not.toContainText("Windows 10");
    await expect(upd().getByText(words)).toBeVisible();
  }
  // The tick note says "checks", as the rest of the tool does.
  await page.evaluate(() => { state = example(); render(); go(4); });
  await expect(page.locator("section.todo p.small").filter({ hasText: /Ticking marks/ })).toContainText("To update the checks, change your answer in step 2.");
});

test("phase 6 (role chips): after the first answer, the roles used are one tap away, by keyboard too; a sole trader has Me", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await ownList(page, [{ lib: "microsoft-365" }, { lib: "mailchimp" }, { lib: "zoom" }]);
  await toTool(page, 0);
  // Nothing used yet: no buttons.
  await expect(page.locator(".rolechips")).toHaveCount(0);
  await page.fill("#owner-" + (await page.evaluate(() => state.tools[0].key)), "Treasurer");
  await page.click("#nextT");
  const chips = page.getByRole("group", { name: /Already used in your list, for Mailchimp/ });
  await expect(chips.getByRole("button", { name: "Treasurer" })).toBeVisible();
  // By keyboard: from the text box, Tab reaches the button, and Enter answers.
  const key = await page.evaluate(() => state.tools[1].key);
  await page.focus("#owner-" + key);
  await page.keyboard.press("Tab");
  await expect(chips.getByRole("button", { name: "Treasurer" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#owner-" + key)).toHaveValue("Treasurer");
  expect(await page.evaluate(() => state.tools[1].owner)).toBe("Treasurer");
  await expect(page.locator("#askStatus")).toContainText("Responsible: Treasurer.");
  // Written as first typed, once each.
  await page.click("#nextT");
  await expect(page.locator(".rolechips .rchip")).toHaveText(["Treasurer"]);
  // 9 Dec design review (W48-19, item 16): the all-tools grid is retired (Paul, 9 Dec 2026); question-first offers the roles used
  // as buttons under each box, as a tool's page does (replaces the grid's suggestions, like for like).
  await page.evaluate(() => { state.qmode = true; state.qf = "owner"; render(); });
  await expect(page.locator(".qftools .rolechips").first().locator(".rchip")).toHaveText(["Treasurer"]);
  // A sole trader is offered "Me" from the start.
  await ownList(page, [{ lib: "xero" }], "sole");
  await toTool(page, 0);
  await page.getByRole("button", { name: "Me", exact: true }).click();
  expect(await page.evaluate(() => state.tools[0].owner)).toBe("Me");
  expect(errors).toEqual([]);
});

// A mixed list: the Microsoft account, a key tool, a platform page, two kinds of device, a program, and a tool typed in.
const MIXED = [{ lib: "microsoft-365" }, { lib: "mailchimp", a: { top: true } }, { lib: "facebook-page" }, { lib: "win10" }, { lib: "work-phones" }, { lib: "gimp" }, { name: "Our booking system" }];
const FIELDS = ["kind", "owner", "account", "admins", "depend", "data", "signin", "enc", "upd", "recovery", "copy", "exp", "where", "based", "value", "fits"];
async function setUp(page, org) {
  await ownList(page, MIXED, org);
  // Answers for all tools, so some answers are filled in and marked; then the key tool first, as step 2 does.
  await page.evaluate(() => { state.all = { sso: "Most", mfa: "Yes", account: "Organisation", admins: "One person" }; applyAllDefaults(); state.tools.forEach(applyDefaults); topFirst(); });
}
// The same answer for the same tool and question, whichever way it is asked: a typed-in tool is online software.
function pick(name, tool, values) {
  const f = name.slice(0, name.indexOf("-"));
  if (f === "kind") return "Software";
  let h = 0; for (const c of f + "|" + tool) h = (h * 31 + c.charCodeAt(0)) % 997;
  return values[h % values.length];
}
const nameOf = (page, key) => page.evaluate((k) => state.tools.find((t) => t.key === k).name, key);
// Answers every question in a container by clicking the answer's label, as a person would (choosing a filled-in answer
// again included). Returns the questions answered, as "tool name: field".
async function answerAll(page, scope, done) {
  for (let n = 0; n < 40; n++) {
    const names = await page.evaluate((scope) => [...new Set([...document.querySelectorAll(scope + ' input[type=radio]')].map((r) => r.name))], scope);
    const todo = names.filter((x) => !done.has(x) && FIELDS.includes(x.slice(0, x.indexOf("-"))));
    if (!todo.length) break;
    const name = todo[0];
    const values = await page.evaluate((name) => [...document.querySelectorAll(`input[name="${name}"]`)].map((r) => r.value), name);
    const tool = await nameOf(page, name.slice(name.indexOf("-") + 1));
    const id = await page.evaluate(({ name, v }) => document.querySelector(`input[name="${name}"][value="${CSS.escape(v)}"]`).id, { name, v: pick(name, tool, values) });
    await page.click(`label[for="${id}"]`);
    done.add(name);
  }
}
const stored = (page) => page.evaluate((F) => state.tools.map((t) => { const o = { name: t.name, pre: preList(t) || [] }; F.forEach((f) => { o[f] = t[f] || ""; }); o.pre = o.pre.slice().sort(); return o; }), FIELDS);

for (const org of ["nonprofit", "sole"]) {
  test(`phase 6 (question-first): the answers are the tool pages' answers, for the same choices (${org})`, async ({ page }) => {
    const errors = watchErrors(page);
    await fresh(page);
    // By the tool pages.
    await setUp(page, org);
    const keys = await page.evaluate(() => state.tools.map((t) => t.key));
    const seenPages = [];
    for (let i = 0; i < keys.length; i++) {
      await toTool(page, i);
      await page.fill("#owner-" + keys[i], i % 2 ? "Treasurer" : "Office manager");
      const done = new Set();
      await answerAll(page, "#view .bigqs", done);
      seenPages.push(...[...done].map((x) => x.slice(0, x.indexOf("-")) + "|" + x.slice(x.indexOf("-") + 1)));
    }
    const byPages = await stored(page);

    // The same list again, by question-first mode, from the tool page's button.
    await setUp(page, org);
    const keys2 = await page.evaluate(() => state.tools.map((t) => t.key));
    await toTool(page, 0);
    await page.click("#toQF");
    await expect(page.locator("#qfH")).toBeFocused();
    const seenQF = [];
    for (let q = 0; q < 30; q++) {
      const f = await page.evaluate(() => state.qf);
      if (f === "owner") for (let i = 0; i < keys2.length; i++) await page.fill("#qfo-" + keys2[i], i % 2 ? "Treasurer" : "Office manager");
      const done = new Set();
      await answerAll(page, "#view .qftools", done);
      seenQF.push(...[...done].map((x) => x.slice(0, x.indexOf("-")) + "|" + x.slice(x.indexOf("-") + 1)));
      if ((await page.locator("#qfNext").textContent()) !== "Next question") break;
      await page.click("#qfNext");
    }
    // Keys differ between the two lists; compare by position.
    const norm = (seen, ks) => seen.map((s) => { const [f, k] = s.split("|"); return ks.indexOf(k) + ":" + f; }).sort();
    expect(norm(seenQF, keys2)).toEqual(norm(seenPages, keys));
    expect(await stored(page)).toEqual(byPages);
    expect(await page.evaluate(() => state.tools.every(essentialsDone))).toBe(true);
    expect(errors).toEqual([]);
  });
}

test("phase 6 (question-first): key tools first, each question only for the tools it applies to, and marks go when answered", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await setUp(page, "nonprofit");
  await page.evaluate(() => { go(3); state.allPage = false; state.qmode = true; state.qf = "signin"; render(); });
  const names = () => page.locator(".qftools .qft legend b").allTextContents();
  // Sign-in: not for laptops or phones (they have their own two questions), as on the tool page.
  expect(await names()).toEqual(["Mailchimp", "Microsoft 365", "Facebook and Instagram", "GIMP", "Our booking system"]);
  await expect(page.locator(".qf")).toContainText("Not asked for Laptops on Windows 10, Work phones (iPhone or Android): it does not apply to them.");
  await expect(page.locator(".qftools .qft").first()).toContainText("(key tool)");
  // Filled in from the questions for all tools: marked, and counted.
  await expect(page.locator("#qfCount")).toHaveText("Question 7 of 15. This question is answered for 0 of 5 tools. 4 more were filled in by us: check them.");
  const ms = page.getByRole("group", { name: /^Microsoft 365/ });
  await expect(ms.locator(".prefill")).toContainText("We filled this in, check it");
  // Choosing the same answer again makes it the person's own: the mark goes, as on the tool page.
  await ms.locator("label", { hasText: "Yes, everyone" }).click();
  await expect(ms.locator(".prefill")).toHaveCount(0);
  expect(await page.evaluate(() => isPre(state.tools[1], "signin"))).toBe(false);
  await expect(page.locator("#qfCount")).toHaveText("Question 7 of 15. This question is answered for 1 of 5 tools. 3 more were filled in by us: check them.");
  // A different answer: the mark goes too, and it is the stored value the tool page would write.
  const mc = page.getByRole("group", { name: /^Mailchimp/ });
  await mc.locator("label", { hasText: "No, just a password" }).click();
  await expect(mc.locator(".prefill")).toHaveCount(0);
  expect(await page.evaluate(() => [state.tools[0].signin, isPre(state.tools[0], "signin")])).toEqual(["No", false]);
  // Locked if lost: only the two kinds of device, each with its own place to look.
  await page.evaluate(() => { state.qf = "enc"; render(); });
  expect(await names()).toEqual(["Laptops on Windows 10", "Work phones (iPhone or Android)"]);
  await expect(page.getByRole("group", { name: /^Work phones/ })).toContainText("A passcode or PIN");
  // Recovery is asked only where two-step sign-in is Yes (Microsoft 365, and the tool typed in, filled in from the questions for all tools), not for a program.
  await page.evaluate(() => { state.qf = "recovery"; render(); });
  expect(await names()).toEqual(["Microsoft 365", "Our booking system"]);
  // Back to one tool at a time, and its "Other ways to answer" offers this mode too (9 Dec design review (W48-19, item 16): the all-tools grid is retired (Paul, 9 Dec 2026)).
  await page.click("#qfPages");
  await expect(page.locator("#askH")).toBeFocused();
  await page.click("#toQF");
  await expect(page.locator("#qfH")).toBeFocused();
  expect(errors).toEqual([]);
});

test("phase 6 (question-first): no sideways scroll at 320px on any question, and the keyboard moves through them", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await fresh(page);
  await setUp(page, "nonprofit");
  await page.evaluate(() => { go(3); state.allPage = false; state.qmode = true; state.qf = "kind"; render(); });
  const fs = await page.evaluate(() => qfList().map((q) => q.f));
  for (const f of fs) {
    await page.evaluate((f) => { state.qf = f; render(); }, f);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), f).toBeLessThanOrEqual(320);
  }
  await page.evaluate(() => { state.qf = "kind"; render(); });
  await page.focus("#qfNext");
  await page.keyboard.press("Enter");
  await expect(page.locator("#qfH")).toBeFocused();
  await expect(page.locator("#qfH")).toHaveText("Who is responsible for it?");
  await expect(page.locator("#askStatus")).toHaveText(/Question 2 of \d+\. This question is answered for 0 of 7 tools\./);
  await page.click("#qfPrev");
  await expect(page.locator("#qfH")).toHaveText("What kind of tool is it?");
});

for (const width of [320, 555, 1100]) for (const scheme of ["light", "dark"]) {
  test(`axe: question-first mode, ${scheme}, ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ colorScheme: scheme });
    await fresh(page);
    await useTheme(page, scheme); // the page's own switch: the light run is light (fix round, 8 Dec 2026)
    await setUp(page, "nonprofit");
    await page.evaluate(() => { state.tools[2].owner = "Treasurer"; go(3); state.allPage = false; state.qmode = true; state.qf = "signin"; render(); });
    let r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(summary(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical"))).toEqual([]);
    await page.evaluate(() => { state.qf = "owner"; render(); });
    await expect(page.locator(".rolechips").first()).toBeVisible();
    r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(summary(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical"))).toEqual([]);
  });
}

test("phase 6 (role chips): in the example, a role button is stopped like typing, and nothing changes", async ({ page }) => {
  await fresh(page);
  await page.evaluate(() => { state = example(); state.step = 3; state.cur = 3; render(); });
  const before = await page.evaluate(() => state.tools[3].owner);
  await page.locator(".rolechips .rchip").first().click();
  await expect(page.locator("#exampleEdit")).toBeVisible();
  expect(await page.evaluate(() => state.tools[3].owner)).toBe(before);
});

// Microsoft 365 answered in full, except that two-step sign-in is the answer filled in from the questions for all tools.
async function unconfirmed(page) {
  await ownList(page, [{ lib: "microsoft-365", a: { owner: "Office manager", account: "Organisation", admins: "Two or more", depend: "Important", data: "Personal", copy: "Yes", value: "Green", terms: "Yes", recovery: "Yes" } }, { lib: "zoom" }]);
  await page.evaluate(() => { state.all = { sso: "Some", mfa: "Yes" }; applyAllDefaults(); });
}

test("phase 6 (trust): a check resting on an answer we filled in says so, in the live checks and the results, until confirmed", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await unconfirmed(page);
  const before = await page.evaluate(() => state.tools.map((t) => CHECKS.map((c) => checkVal(t, c[0]))));
  // The live checks: Safe to use shows OK, and says it depends on an answer not confirmed (Paul, 8 Dec 2026, fix round:
  // "Go to the answers we filled in", naming the questions, one of them under More questions).
  await toTool(page, 0);
  const safe = page.locator("#liveLights .chk").first();
  await expect(safe).toHaveText("Safe to use: OK (filled in, not confirmed)");
  await expect(page.locator("#uncLive")).toContainText("Go to the answers we filled in");
  await expect(page.locator("#uncLive")).toContainText("Does everyone sign in with a second step, such as a code from their phone?");
  await expect(page.locator("#uncLive")).toContainText("(in More questions)");
  await expect(page.locator("#liveLights")).not.toContainText("rests on");
  // More questions says it holds answers we filled in that a check depends on.
  await expect(page.locator("details.moredetail > summary")).toContainText(/\(\d answers? we filled in to check\)/);
  // The results' strip: the same, as a dotted ring with words for screen readers, and one line for the page.
  await page.evaluate(() => go(4));
  // 9 Dec, Paul's test of 3.8.0 (W48-19): with four tools or fewer each tool is a block of shape, name and word, so the
  // dotted ring's words are on screen, not only in a title and for screen readers.
  const row = page.locator(".tblocks .tblock", { has: page.locator(":scope > :is(h3,h4)", { hasText: /^Microsoft 365$/ }) });
  await expect(row.locator(".chk.unconf").first()).toHaveText("Safe to use: OK (filled in, not confirmed)");
  await expect(row.locator(".chk.unconf .mk5").first()).toHaveAttribute("aria-hidden", "true");
  await expect(page.locator("#uncLine")).toHaveText("A dotted ring: a check depends on answers we filled in. Go to them in step 2");
  await expect(page.locator(".tblocks [data-confirm]")).toHaveCount(0); // 9 Dec, Paul's test of 3.8.0 (W48-19)
  // The line's button opens the tool's page at that answer.
  await page.locator("#uncLine").getByRole("button", { name: "Go to them in step 2" }).click();
  await expect(page.locator("#askH")).toHaveText("Microsoft 365");
  const focused = await page.evaluate(() => document.activeElement.name);
  expect(focused).toBe("signin-" + (await page.evaluate(() => state.tools[0].key)));
  // Choosing the same answer again confirms it: the note goes from Safe to use at once.
  await page.getByRole("group", { name: "Does everyone sign in with a second step, such as a code from their phone?" }).locator("label", { hasText: "Yes, everyone" }).click();
  await expect(safe).toHaveText("Safe to use: OK");
  // Free to leave and Someone in charge still rest on our research (where it is kept, and the export); confirming them
  // in More questions clears those too, by a different answer this time.
  await expect(page.locator("#liveLights .chk.unconf")).not.toHaveCount(0);
  await page.locator("#liveLights [data-confirm]").click();
  expect(await page.evaluate(() => document.activeElement.name)).toMatch(/^where-/);
  await page.evaluate(() => { const t = state.tools[0]; ["where", "based", "exp", "open"].forEach((f) => { if (isPre(t, f)) { const r = document.querySelector(`input[name="${f}-${t.key}"]:checked`); r.click(); } }); });
  await expect(page.locator("#liveLights .chk.unconf")).toHaveCount(0);
  await expect(page.locator("#liveLights [data-confirm]")).toHaveCount(0);
  await expect(page.locator("details.moredetail > summary")).not.toContainText("we filled in to check");
  await page.evaluate(() => go(4));
  await expect(page.locator(".tblocks .tblock", { has: page.locator(":scope > :is(h3,h4)", { hasText: /^Microsoft 365$/ }) }).locator(".chk.unconf")).toHaveCount(0); // 9 Dec, Paul's test of 3.8.0 (W48-19)
  await expect(page.locator("#uncLine")).toHaveCount(0);
  // The lights themselves never changed.
  expect(await page.evaluate(() => state.tools.map((t) => CHECKS.map((c) => checkVal(t, c[0]))))).toEqual(before);
  expect(errors).toEqual([]);
});

test("phase 6 (trust): the example has no unconfirmed answers, so its results are as they were", async ({ page }) => {
  await fresh(page);
  await step(page, 3);
  await expect(page.locator(".mk.unc")).toHaveCount(0);
  await expect(page.locator(".lstrip [data-confirm]")).toHaveCount(0);
  await expect(page.locator("#uncLine")).toHaveCount(0);
});

for (const scheme of ["light", "dark"]) for (const width of [320, 555, 1100]) {
  test(`axe: the unconfirmed marks, ${scheme}, ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ colorScheme: scheme });
    await fresh(page);
    await useTheme(page, scheme); // the page's own switch: the light run is light (fix round, 8 Dec 2026)
    await unconfirmed(page);
    // The second tool's page: the live marks, the two ways to answer for all tools, and the role buttons.
    await page.evaluate(() => { state.tools[0].owner = "Office manager"; });
    await toTool(page, 1);
    await expect(page.locator(".rolechips")).toBeVisible();
    await expect(page.locator("#liveLights")).toBeVisible();
    let r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(summary(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical"))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await toTool(page, 0);
    await expect(page.locator("#liveLights .chk.unconf").first()).toBeVisible();
    r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(summary(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical"))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.evaluate(() => go(4));
    await expect(page.locator(".tblocks .chk.unconf").first()).toBeAttached(); // 9 Dec, Paul's test of 3.8.0 (W48-19): the blocks, not the grid, for 4 tools or fewer
    r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(summary(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical"))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test("phase 6 (question-first): a role typed for one tool is a button for the next once the box is left, by keyboard", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "microsoft-365" }, { lib: "mailchimp" }, { lib: "zoom" }]);
  await page.evaluate(() => { go(3); state.allPage = false; state.qmode = true; state.qf = "owner"; render(); });
  const keys = await page.evaluate(() => state.tools.map((t) => t.key));
  await expect(page.locator(".rolechips")).toHaveCount(0);
  await page.fill("#qfo-" + keys[0], "Treasurer");
  await page.keyboard.press("Tab");
  await expect(page.locator("#qfo-" + keys[1])).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("group", { name: "Already used in your list, for Mailchimp" }).getByRole("button", { name: "Treasurer" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#qfo-" + keys[1])).toHaveValue("Treasurer");
  expect(await page.evaluate(() => state.tools.map((t) => t.owner))).toEqual(["Treasurer", "Treasurer", ""]);
  await expect(page.locator("#qfCount")).toHaveText(/\. This question is answered for 2 of 3 tools\./);
  // 9 Dec design review (W48-19, item 16): the all-tools grid is retired (Paul, 9 Dec 2026); the role buttons follow a box once it is
  // left, here in question-first (replaces the grid's suggestions, like for like).
  await page.fill(`#qfo-${keys[2]}`, "Office manager");
  await page.keyboard.press("Tab");
  await expect(page.locator(`#qfo-${keys[0]}`).locator("xpath=..").locator(".rchip")).toHaveText(["Treasurer", "Office manager"]);
});

test("phase 6 (question-first): the top of the screen says only what is the same for every tool on it", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "win11" }, { lib: "work-phones" }]);
  await page.evaluate(() => { go(3); state.allPage = false; state.qmode = true; state.qf = "upd"; render(); });
  await expect(page.locator(".qf .qfmean")).toHaveCount(0);
  await expect(page.getByRole("group", { name: /^Laptops on Windows 11/ })).toContainText("Windows 10 stopped getting free updates");
  await expect(page.getByRole("group", { name: /^Work phones/ })).not.toContainText("Windows 10");
  await expect(page.getByRole("group", { name: /^Work phones/ })).toContainText("The phone's Settings shows");
  await page.evaluate(() => { state.qf = "enc"; render(); });
  await expect(page.locator("#qfH")).toHaveText("If one is lost or stolen, is the information on it locked?");
  await expect(page.locator(".qf .qfmean")).toHaveCount(0);
  await expect(page.getByRole("group", { name: /^Laptops on Windows 11/ })).toContainText("BitLocker");
  await expect(page.getByRole("group", { name: /^Work phones/ })).not.toContainText("BitLocker");
  // The reason shared by both is said once, at the top.
  await expect(page.locator(".qf > p.muted").filter({ hasText: "A locked (encrypted) laptop" })).toHaveCount(1);
});
