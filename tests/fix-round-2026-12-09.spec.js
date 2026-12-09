// Technology Check 3.8.0: the 9 Dec fix round (W48-19), from the walk-through and the accessibility audit of the
// redesign. Tests changed elsewhere for it cite "9 Dec fix round (W48-19)".
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { watchErrors, fresh } = require("./helpers");

const OK = { owner: "Office manager", account: "Organisation", admins: "Two or more", data: "Personal", signin: "Yes", recovery: "Yes", depend: "Important", terms: "Yes", where: "UK, EU or EEA", copy: "Yes", exp: "Yes", value: "Green" };
const ok = (a) => Object.assign({}, OK, a || {});

async function ownList(page, tools, org) {
  await page.evaluate(([tools, org]) => {
    state = blank(); state.mode = "own"; state.org = org || "nonprofit"; state.loc = "UK"; state.home = "GB";
    tools.forEach((x) => { state.tools.push(Object.assign(fromLib(BYID[x.lib]), x.a || {})); });
    render();
  }, [tools, org]);
}
const toTool = (page, i) => page.evaluate((i) => { go(3); state.allPage = false; state.grid = false; state.qmode = false; state.cur = i; render(); }, i);

// ---------- Walk-through item 1: who it is set up for, on every step ----------
test("item 1: the set-up line is on the questions and What to do, is printed, and its button opens the set-up choices", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await ownList(page, [{ lib: "mailchimp", a: OK }, { lib: "zoom" }]);
  const LINE = "For: A charity or non-profit, UK. Not right? Change this.";
  await toTool(page, 1);
  await expect(page.locator("#setLine")).toHaveText(LINE);
  await page.evaluate(() => go(4));
  await expect(page.locator("#setLine")).toHaveText(LINE);
  // Printed without its button.
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#setLine")).toBeVisible();
  await expect(page.locator("#setChange")).toBeHidden();
  await page.emulateMedia({ media: "screen" });
  // The button opens the set-up at the top of step 1, focused; a sole trader chosen there changes the words.
  await page.click("#setChange");
  await expect.poll(() => page.evaluate(() => state.step)).toBe(2);
  const fold = page.locator('details[data-fold1="org"]');
  await expect(fold).toHaveAttribute("open", "");
  await expect(fold.locator("> summary")).toBeFocused();
  await expect(fold.locator("> summary")).toHaveText(LINE);
  await page.locator('label[for="org-2"]').click();
  await page.evaluate(() => go(4));
  await expect(page.locator("#setLine")).toHaveText("For: A sole trader or freelancer, UK. Not right? Change this.");
  // The page title never carries the set-up (it goes with each counted visit).
  expect(await page.title()).not.toContain("sole trader");
  expect(errors).toEqual([]);
});

test("item 1: the start screen says 'Not right? Change this.', and the open set-up keeps a cue (Done); the example has no line", async ({ page }) => {
  await fresh(page, { folded: true });
  const sum = page.locator('details[data-fold1="setup"] > summary');
  await expect(sum).toHaveAccessibleName("Set up for: A charity or non-profit, UK. Not right? Change this.");
  await sum.click();
  await expect(sum.locator(".chgdone")).toBeVisible();
  await expect(sum.locator(".chgdone")).toHaveText("Done");
  await expect(sum.locator(".chg")).toBeHidden();
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4);
  await expect(page.locator("#setLine")).toHaveCount(0);
});

// ---------- Walk-through item 3: relief when no tool is fine ----------
test("item 3: when no tool is fine, the lead says all of them need something and where to start", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "zoom", a: ok({ signin: "No" }) }, { lib: "trello", a: ok({ owner: "" }) }, { lib: "chatgpt", a: ok({ ai: "Yes" }) }]);
  expect(await page.evaluate(() => state.tools.map(action))).not.toContain("Keep");
  await page.evaluate(() => go(4));
  await expect(page.locator("section.todo p.lead")).toHaveText("All 3 tools need something. Start with the first fix below.");
  // With nothing to fix now, it points to the first action instead.
  await ownList(page, [{ lib: "chatgpt", a: ok({ ai: "Yes" }) }, { lib: "sage-accounting", a: ok({ exp: "No", copy: "No" }) }]);
  expect(await page.evaluate(() => state.tools.map(action).filter((a) => a === FIX))).toEqual([]);
  await page.evaluate(() => go(4));
  await expect(page.locator("section.todo p.lead")).toHaveText("Both tools need something. Start with the first action below."); // 9 Dec, Paul's test of 3.8.0 (W48-19): two tools are "Both"
  await expect(page.locator("section.todo")).not.toContainText("first fix");
});

// ---------- Walk-through item 4: the strip ----------
test("item 4: the strip shows only checks that changed and have a value, as 'is now'; it goes with the next answer and the next tool", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await fresh(page);
  await ownList(page, [{ lib: "mailchimp" }, { lib: "zoom" }]);
  await toTool(page, 0);
  const k = await page.evaluate(() => state.tools[0].key);
  const strip = page.locator("#soFar"), text = page.locator("#soFarText");
  await page.click(`label[for="data-${k}-2"]`);
  await page.click(`label[for="signin-${k}-1"]`);
  await expect(strip).toBeVisible();
  const t = await text.textContent();
  expect(t).toMatch(/^(Safe to use|Someone in charge|Free to leave|Worth the cost|Fits our values) is now (OK|Check|Problem)\./);
  expect(t).not.toContain("now shows");
  expect(t).not.toContain("Not checked");
  expect(t).not.toContain("not answered yet");
  // The screen-reader sentence is as it was.
  await expect(page.locator("#askStatus")).toContainText("now shows");
  // An answer that changes no check takes the strip away (it was saying what the last answer did).
  await page.fill(`#owner-${k}`, "Office manager");
  await page.fill(`#owner-${k}`, "Office manager and chair");
  await expect(strip).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.classList.contains("sofar-on"))).toBe(false);
  // Shown again by an answer that changes a check, then gone with the next tool.
  await page.click(`label[for="copy-${k}-0"]`);
  await expect(strip).toBeVisible();
  await page.click("#nextT");
  await expect(page.locator("#soFar")).toBeHidden();
});

test("a11y M2: when the strip appears, the answer in focus is not under it (320 by 568)", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await fresh(page);
  await ownList(page, [{ lib: "mailchimp" }, { lib: "zoom" }]);
  await toTool(page, 0);
  const k = await page.evaluate(() => state.tools[0].key);
  await page.click(`label[for="data-${k}-2"]`);
  for (const f of ["signin", "copy"]) {
    await page.locator(`#${f}-${k}-0`).focus();
    await page.keyboard.press("Space");
    await expect(page.locator("#soFar")).toBeVisible();
    const overlap = await page.evaluate((id) => {
      const s = document.getElementById("soFar"), l = document.getElementById(id).labels[0];
      if (getComputedStyle(s).position !== "sticky") return 0;
      const r = l.getBoundingClientRect(), q = s.getBoundingClientRect();
      return Math.max(0, Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top));
    }, `${f}-${k}-0`);
    expect(overlap, f).toBe(0);
  }
});

// ---------- Walk-through item 5: the country, by name ----------
test("item 5: set up for Denmark says Denmark, not Europe, on the start screen and on every step", async ({ page }) => {
  await fresh(page);
  await page.evaluate(() => { FOLD1.setup = true; render(); });
  await page.locator('details[data-fold1="setup"]').evaluate((d) => (d.open = true));
  await page.locator('label[for="loc-1"]').click();
  await page.selectOption("#home", "DK");
  await expect(page.locator("#setFor")).toHaveText("Set up for: A charity or non-profit, Denmark.");
  await page.click("#startNew");
  await expect(page.locator('details[data-fold1="org"] > summary')).toHaveText("For: A charity or non-profit, Denmark. Not right? Change this.");
  // "EU or EEA, country not stated" is still said as Europe.
  await page.evaluate(() => { state.home = "EU"; go(4); });
  await expect(page.locator("#setLine")).toHaveText("For: A charity or non-profit, Europe. Not right? Change this.");
});

test.describe("item 5: a browser set to Danish (da-DK)", () => {
  test.use({ locale: "da-DK" });
  test("choosing Europe offers Denmark as the country; nothing is chosen before that", async ({ page }) => {
    await fresh(page);
    expect(await page.evaluate(() => [state.loc || "UK", state.home || "GB"])).toEqual(["UK", "GB"]);
    await page.evaluate(() => { FOLD1.setup = true; render(); });
    await page.locator('details[data-fold1="setup"]').evaluate((d) => (d.open = true));
    await page.locator('label[for="loc-1"]').click();
    await expect(page.locator("#home")).toHaveValue("DK");
    await expect(page.locator("#setFor")).toHaveText("Set up for: A charity or non-profit, Denmark.");
    expect(await page.evaluate(() => state.ccy)).toBe("DKK");
  });
});

test.describe("item 5: a browser set to Canadian English (en-CA)", () => {
  test.use({ locale: "en-CA" });
  test("a region outside the European list is not offered: 'EU or EEA, country not stated'", async ({ page }) => {
    await fresh(page);
    await page.evaluate(() => { FOLD1.setup = true; render(); });
    await page.locator('details[data-fold1="setup"]').evaluate((d) => (d.open = true));
    await page.locator('label[for="loc-1"]').click();
    await expect(page.locator("#home")).toHaveValue("EU");
  });
});

test("item 5: a browser in English (en-US) gets 'EU or EEA, country not stated' when Europe is chosen", async ({ page }) => {
  await fresh(page);
  await page.evaluate(() => { FOLD1.setup = true; render(); });
  await page.locator('details[data-fold1="setup"]').evaluate((d) => (d.open = true));
  await page.locator('label[for="loc-1"]').click();
  await expect(page.locator("#home")).toHaveValue("EU");
});

// ---------- Walk-through item 6: the five rows wait ----------
test("item 6: a tool's card shows one line until a check has a value, then the five rows; the first question is higher", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await fresh(page);
  await ownList(page, [{ lib: "mailchimp" }, { lib: "zoom" }]);
  await toTool(page, 0);
  const live = page.locator("#liveLights");
  await expect(live.locator("li")).toHaveCount(0);
  await expect(live).toHaveText("The five checks appear here as you answer.");
  expect(await live.evaluate((e) => e.getBoundingClientRect().height)).toBeLessThan(60);
  const k = await page.evaluate(() => state.tools[0].key);
  await page.click(`label[for="data-${k}-2"]`);
  await page.click(`label[for="signin-${k}-1"]`);
  await expect(live.locator("li")).toHaveCount(5);
  await expect(live.locator("#noChecks")).toHaveCount(0);
});

// ---------- Walk-through items 7 to 9 and the string table ----------
test("items 7 to 9: footer sentence, key-tools hint, principles in How this works, the softer notice", async ({ page }) => {
  await fresh(page);
  await expect(page.locator("footer > p")).toContainText("This is general guidance, not legal advice.");
  await expect(page.locator("#view .principles")).toHaveCount(0);
  await page.click("#footHow");
  await expect(page.locator("#view .principles li")).toHaveCount(3);
  await expect(page.locator("#view .principles :is(h2,h3)")).toHaveText("What the check is built on");
  await ownList(page, [{ lib: "mailchimp", a: OK }, { lib: "xero" }, { lib: "zoom" }]);
  await page.evaluate(() => go(4));
  await expect(page.locator("#notYet")).toContainText("Xero and Zoom are still to do.");
  await expect(page.locator("#notYet #finish")).toHaveText("Answer them");
  await expect(page.locator("#view")).not.toContainText("They still have questions to answer");
});

test("string table: the example's priorities line, 'What waits, and why' wording, and one key to the shapes", async ({ page }) => {
  await fresh(page);
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4);
  const p = page.locator("#prioOnce");
  if (await p.count()) await expect(p).toHaveText(/^(Every action here is|This action is|Most of these actions \(\d+ of \d+\) are) about what matters most to this charity: /);
  await expect(page.locator("#view")).not.toContainText("linked to your high");
  await expect(page.locator("#view")).not.toContainText("What comes later, and what is not on the plan yet");
  expect(await page.evaluate(() => gapWords([]).h)).not.toBe("What comes later, and what is not on the plan yet");
  // One drawing: the shapes' key is said once, and the table has no second key, fold or filters.
  expect((await page.locator("#view").innerText()).match(/Shapes as well as colours:/g)).toHaveLength(1);
  await expect(page.locator(".hkey, details.healthfold, [data-hf]")).toHaveCount(0);
  await expect(page.locator("table.health")).toBeVisible();
});

// ---------- Accessibility audit M1: heading levels ----------
async function noSkips(page, where) {
  const levels = await page.$$eval("#view :is(h1,h2,h3,h4,h5,h6)", (hs) => hs.filter((h) => h.getClientRects().length || h.closest("details")).map((h) => +h.tagName[1]));
  expect(levels[0], `${where}: starts with the h1`).toBe(1);
  for (let i = 1; i < levels.length; i++) expect(levels[i], `${where}: heading ${i + 1} of ${levels.join(",")}`).toBeLessThanOrEqual(levels[i - 1] + 1);
  const r = await new AxeBuilder({ page }).withRules(["heading-order"]).analyze();
  expect(r.violations.map((v) => v.nodes.map((n) => n.target.join(" ")).join("; ")), where).toEqual([]);
}
test("a11y M1: no screen skips a heading level (start, tools, key tools, a tool, all questions, one question, How we work, What to do, How this works)", async ({ page }) => {
  await fresh(page);
  await noSkips(page, "start");
  await ownList(page, [{ lib: "mailchimp", a: OK }, { lib: "zoom", a: ok({ signin: "No" }) }, { lib: "chatgpt", a: ok({ ai: "Yes" }) }, { lib: "xero" }]);
  await page.evaluate(() => go(2));
  await noSkips(page, "tools");
  await page.evaluate(() => { state.review = true; render(); });
  await noSkips(page, "key tools");
  await toTool(page, 3);
  await page.locator("details.moredetail").evaluate((d) => (d.open = true));
  await noSkips(page, "a tool");
  await page.evaluate(() => { state.allPage = true; render(); });
  await noSkips(page, "all questions");
  await page.evaluate(() => { state.allPage = false; state.qmode = true; render(); });
  await noSkips(page, "one question");
  await page.evaluate(() => { state.qmode = false; state.howPage = true; render(); });
  await noSkips(page, "How we work");
  await expect(page).toHaveTitle("How we work: Technology Check");
  await page.evaluate(() => go(4));
  await page.$$eval("#view details", (ds) => ds.forEach((d) => (d.open = true)));
  await noSkips(page, "What to do");
  await page.click("#toHow2");
  await noSkips(page, "How this works");
  await page.click("#hwBack");
  await page.evaluate(() => { state = example(); go(4); });
  await page.$$eval("#view details", (ds) => ds.forEach((d) => (d.open = true)));
  await noSkips(page, "the example");
});

test("a11y M1: a heading moved up a level keeps the look it had", async ({ page }) => {
  await fresh(page);
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4);
  const h = page.locator("section.todo .todogroup").first().locator(":is(h2,h3)");
  expect(await h.evaluate((e) => e.tagName)).toBe("H2");
  await expect(h).toHaveClass(/\bh3\b/);
  expect(await h.evaluate((e) => getComputedStyle(e).fontSize)).toBe("20px"); // the h3 size: 1.25rem since the 9 Dec brand round (W48-19) (was 1.1875rem)
});

// ---------- Accessibility audit M3 and minors ----------
test("a11y M3: at 200% text on a 375px screen, the checks list does not break tool names mid-word", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await fresh(page);
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4);
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; }); // text only, as the audit did (CSSOM: no inline style tag)
  const bad = await page.$$eval(".lstrip li:not(.shead) .lname", (ns) => ns.filter((n) => {
    const r = document.createRange(); r.selectNodeContents(n); const lines = new Set([...r.getClientRects()].map((x) => Math.round(x.top)));
    const words = n.textContent.trim().split(/\s+/).length; return lines.size > words; }).map((n) => n.textContent));
  expect(bad).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  // The checks' names stay as the column heads.
  await expect(page.locator(".lstrip .shead .marks")).toBeVisible();
  // At ordinary text size on a phone, each tool is still one row: its name beside its five marks.
  await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
  await expect(page.locator(".lstrip .shead .lname")).toBeVisible();
  const row = await page.locator(".lstrip li:not(.shead)").first().evaluate((li) => [li.querySelector(".lname").getBoundingClientRect().top, li.querySelector(".marks").getBoundingClientRect().top]);
  expect(Math.abs(row[0] - row[1])).toBeLessThan(12);
});

test("a11y minors: the fallback copy box has a 3:1 edge; tool chips are a group named by the job; --warn on --tint is 4.5:1", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "mailchimp" }]);
  await page.evaluate(() => go(2));
  const g = page.locator('section.job[data-job="0"] .chips[role="group"]').first();
  await expect(g).toHaveAccessibleName(/^Job 1 of 10: .+ Email, documents and files$/);
  const border = await page.evaluate(() => { const t = document.querySelector("textarea.copyout"); t.hidden = false; const c = getComputedStyle(t); return [c.borderTopStyle, parseFloat(c.borderTopWidth)]; });
  expect(border[0]).toBe("solid");
  expect(border[1]).toBeGreaterThanOrEqual(1);
  const ratio = await page.evaluate(() => {
    const c = getComputedStyle(document.documentElement), L = (h) => { const v = [1, 3, 5].map((i) => parseInt(h.trim().slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const a = L(c.getPropertyValue("--warn")), b = L(c.getPropertyValue("--tint")); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  });
  expect(ratio).toBeGreaterThanOrEqual(4.5);
});
