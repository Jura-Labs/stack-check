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
