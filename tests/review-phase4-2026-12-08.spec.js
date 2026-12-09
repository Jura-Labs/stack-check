// Technology Check review of 8 December 2026 (W48-19), phase 4: questions for all tools, asked once, and answers filled
// in from them and from our research on the supplier, each marked "We filled this in, check it" until the person answers.
// The answers filled in are the same stored values the person would give, so scoring.js is unchanged.
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { watchErrors, fresh, useTheme } = require("./helpers");

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const summary = (v) => v.map((x) => `${x.impact} ${x.id}: ${x.help} (${x.nodes.length}) e.g. ${x.nodes[0].target.join(" ")}`);

async function ownList(page, tools, org = "nonprofit") {
  await page.evaluate(({ tools, org }) => {
    state = blank(); state.mode = "own"; state.org = org; state.loc = "UK"; state.home = "GB";
    tools.forEach((x) => { const t = Object.assign(fromLib(x.lib ? BYID[x.lib] : { name: x.name, job: "" }), x.a || {}); state.tools.push(t); });
    render();
  }, { tools, org });
}
const toAll = (page) => page.evaluate(() => { go(3); state.allPage = true; render(); });
const vals = (page, f) => page.evaluate((f) => state.tools.map((t) => t[f]), f);
const LIST = [{ lib: "microsoft-365" }, { lib: "mailchimp" }, { lib: "zoom" }, { lib: "facebook-page" }, { lib: "win11" }, { lib: "gimp" }];

test("phase 4a: questions for all tools fill in each tool's answers, marked, and never make a tool checked", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await ownList(page, LIST);
  await toAll(page);
  await expect(page.locator("#allH")).toHaveText("Questions for all your tools");
  // The two-step question follows the sign-in one (Microsoft 365 is on the list, so it is there from the start).
  await page.getByRole("group", { name: "Do people sign in to other tools with their Microsoft or Google account?" }).getByLabel("Yes, for most tools").check();
  await page.getByRole("group", { name: /Is two-step sign-in \(MFA\) on for everyone/ }).getByLabel("Yes, for everyone").check();
  await page.getByRole("group", { name: "Are your tools’ accounts usually in the organisation’s name?" }).getByLabel("Yes, usually").check();
  await page.getByRole("group", { name: "Do two or more people have full access to most of your tools?" }).getByLabel("No, usually only one").check();
  await expect(page.locator("#allStatus")).toHaveText("Filled in on 4 tools. Each is marked: check it on the tool’s page.");
  // Sign-in for the Microsoft account and the tools signed in to with it; not a platform page, laptops or a program.
  expect(await vals(page, "signin")).toEqual(["Yes", "Yes", "Yes", "", "", "Not offered"]);
  expect(await vals(page, "account")).toEqual(["Organisation", "Organisation", "Organisation", "Organisation", "", ""]);
  expect(await vals(page, "admins")).toEqual(["One person", "One person", "One person", "One person", "", ""]);
  // What people keep in a tool is never filled in, so nothing is checked on these answers alone.
  expect(await page.evaluate(() => state.tools.filter(scored).length)).toBe(0);
  expect(await page.evaluate(() => state.tools.map((t) => action(t)))).toEqual(["", "", "", "", "", ""]);

  // On Mailchimp's page each filled-in answer is marked, and tied to its question.
  await page.click("#allNext");
  await page.evaluate(() => { state.cur = 1; render(); });
  const signin = page.getByRole("group", { name: "Does everyone sign in with a second step, such as a code from their phone?" });
  await expect(signin.locator(".prefill")).toHaveText("We filled this in, check it (from your answers for all tools)");
  expect(await signin.getAttribute("aria-describedby")).toContain("pre-signin-");
  await expect(page.locator("#view .bigqs .prefill")).toHaveCount(3);
  // An answer of the person's own replaces it, and is theirs from then on.
  await signin.getByLabel("No, just a password").check();
  await expect(page.getByRole("group", { name: "Does everyone sign in with a second step, such as a code from their phone?" }).locator(".prefill")).toHaveCount(0);
  // Choosing the filled-in answer again makes it the person's own too.
  const admins = page.getByRole("group", { name: "How many people can change its settings and add or remove people?" });
  await admins.getByLabel("Only one").click();
  await expect(admins.locator(".prefill")).toHaveCount(0);
  expect(await page.evaluate(() => [state.tools[1].signin, isPre(state.tools[1], "signin"), isPre(state.tools[1], "admins"), isPre(state.tools[1], "account")])).toEqual(["No", false, false, true]);

  // A changed answer for all tools changes only the answers still marked.
  await toAll(page);
  await page.getByRole("group", { name: "Do two or more people have full access to most of your tools?" }).getByLabel("Yes, two or more").check();
  await page.getByRole("group", { name: /Is two-step sign-in \(MFA\) on for everyone/ }).getByLabel("Not sure").check();
  expect(await vals(page, "admins")).toEqual(["Two or more", "One person", "Two or more", "Two or more", "", ""]);
  expect(await vals(page, "signin")).toEqual(["Don't know", "No", "Don't know", "", "", "Not offered"]);
  // "It varies" fills in nothing, and takes off what it had filled in.
  await page.getByRole("group", { name: "Are your tools’ accounts usually in the organisation’s name?" }).getByLabel("It varies, or not sure").check();
  await expect(page.locator("#allStatus")).toHaveText("Nothing filled in from this answer.");
  expect(await vals(page, "account")).toEqual(["", "", "", "", "", ""]);
  // A tool added later gets the answers too.
  await page.evaluate(() => { go(2); });
  await page.evaluate(() => { state.job = 2; render(); });
  await page.click('button.chip[data-lib="beacon-crm"]');
  expect(await page.evaluate(() => { const t = state.tools[state.tools.length - 1]; return [t.admins, isPre(t, "admins"), t.signin, t.account]; })).toEqual(["Two or more", true, "Don't know", ""]);
  expect(errors).toEqual([]);
});

test("phase 4a: a sole trader is asked in their own words, and a tool typed in that is a device loses the filled-in answers", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "xero" }, { name: "Old laptop" }], "sole");
  await toAll(page);
  await expect(page.getByRole("group", { name: "Do you sign in to other tools with your Microsoft or Google account?" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Are your tools’ accounts usually work accounts, in your own trading name?" })).toBeVisible();
  await page.getByRole("group", { name: "If you were ill for a month, could someone you trust get into most of your tools?" }).getByLabel("No, only me").check();
  await expect(page.locator("#view")).not.toContainText(/trustee|supporter|charity/i);
  expect(await vals(page, "admins")).toEqual(["One person", "One person"]);
  await page.evaluate(() => { state.allPage = false; state.cur = 1; render(); });
  await page.getByRole("group", { name: "What kind of tool is it?" }).getByLabel("Laptops or phones").check();
  expect(await page.evaluate(() => [state.tools[1].admins, state.tools[1].pre])).toEqual(["", ""]);
  // A program typed in: a sign-in answer filled in from the questions for all tools goes too (it was never our research).
  await page.evaluate(() => { state.tools[1].kind = ""; state.all = { mfa: "Yes", sso: "Most" }; applyDefaults(state.tools[1]); render(); });
  expect(await page.evaluate(() => [state.tools[1].signin, preFrom(state.tools[1], "signin")])).toEqual(["Yes", "all"]);
  await page.getByRole("group", { name: "What kind of tool is it?" }).getByLabel("A program on my computers").check();
  expect(await page.evaluate(() => [state.tools[1].signin, isPre(state.tools[1], "signin")])).toEqual(["", false]);
});

test("phase 4b: answers from our research are marked one by one, and the sign-in answers follow what we found", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await ownList(page, [{ lib: "mailchimp" }, { lib: "surveymonkey" }, { lib: "gimp" }, { lib: "win10" }]);
  await page.evaluate(() => go(3));
  // Mailchimp has two-step sign-in on every plan: "This tool does not have it" is not offered, and the question says why.
  const signin = page.getByRole("group", { name: "Does everyone sign in with a second step, such as a code from their phone?" });
  await expect(signin.getByLabel("This tool does not have it")).toHaveCount(0);
  await expect(signin).toContainText("We found that every plan of Mailchimp has it.");
  // In More questions, the answers from the supplier's pages are each marked.
  await page.locator("details.moredetail > summary").click();
  const where = page.getByRole("group", { name: "Where is the information kept?" });
  await expect(where.locator(".prefill")).toHaveText("We filled this in, check it (from the supplier's pages)");
  await expect(page.locator('label[for^="hq-"] + .prefill')).toHaveCount(1);
  const marked = await page.locator("details.moredetail .prefill").count();
  expect(marked).toBeGreaterThanOrEqual(3);
  // Choosing the same answer again is checking it: the mark goes, the answer stays.
  const before = await page.evaluate(() => state.tools[0].where);
  await where.locator("input:checked").click();
  await expect(where.locator(".prefill")).toHaveCount(0);
  expect(await page.evaluate(() => [state.tools[0].where, isPre(state.tools[0], "where")])).toEqual([before, false]);
  // SurveyMonkey has it on some plans only: the answer is still there, and the question says so.
  await page.evaluate(() => { state.cur = 1; render(); });
  const s2 = page.getByRole("group", { name: "Does everyone sign in with a second step, such as a code from their phone?" });
  await expect(s2.getByLabel("This tool does not have it")).toHaveCount(1);
  await expect(s2).toContainText("We found that only some plans of SurveyMonkey have it.");
  // GIMP has no account and no two-step sign-in: filled in, and marked.
  await page.evaluate(() => { state.cur = 2; render(); });
  const s3 = page.getByRole("group", { name: "Does everyone sign in with a second step, such as a code from their phone?" });
  await expect(s3.locator("input:checked")).toHaveValue("Not offered");
  await expect(s3.locator(".prefill")).toHaveText("We filled this in, check it (from the supplier's pages)");
  // Windows 10 no longer gets free security updates: filled in, and marked.
  await page.evaluate(() => { state.cur = 3; render(); });
  const upd = page.getByRole("group", { name: "Do they still get security updates?" });
  await expect(upd.locator("input:checked")).toHaveValue("No");
  await expect(upd.locator(".prefill")).toHaveCount(1);
  // Nothing filled in from our research makes a tool checked, or changes a light.
  expect(await page.evaluate(() => state.tools.filter(scored).length)).toBe(0);
  // A saved answer of "This tool does not have it" is still shown for a tool where every plan has it.
  await page.evaluate(() => { state.tools[0].signin = "Not offered"; state.cur = 0; render(); });
  await expect(page.getByRole("group", { name: "Does everyone sign in with a second step, such as a code from their phone?" }).getByLabel("This tool does not have it")).toBeChecked();
  expect(errors).toEqual([]);
});

// 9 Dec design review (W48-19, item 16): the all-tools grid is retired (Paul, 9 Dec 2026); the same check is made on
// question-first, the other screen with every tool's answer to one question.
test("phase 4: question-first marks filled-in answers, and an answer there makes it the person's own", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "mailchimp" }, { lib: "zoom" }]);
  await page.evaluate(() => { state.all = { sso: "Most", mfa: "Yes", admins: "Two or more" }; applyAllDefaults(); go(3); state.qmode = true; state.qf = "signin"; render(); });
  await expect(page.locator(".qftools .prefill")).toHaveCount(2);
  await page.locator('#view .qftools input[name="signin-' + (await page.evaluate(() => state.tools[0].key)) + '"][value="No"]').evaluate((e) => e.click());
  await page.evaluate(() => render());
  await expect(page.locator(".qftools .prefill")).toHaveCount(1);
  expect(await page.evaluate(() => [state.tools[0].signin, isPre(state.tools[0], "signin"), isPre(state.tools[1], "signin")])).toEqual(["No", false, true]);
});

test("phase 4 and 5: a saved file keeps the new answers and marks, and drops anything it does not know", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "mailchimp" }, { lib: "zoom" }]);
  const out = await page.evaluate(() => {
    state.all = { sso: "Most", mfa: "Yes", account: "Organisation", admins: "Two or more" }; applyAllDefaults();
    keyTick(state.tools[0], true); // fix round: the key tool's Critical is the person's own answer
    const data = JSON.parse(JSON.stringify({ app: FILE_APP, saved: "x", state: state }));
    data.state.all.extra = "<b>"; data.state.all.sso = "Always";
    data.state.tools[1].pre = "signin <script> where"; data.state.tools[1].top = "yes";
    const s = stateFromFile(JSON.stringify(data));
    return { all: s.all, pre: s.tools.map((t) => t.pre), top: s.tools.map((t) => t.top), signin: s.tools.map((t) => t.signin), depend: s.tools.map((t) => t.depend) };
  });
  expect(out.all).toEqual({ mfa: "Yes", account: "Organisation", admins: "Two or more" });
  expect(out.pre[0].split(" ")).toEqual(expect.arrayContaining(["signin", "account", "admins"]));
  expect(out.pre[0].split(" ")).not.toContain("depend");
  expect(out.pre[1]).toBe("signin where");
  expect(out.top).toEqual([true, undefined]);
  expect(out.signin).toEqual(["Yes", "Yes"]);
  expect(out.depend).toEqual(["Critical", ""]);
  // The same through this browser's own copy.
  const back = await page.evaluate(() => { save(); const s = load(); return { all: s.all, top: s.tools[0].top, pre: isPre(s.tools[0], "signin") }; });
  expect(back).toEqual({ all: { sso: "Most", mfa: "Yes", account: "Organisation", admins: "Two or more" }, top: true, pre: true });
});

test("phase 4 and 5: a file saved before the review still opens, with our research's answers marked as before", async ({ page }) => {
  await fresh(page);
  const r = await page.evaluate(() => {
    // A 3.6.0 file: no t.pre, t.top or state.all.
    const t = fromLib(BYID["mailchimp"]); delete t.pre;
    Object.assign(t, { owner: "Comms", account: "Organisation", admins: "Two or more", depend: "Important", data: "Personal", signin: "Yes", copy: "Yes" });
    const s = stateFromFile(JSON.stringify({ app: FILE_APP, saved: "2026-12-01T00:00:00Z", state: { v: 7, org: "nonprofit", loc: "UK", tools: [t], journeys: [] } }));
    state = s; render();
    return { all: s.all, pre: s.tools[0].pre, top: s.tools[0].top, where: isPre(s.tools[0], "where"), signin: isPre(s.tools[0], "signin"), action: action(s.tools[0]) };
  });
  expect(r).toEqual({ all: {}, pre: undefined, top: undefined, where: true, signin: false, action: "Keep" });
  await page.evaluate(() => go(3));
  await page.locator("details.moredetail > summary").click();
  await expect(page.getByRole("group", { name: "Where is the information kept?" }).locator(".prefill")).toHaveCount(1);
  // Answering one field keeps the others' marks (they were worked out from our research).
  await page.getByRole("group", { name: "Can you download all your information?" }).getByLabel("No", { exact: true }).check();
  expect(await page.evaluate(() => [isPre(state.tools[0], "where"), isPre(state.tools[0], "exp")])).toEqual([true, false]);
});

for (const width of [320, 555, 1100]) {
  test(`axe: questions for all tools, and a tool's page with filled-in answers, at ${width}px, light and dark`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await fresh(page);
    await ownList(page, LIST);
    await toAll(page);
    await page.getByRole("group", { name: "Do people sign in to other tools with their Microsoft or Google account?" }).getByLabel("Yes, for most tools").check();
    await page.getByRole("group", { name: /Is two-step sign-in \(MFA\) on for everyone/ }).getByLabel("Yes, for everyone").check();
    for (const where of ["all", "tool"]) {
      if (where === "tool") { await page.evaluate(() => { state.allPage = false; state.cur = 1; render(); }); await page.locator("details.moredetail > summary").click(); }
      for (const scheme of ["light", "dark"]) {
        await page.emulateMedia({ colorScheme: scheme });
        await useTheme(page, scheme); // the page's own switch: the light run is light (fix round, 8 Dec 2026)
        const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        expect(summary(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical")), `${where} ${scheme}`).toEqual([]);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), where).toBe(true);
    }
  });
}
