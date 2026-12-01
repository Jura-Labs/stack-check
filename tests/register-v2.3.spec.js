// Register v2.3 (Paul, 30 Nov 2026; brain products/stack-check-register-v2.3-plan.md): the account-recovery question,
// "not offered" two-step sign-in with personal data, the three kinds of action, and the register export.
const { test, expect } = require("@playwright/test");
const { fresh, step } = require("./helpers");

async function own(page, org, tools) {
  await fresh(page);
  await page.evaluate(([org, tools]) => {
    state = blank(); state.mode = "own"; state.org = org; state.loc = "UK"; state.home = "GB"; state.ccy = "GBP";
    state.tools = tools.map((x) => Object.assign(x.lib ? fromLib(BYID[x.lib]) : fromLib(x.custom), x.a || {}));
    state.cur = 0; render();
  }, [org, tools]);
}
const OK = { owner: "Office manager", account: "Organisation", admins: "Two or more", data: "Personal", signin: "Yes", depend: "Important", terms: "Yes", where: "UK, EU or EEA" };

test("the recovery question is asked only when two-step sign-in is on (Paul, 30 Nov 2026)", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "mailchimp", a: Object.assign({}, OK, { signin: "No", recovery: "No" }) }]);
  await step(page, 2);
  // 3.2: the plain question (a big-answer fieldset).
  await expect(page.getByRole("group", { name: "If that person left or lost their phone, could someone else still get in?" })).toHaveCount(0);
  expect(await page.evaluate(() => control(state.tools[0]))).toBe("Green");
});

test("a sole trader reads Fix now, and Your decision appears only as the column", async ({ page }) => {
  await own(page, "sole", [{ lib: "mailchimp", a: Object.assign({}, OK, { owner: "Me", admins: "Only me", signin: "No" }) }]);
  expect(await page.evaluate(() => ACT(action(state.tools[0])))).toBe("Fix now");
});

test("the recovery question is asked for software, not for devices or apps on our computers", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "mailchimp", a: OK }, { lib: "win11", a: OK }, { lib: "keepassxc", a: OK }]);
  await step(page, 2);
  // 3.2: the plain question.
  const q = "If that person left or lost their phone, could someone else still get in?";
  await expect(page.getByRole("group", { name: q })).toBeVisible();
  for (const i of [1, 2]) {
    await page.evaluate((i) => { state.cur = i; render(); }, i);
    await expect(page.getByRole("group", { name: q })).toHaveCount(0);
  }
});

test("a sole trader is asked about their own phone and code", async ({ page }) => {
  await own(page, "sole", [{ lib: "mailchimp", a: Object.assign({}, OK, { owner: "Me", admins: "Only me" }) }]);
  await step(page, 2);
  await expect(page.getByRole("group", { name: "If you lost your phone, could you or someone you trust still get in?" /* 3.2 */ })).toBeVisible();
});

test("No or Not sure on recovery makes Control amber with a reason; the action is unchanged", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "mailchimp", a: Object.assign({}, OK, { recovery: "No" }) }, { lib: "zoom", a: Object.assign({}, OK, { recovery: "Don't know" }) }, { lib: "canva", a: OK }]);
  const r = await page.evaluate(() => state.tools.map((t) => [control(t), action(t), why(t).control.join(" ")]));
  expect(r[0][0]).toBe("Amber");
  expect(r[0][1]).toBe("Keep");
  expect(r[0][2]).toContain("nobody else could get in");
  expect(r[1][0]).toBe("Amber");
  expect(r[1][2]).toContain("You are not sure whether someone else could get in");
  expect(r[2][0]).toBe("Green");
});

test("'Not offered' with personal data is amber with a reason, and is not a fix", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "mailchimp", a: Object.assign({}, OK, { signin: "Not offered" }) }]);
  const r = await page.evaluate(() => { const t = state.tools[0]; return [safety(t), action(t), why(t).safety.join(" ")]; });
  expect(r).toEqual(["Amber", "Keep", /* 3.2 */ "It holds people's details, and it has no two-step sign-in. Use a password you use nowhere else, keep less about people in it, and ask the supplier whether two-step sign-in is coming."]);
});

test("recovery is saved and opened, and an older file without it keeps its light", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "mailchimp", a: Object.assign({}, OK, { recovery: "No" }) }]);
  const r = await page.evaluate(() => {
    const saved = JSON.stringify({ app: FILE_APP, saved: new Date().toISOString(), state: state });
    const back = stateFromFile(saved).tools[0];
    const old = JSON.parse(saved); delete old.state.tools[0].recovery;
    const o = stateFromFile(JSON.stringify(old)).tools[0];
    return [back.recovery, control(o)];
  });
  expect(r).toEqual(["No", "Green"]);
});

test("the register export has the recovery column after Admins and the AI columns at the end", async ({ page }) => {
  await own(page, "nonprofit", [
    { lib: "chatgpt", a: Object.assign({}, OK, { recovery: "Yes", reads: "Yes", act: "No", keep: "Kept" }) },
    { lib: "win11", a: Object.assign({}, OK, { recovery: "No" }) },
  ]);
  const rows = await page.evaluate(() => registerRows());
  expect(rows[0].length).toBe(43); // 3.0: register v2.4 adds five columns after the AI ones (AM to AQ)
  expect(rows[0][12]).toBe("Someone else can get in if the code is lost");
  expect(rows[1][12]).toBe("Yes");
  expect(rows[2][12]).toBe(""); // devices are not asked
  expect(rows[1].slice(35, 38)).toEqual(["Yes", "No", "Copy kept"]);
  expect(rows[2].slice(35, 38)).toEqual(["", "", ""]);
  expect(rows[0].slice(35, 38)).toEqual(["Reads content from outside", "Acts without a person approving", "Own copy of what we put in"]);
});

test("the three kinds of action read in the organisation's words", async ({ page }) => {
  const words = {};
  for (const [org, loc] of [["nonprofit", "UK"], ["nonprofit", "EU"], ["sole", "UK"]]) {
    await own(page, org, [{ lib: "mailchimp", a: Object.assign({}, OK, { fits: "No", owner: org === "sole" ? "Me" : "Office manager" }) }]);
    words[org + loc] = await page.evaluate((loc) => { state.loc = loc; return ACT(action(state.tools[0])); }, loc);
  }
  expect(words).toEqual({ nonprofitUK: "A decision for the trustees", nonprofitEU: "A decision for the board", soleUK: "A decision for you" });
});
