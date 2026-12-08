// Technology Check review of 8 December 2026 (W48-19), phases 2 and 3: the results (step 3) and the questions (step 2),
// and two leftovers from phase 1. One test or more per item, named by its number in the review.
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { watchErrors, fresh } = require("./helpers");

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const summary = (v) => v.map((x) => `${x.impact} ${x.id}: ${x.help} (${x.nodes.length}) e.g. ${x.nodes[0].target.join(" ")}`);

// A new list of the person's own, with the given tools from the library and their answers.
async function ownList(page, tools, org = "nonprofit", loc = "UK") {
  await page.evaluate(({ tools, org, loc }) => {
    state = blank(); state.mode = "own"; state.org = org; state.loc = loc; state.howSeen = true;
    tools.forEach((x) => state.tools.push(Object.assign(fromLib(x.lib ? BYID[x.lib] : { name: x.name, job: "", k: x.k || "Software" }), x.a)));
    render();
  }, { tools, org, loc });
}
const DEVICE = { owner: "Office manager", account: "Organisation", admins: "Two or more", depend: "Important", data: "Personal", upd: "Yes", copy: "Yes", value: "Green", fits: "Yes" };

// ---------- Leftovers from phase 1 ----------
test("leftover: each new device entry has its own hint and step for locking a lost one", async ({ page }) => {
  await fresh(page);
  const cases = [
    ["work-phones", "A passcode or PIN on an iPhone or Android phone turns this on.", "Set a passcode or PIN on every phone, so a lost one cannot be read.", "(a passcode or PIN)"],
    ["chromebooks", "Chromebooks do this on their own once each person signs in with a password.", "Make sure every Chromebook needs a password to sign in.", "(a password to sign in)"],
    ["linux-laptops", "disk encryption (often called LUKS)", "Turn on disk encryption (often called LUKS) on every laptop", "(disk encryption, often called LUKS)"],
  ];
  for (const [lib, hint, stepText, how] of cases) {
    await ownList(page, [{ lib, a: { ...DEVICE, enc: "No" } }]);
    await page.evaluate(() => { state.tools[0].signin = deviceSignin(state.tools[0]); go(3); });
    const q = page.getByRole("group", { name: "If one is lost or stolen, is the information on it locked?" });
    await expect(q).toContainText(hint);
    await expect(q).not.toContainText("BitLocker");
    expect(await page.evaluate(() => nextStep(state.tools[0]))).toContain(stepText);
    expect(await page.evaluate(() => nextStep(state.tools[0]))).not.toContain("BitLocker");
    await page.evaluate(() => { state.tools[0].enc = "Don't know"; state.tools[0].signin = deviceSignin(state.tools[0]); });
    expect(await page.evaluate(() => nextStep(state.tools[0]))).toBe(`Check each device is locked if lost ${how} and still gets updates.`);
  }
  // Windows and Mac keep the words they had.
  await ownList(page, [{ lib: "win11", a: { ...DEVICE, enc: "No" } }]);
  await page.evaluate(() => { state.tools[0].signin = deviceSignin(state.tools[0]); go(3); });
  await expect(page.getByRole("group", { name: "If one is lost or stolen, is the information on it locked?" })).toContainText("Look for BitLocker (Windows) or FileVault (Mac) in Settings");
});

test("leftover: a sole trader's devices are Work devices, not Staff devices; a charity keeps Staff devices", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "mac" }, { lib: "work-phones" }], "sole");
  expect(await page.evaluate(() => state.tools.map((t) => t.job))).toEqual(["Work devices", "Work devices"]);
  await ownList(page, [{ lib: "mac" }], "nonprofit");
  expect(await page.evaluate(() => state.tools[0].job)).toBe("Staff devices");
});

// ---------- Items 4 and 5: all three kinds always shown; what a tick does ----------
test("4 and 5: the three kinds of action are always shown, None yet where empty; the tick note says what a tick does", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "microsoft-365", a: M365_FIX }]);
  await page.evaluate(() => go(4));
  const heads = await page.$$eval("section.todo .plan > .todogroup h3", (hs) => hs.map((h) => h.textContent));
  expect(heads).toEqual(["Fix it ourselves, now (3)", "A decision for the trustees (0)", "This year (0)"]);
  await expect(page.locator("section.todo .todogroup.empty p.nonyet")).toHaveText(["None yet", "None yet"]);
  await expect(page.locator("section.todo p.small").filter({ hasText: /^3 actions\./ })).toHaveText("3 actions. Ticking marks the job as done. To update the lights, change your answer in step 2.");
  // A sole trader's own words for the decision kind.
  await ownList(page, [{ lib: "microsoft-365", a: M365_FIX }], "sole");
  await page.evaluate(() => go(4));
  expect(await page.$$eval("section.todo .plan > .todogroup h3 .when", (hs) => hs.map((h) => h.textContent))).toEqual(["Fix now", "A decision for you", "This year"]);
});

// ---------- Item 3: one action per tick box ----------
const M365_FIX = { owner: "", account: "Organisation", admins: "One person", depend: "Critical", data: "Personal", signin: "No", copy: "Yes", value: "Green", fits: "Yes" };
const planText = (page) => page.$$eval("section.todo li.pcard label > span", (ss) => ss.map((s) => s.childNodes[0].textContent.trim()));

test("3: Microsoft 365's fix is three tick boxes (sign-in, someone responsible, a second admin); the rule is unchanged", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "microsoft-365", a: M365_FIX }]);
  await page.evaluate(() => go(4));
  expect(await page.evaluate(() => [action(state.tools[0]), fixCode(state.tools[0])])).toEqual(["Fix it ourselves, now", "soa"]);
  expect(await planText(page)).toEqual([
    "Microsoft 365: Turn on two-step sign-in (MFA) for everyone, so a password alone is not enough.",
    "Microsoft 365: Name someone responsible.",
    "Microsoft 365: Give a second person full access.",
  ]);
  await expect(page.locator("section.todo li.pcard input[data-done]")).toHaveCount(3);
  // The detail's card keeps the whole step in one place.
  expect(await page.evaluate(() => nextStep(state.tools[0]))).toBe("Turn on two-step sign-in (MFA) for everyone, so a password alone is not enough. Name someone responsible. Give a second person full access.");
  await page.locator("section.todo li.pcard input[data-done]").nth(1).check();
  await expect(page.locator("#planProgress")).toHaveText("1 of 3 actions done.");
  const b = await page.evaluate(() => board());
  expect(b).toContain("- Microsoft 365: Name someone responsible. Done.");
  expect(b).toContain("- Microsoft 365: Give a second person full access.\n");
});

test("3: a tick saved on the whole step before the split ticks every part, once", async ({ page }) => {
  await fresh(page);
  await page.evaluate((a) => {
    const s = blank(); s.mode = "own"; s.step = 4; s.howSeen = true;
    const t = Object.assign(fromLib(BYID["microsoft-365"]), a); s.tools.push(t);
    s.done = { [djb("t0|" + t.key + "|soa")]: true };
    localStorage.setItem(KEY, JSON.stringify(s));
  }, M365_FIX);
  await page.reload();
  await page.click("#carryOn");
  await page.waitForFunction(() => state.step === 4);
  await expect(page.locator("section.todo li.pcard input[data-done]:checked")).toHaveCount(3);
  await expect(page.locator("#planProgress")).toHaveText("3 of 3 actions done. Everything on the plan is done.");
  const saved = JSON.parse(await page.evaluate(() => localStorage.getItem(KEY)));
  expect(Object.keys(saved.done)).toHaveLength(3);
  expect(await page.evaluate(() => state.done[djb("t0|" + state.tools[0].key + "|soa")])).toBeUndefined();
});
