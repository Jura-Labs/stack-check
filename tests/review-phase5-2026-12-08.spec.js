// Technology Check review of 8 December 2026 (W48-19), phase 5: the end of step 1 (the list by job, and up to five key
// tools), the quick check after them, the time said for the key tools only (Paul's 8 Dec amendment of 1 Nov decision 11a,
// decisions/2026-12-08-technology-check-review-amendments.md), and all jobs on one page.
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { watchErrors, fresh, useTheme } = require("./helpers");

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const summary = (v) => v.map((x) => `${x.impact} ${x.id}: ${x.help} (${x.nodes.length}) e.g. ${x.nodes[0].target.join(" ")}`);
const IDS = ["microsoft-365", "bitwarden", "zoom", "mailchimp", "beacon-crm", "xero", "canva", "chatgpt", "trello", "win11"];
const ANS = { owner: "Office manager", data: "Personal", copy: "Yes", value: "Green" };

async function listOf(page, ids, org = "nonprofit") {
  await page.evaluate(({ ids, org }) => {
    state = blank(); state.mode = "own"; state.org = org; state.loc = "UK"; state.home = "GB";
    ids.forEach((id) => state.tools.push(fromLib(BYID[id])));
    state.tools.push(fromLib({ name: "Volunteer rota", job: "Shifts" }));
    go(2);
  }, { ids, org });
}

test("phase 5a: the end of step 1 shows the list by job, and up to five key tools are chosen by keyboard", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await listOf(page, IDS);
  await page.click("#toAsk");
  await expect(page.locator("#revH")).toHaveText("Your list: 11 tools");
  await expect(page.locator("#revH")).toBeFocused();
  // The skip link goes to this screen's heading.
  await expect(page.locator("a.skip")).toHaveAttribute("href", "#revH");
  // Grouped by job, in the order of the jobs; a tool typed in comes last.
  const heads = await page.locator(".revjob :is(h3,h4)").allTextContents();
  expect(heads[0]).toBe("Email, files and passwords");
  expect(heads[heads.length - 1]).toBe("Added by you");
  await expect(page.locator(".revjob").first()).toContainText("Microsoft 365");
  await expect(page.locator(".revjob").first()).toContainText("Bitwarden");
  await expect(page.locator("#topQ")).toHaveText("Which could you not work for a week without?");
  // Each group of choices is named by the question and its job.
  await expect(page.getByRole("group", { name: "Which could you not work for a week without? Email, files and passwords" })).toBeVisible();
  // Keyboard only: Tab to a tool, Enter or Space to choose it.
  const chips = page.locator("[data-top]");
  await chips.nth(0).focus();
  await page.keyboard.press("Enter");
  await expect(chips.nth(0)).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#topCount")).toHaveText("Chosen: Microsoft 365. 1 of 5.");
  for (let i = 1; i < 5; i++) { await page.keyboard.press("Tab"); await page.keyboard.press("Space"); }
  await expect(page.locator("[data-top][aria-pressed=true]")).toHaveCount(5);
  await expect(page.locator("#topTime")).toHaveText("Your 5 key tools: about 15 minutes.");
  // A sixth is refused, and the status line says why; the button is not disabled.
  await page.keyboard.press("Tab");
  const sixth = await page.evaluate(() => document.activeElement.textContent);
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-top][aria-pressed=true]")).toHaveCount(5);
  await expect(page.locator("#topCount")).toHaveText(`You have chosen five. Untick one to choose ${sixth}.`);
  expect(await page.evaluate(() => document.activeElement.disabled)).toBe(false);
  // Untick one, and the sixth can be chosen.
  await chips.nth(4).focus(); await page.keyboard.press("Enter");
  await expect(page.locator("#topCount")).toHaveText(/^Not chosen: .+\. 4 of 5\.$/);
  // The key tools' reliance is filled in as "could not work for a week without it", marked; untick takes it off.
  // Paul, 8 Dec 2026 (fix round): a key tool's Critical is the person's own answer, not one we filled in (no mark).
  expect(await page.evaluate(() => state.tools.filter((t) => t.top).map((t) => [t.depend, isPre(t, "depend"), (t.pre || "").includes("depend")]))).toEqual(Array(4).fill(["Critical", false, false]));
  expect(await page.evaluate(() => state.tools.filter((t) => !t.top).every((t) => t.depend === ""))).toBe(true);
  // Back to the list, and on again: the choices stay.
  await page.click("#revBack");
  await expect(page.locator("#pickH")).toBeFocused();
  await page.click("#toAsk");
  await expect(page.locator("[data-top][aria-pressed=true]")).toHaveCount(4);
  expect(errors).toEqual([]);
});

test("phase 5b: step 2 starts with the key tools, after the questions for all tools; the quick check goes to results, with the rest waiting", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await listOf(page, IDS);
  await page.click("#toAsk");
  for (const name of ["Xero", "Mailchimp", "Zoom"]) await page.locator("[data-top]", { hasText: name }).click();
  await page.click("#revNext");
  await expect(page.locator("#allH")).toBeFocused();
  // The key tools come first, in the list's own order; the rest keep theirs.
  expect(await page.evaluate(() => state.tools.map((t) => t.name).slice(0, 4))).toEqual(["Zoom", "Mailchimp", "Xero", "Microsoft 365"]);
  await expect(page.locator("#allNext")).toHaveText("Next: Zoom");
  await page.click("#allNext");
  await expect(page.locator("#askCount")).toHaveText("Tool 1 of 11"); // 9 Dec design review (W48-19, item 8): the card's top says "Tool N of M" only; what is answered shows in the list of tools under the questions and in the step bar. Key tools come first, as before.
  await expect(page.locator(".quick")).toHaveCount(0);
  // At the last key tool, before the key tools are answered, there is no quick check yet.
  await page.evaluate(() => { state.cur = 2; render(); });
  await expect(page.locator(".quick")).toHaveCount(0);
  // Answer the three key tools (depend is answered already, by choosing them).
  for (let i = 0; i < 3; i++) {
    await page.evaluate(({ i, a }) => { Object.assign(state.tools[i], a, { account: "Organisation", admins: "Two or more", signin: "Yes", recovery: "Yes" }); state.cur = i; render(); }, { i, a: ANS });
  }
  await expect(page.locator(".quick")).toContainText("That is your last key tool. You can see your first results now. The other 8 tools will show as waiting for answers until you answer them.");
  await page.click("#quickGo");
  await page.waitForFunction(() => state.step === 4);
  // The results check the three, and say the rest are waiting: nothing implies they are fine.
  await expect(page.locator("#notYet")).toContainText("are still to do."); // 9 Dec fix round (W48-19, walk-through item 9)
  await expect(page.locator("section.todo p.lead")).toHaveText(/^(All 3 tools checked so far are working well\.|All 3 tools checked so far are fine for now\. \d+ checks? (is|are) worth a look|\d of the 3 tools checked so far needs? attention\.)/);
  await expect(page.locator("section.todo")).not.toContainText("of your 11 tools");
  // Nothing on the page says all the tools are fine: "Yes" for the basics is said of the tools checked so far.
  await page.evaluate(() => { document.querySelectorAll("#view details").forEach((d) => { d.open = true; }); });
  const all = await page.locator("#view").innerText();
  expect(all).not.toMatch(/All \d+ of your tools|Both of your tools|of your 11 tools|Yes\. None of the|Your tools? (is|are) working well/);
  await expect(page.locator("#basicsH + p")).toHaveText(/^(So far, yes\. None of the 3 tools checked so far needs action now\. 8 tools are waiting for answers\.|\d of 3 tools needs? something doing\..*)$/);
  expect(await page.evaluate(() => state.tools.filter(scored).length)).toBe(3);
  expect(await page.evaluate(() => board())).toContain("8 tools are not answered yet and not included below.");
  await page.evaluate(() => { const d = document.querySelector("details.detail"); d.open = true; });
  await expect(page.locator("#prioH + p, #prioH ~ p.muted").first()).toContainText("8 tools are waiting for answers, and not checked yet.");
  // The glance names them as waiting (phase 1), with a way to answer them.
  await page.evaluate(() => { const f = document.querySelector('details[data-fold="fits"]'); f.open = true; });
  await expect(page.locator(".waiting").first()).toContainText("waiting for answers");
  expect(errors).toEqual([]);
});

test("phase 5b: from the step bar, step 2 also starts with the key tools, on the tool being looked at", async ({ page }) => {
  await fresh(page);
  await listOf(page, IDS);
  await page.evaluate(() => { state.tools[5].top = true; state.tools[2].top = true; });
  await page.click("#nav2");
  expect(await page.evaluate(() => state.tools.map((t) => t.name).slice(0, 3))).toEqual(["Zoom", "Xero", "Microsoft 365"]);
  // The tool being looked at stays the one looked at; its place in the list has moved.
  await expect(page.locator("#askH")).toHaveText("Microsoft 365");
  await expect(page.locator("#askCount")).toHaveText("Tool 3 of 11"); // 9 Dec design review (W48-19, item 8): the card's top says "Tool N of M" only; what is answered shows in the list of tools under the questions and in the step bar.
});

test("phase 5b: with no key tools the flow is as before, and the example skips the list's review", async ({ page }) => {
  await fresh(page);
  await listOf(page, ["xero", "canva"]);
  await page.click("#toAsk");
  await expect(page.locator("#topTime")).toHaveText("Choose up to five, or go on without: every tool is asked about in turn.");
  await page.click("#revNext");
  expect(await page.evaluate(() => state.tools.map((t) => t.name))).toEqual(["Xero", "Canva", "Volunteer rota"]);
  await page.click("#allNext");
  await expect(page.locator("#askCount")).toHaveText("Tool 1 of 3"); // 9 Dec design review (W48-19, item 8): the card's top says "Tool N of M" only; what is answered shows in the list of tools under the questions and in the step bar.
  await expect(page.locator(".quick")).toHaveCount(0);
  // The example: Next goes straight to the questions, as before.
  await page.evaluate(() => { state = example(); go(2); });
  await page.click("#toAsk");
  await page.waitForFunction(() => state.step === 3);
  await expect(page.locator("#askH")).toBeVisible();
});

test("phase 5c: the start screen says when the first results come, and choosing tools has no running total", async ({ page }) => {
  await fresh(page);
  await expect(page.locator("#view")).toContainText("It helps you see where your data is kept, what suppliers say about AI and how hard it would be to leave. First results take about 20 minutes: list your tools, then answer for the five you rely on most. Add the rest when you can."); // 9 Dec brand round (W48-19): the benefit first (claims row 93), then the time
  expect(await page.evaluate(() => timeFor(TOP_MAX))).toBe("about 15 minutes");
});

test("phase 5d: all jobs can be shown on one page, and back to one job at a time", async ({ page }) => {
  await fresh(page);
  await page.click("#startNew");
  await page.waitForFunction(() => state.step === 2);
  await expect(page.locator(".job:not([hidden])")).toHaveCount(1);
  const b = page.locator("#allJobs");
  await expect(b).toHaveText("Show all jobs on one page");
  await expect(b).toHaveAttribute("aria-pressed", "false");
  await b.click();
  await expect(page.locator("#allJobs")).toBeFocused();
  await expect(page.locator("#allJobs")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".job:not([hidden])")).toHaveCount(10);
  await expect(page.locator("#jobProgress")).toHaveText("All 10 jobs, on one page.");
  await expect(page.locator(".jobnav")).toBeHidden();
  // A tick keeps every job shown; a search still narrows, and clearing it shows them all again.
  await page.click('button.chip[data-lib="xero"]');
  await expect(page.locator(".job:not([hidden])")).toHaveCount(10);
  await page.fill("#findTool", "xero");
  await expect(page.locator(".job:not([hidden])")).toHaveCount(1);
  await page.fill("#findTool", "");
  await expect(page.locator(".job:not([hidden])")).toHaveCount(10);
  await page.click("#allJobs");
  await expect(page.locator(".job:not([hidden])")).toHaveCount(1);
  await expect(page.locator(".jobnav")).toBeVisible();
});

test("phase 5: a sole trader's and a cultural organisation's review use their own words", async ({ page }) => {
  await fresh(page);
  await listOf(page, ["xero", "mailchimp"], "sole");
  await page.click("#toAsk");
  await expect(page.locator(".revjob :is(h3,h4)").first()).toHaveText("Keeping in touch and newsletters");
  await expect(page.locator("#view")).toContainText("Accounts and invoices");
  await expect(page.locator("#view")).not.toContainText(/trustee|supporter|charity|staff/i);
  await listOf(page, ["xero"], "cci");
  await page.click("#toAsk");
  await expect(page.locator("#view")).not.toContainText(/trustee|supporter/i);
});

for (const width of [320, 555, 1100]) {
  test(`axe: the list's review, all jobs on one page and the quick check at ${width}px, light and dark`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await fresh(page);
    await listOf(page, IDS);
    const screens = {
      review: async () => { await page.click("#toAsk"); await page.locator("[data-top]").first().click(); },
      alljobs: async () => { await page.evaluate(() => { go(2); state.allJobs = true; render(); }); },
      quick: async () => { await page.evaluate(() => { go(2); state.allJobs = false; }); await page.click("#toAsk"); await page.click("#revNext"); await page.click("#allNext");
        await page.evaluate((a) => { Object.assign(state.tools[0], a, { account: "Organisation", admins: "Two or more", signin: "Yes" }); render(); }, ANS); },
    };
    for (const [name, open] of Object.entries(screens)) {
      await open();
      if (name === "quick") await expect(page.locator(".quick")).toBeVisible();
      for (const scheme of ["light", "dark"]) {
        await page.emulateMedia({ colorScheme: scheme });
        await useTheme(page, scheme); // the page's own switch: the light run is light (fix round, 8 Dec 2026)
        const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        expect(summary(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical")), `${name} ${scheme}`).toEqual([]);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), name).toBe(true);
    }
  });
}
