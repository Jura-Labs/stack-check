// Paul's decisions of 29 September 2026: a start screen; the example is
// read-only; a one-line privacy box after step 1; "your team" for small
// businesses; a print button on Decide.
const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const path = require("node:path");
const AxeBuilder = require("@axe-core/playwright").default;
const { watchErrors, fresh, step, openDetail, pick, useTheme } = require("./helpers");

test("first visit opens on a start screen, not on the example's results", async ({ page }) => {
  await fresh(page);
  await expect(page.locator("#startH")).toHaveText("Stay in command of your technology"); // 9 Dec design review (W48-19, item 9)
  await expect(page.locator("nav.steps")).toBeHidden();
  await expect(page).toHaveTitle("Technology Check by Jura Labs: stay in command of your technology");
  await expect(page.locator("#exampleBanner")).toBeHidden();
  expect(await page.locator("nav.steps [aria-current]").count()).toBe(0);
  await expect(page.locator("#view")).toContainText("It helps you see where your data is kept, what suppliers say about AI and how hard it would be to leave. First results take about 20 minutes: list your tools, then answer for the five you rely on most. Add the rest when you can."); // 9 Dec brand round (W48-19): the benefit first (claims row 93), then the time // W48-19 review (phase 5c, 8 Dec 2026 amendment of 11a; Paul, fix round: 20 minutes, the list included)
});

test("start screen: See the example, and Start your own", async ({ page }) => {
  await fresh(page);
  await page.click("#seeExample");
  // 3.0: the results are step 4. 3.1: Start your own opens the list of tools (state.step 2).
  await expect.poll(() => page.evaluate(() => state.step)).toBe(4);
  await expect(page.locator("#exampleBanner")).toBeVisible();
  await page.reload();
  await page.click("#startNew");
  await expect.poll(() => page.evaluate(() => [state.step, state.mode, state.tools.length])).toEqual([2, "own", 0]);
  await expect(page.locator("#pickH")).toBeVisible();
  await expect(page.locator("#nav1")).toHaveAttribute("aria-current", "step");
});

test("coming back: Welcome back with progress, and Carry on returns to where they were", async ({ page }) => {
  await fresh(page);
  await page.click("#startNew");
  await step(page, 1);
  await pick(page, "xero"); // 3.2: chips show one job at a time
  await pick(page, "canva"); // 3.2: chips show one job at a time
  await step(page, 2);
  await page.reload();
  await expect(page.locator("#view .hero")).toContainText("Welcome back."); // 9 Dec design review (W48-19, item 9): the slogan is the heading
  await expect(page.locator("#view")).toContainText("0 of 2 tools answered");
  await page.click("#carryOn");
  // 3.0: the questions are state.step 3.
  await expect.poll(() => page.evaluate(() => state.step)).toBe(3);
});

test("Start a new list with work in progress asks first", async ({ page }) => {
  await fresh(page);
  await page.click("#startNew");
  await step(page, 1);
  await pick(page, "xero"); // 3.2: chips show one job at a time
  await page.reload();
  await page.click("#startNew");
  await expect(page.locator("#confirmClear")).toBeVisible();
  await expect(page.locator("#clearNo")).toBeFocused();
});

test("the example is read-only: ticking, deciding and typing are stopped, with a clear offer", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await page.click("#seeExample");
  const before = await page.evaluate(() => JSON.stringify(state.tools));
  await openDetail(page); // 3.1: the register is inside the detail fold
  // A decision in the register
  const key = await page.evaluate(() => state.tools[0].key);
  await page.selectOption(`#dec-${key}`, "Retire");
  await expect(page.locator("#exampleEdit")).toBeVisible();
  await expect(page.locator("#exStart")).toBeFocused();
  expect(await page.evaluate((k) => state.tools.find((t) => t.key === k).decision, key)).not.toBe("Retire");
  await page.click("#exKeep");
  await expect(page.locator("#exampleEdit")).toBeHidden();
  // A tick on step 1
  await step(page, 1);
  await pick(page, "asana"); // 3.2: chips show one job at a time
  await expect(page.locator("#exampleEdit")).toBeVisible();
  await page.keyboard.press("Escape");
  // An answer on step 2
  await step(page, 2);
  await page.locator('#view input[type="radio"]').nth(1).check({ force: true }).catch(() => {});
  expect(await page.evaluate(() => JSON.stringify(state.tools))).toBe(before);
  expect(await page.evaluate(() => state.mode)).toBe("example");
  expect(errors).toEqual([]);
});

test("the example can still be explored: steps, compare, the map's toggle, organisation type", async ({ page }) => {
  await fresh(page);
  await page.click("#seeExample");
  await openDetail(page); // 3.1: the comparison is inside the detail fold
  await page.locator('details[data-fold="cmp"] summary').click();
  await page.selectOption("#cmpB", "google-workspace");
  await expect(page.locator("#exampleEdit")).toBeHidden();
  await step(page, 4);
  await page.locator("[data-law]").first().click();
  await expect(page.locator("#exampleEdit")).toBeHidden();
  // 3.5 r3 (F10): in the example, who it is for is the example's own: it is shown, not offered to change (changing it
  // rewrote the example under "a fictional charity" banner).
  await step(page, 1);
  await expect(page.locator('details[data-fold1="org"]')).toHaveCount(0);
  await expect(page.locator('#view input[name="org"]')).toHaveCount(0);
  await expect(page.locator("#view")).toContainText("For: A charity or non-profit, UK (the example)");
  expect(await page.evaluate(() => [state.mode, state.org])).toEqual(["example", "nonprofit"]);
});

test("Start your own from the prompt; and looking at the example never overwrites your list", async ({ page }) => {
  await fresh(page);
  await page.click("#startNew");
  await step(page, 1);
  await pick(page, "xero"); // 3.2: chips show one job at a time
  await page.reload();
  await page.click("#seeExample");
  await expect(page.locator("#startOwn")).toHaveText("Back to your list");
  await step(page, 1);
  await pick(page, "asana"); // 3.2: chips show one job at a time
  await expect(page.locator("#exStart")).toHaveText("Back to your list");
  await page.click("#exStart");
  await expect.poll(() => page.evaluate(() => [state.mode, state.tools.map((t) => t.lib)])).toEqual(["own", ["xero"]]);
});

test("after step 1 the privacy box is one line, the claims row 28 sentence", async ({ page }) => {
  await fresh(page);
  // 3.1: the full box is on the start screen; Start your own goes straight to the list of tools, where it is one line.
  await expect(page.locator(".privacy .pmore")).toBeVisible();
  await page.click("#startNew");
  await expect(page.locator(".privacy .pmore")).toBeHidden();
  await step(page, 1);
  await pick(page, "xero"); // 3.2: chips show one job at a time
  await step(page, 2);
  await expect(page.locator(".privacy .pmore")).toBeHidden();
  await expect(page.locator(".privacy b")).toHaveText("No account. Your answers stay in this browser and are never sent anywhere.");
});

test("small businesses see 'your team'; UK charities 'trustees'; others 'board'", async ({ page }) => {
  await fresh(page);
  const words = await page.evaluate(() => {
    const out = {};
    for (const [org, loc] of [["business", "UK"], ["nonprofit", "UK"], ["nonprofit", "EU"], ["cci", "UK"], ["sole", "UK"]]) {
      state.org = org; state.loc = loc;
      out[org + "-" + loc] = [BOARD(), ACT("A decision for the trustees")];
    }
    return out;
  });
  expect(words).toEqual({
    "business-UK": ["team", "A decision for the team"],
    "nonprofit-UK": ["trustees", "A decision for the trustees"],
    "nonprofit-EU": ["board", "A decision for the board"],
    "cci-UK": ["board", "A decision for the board"],
    "sole-UK": ["", "A decision for you"],
  });
});

test("Decide has a print button at the end, like Your data", async ({ page }) => {
  await fresh(page);
  await page.click("#seeExample");
  await page.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
  await page.click("#printDecide");
  expect(await page.evaluate(() => window.__printed)).toBe(1);
});

test("axe: the start screen, light and dark, has no serious issues", async ({ page }) => {
  for (const scheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: scheme });
    await fresh(page);
    await useTheme(page, scheme); // the page's own switch: the light run is light (fix round, 8 Dec 2026)
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
  }
});

test("Decide tiles: no Critical tile; Personal data says 'tools hold this data'; Fix it ourselves, now has no 'usually free' (Paul, 29 Sep)", async ({ page }) => {
  await fresh(page);
  await page.click("#seeExample");
  const tiles = page.locator(".tiles .tile");
  const headings = await page.locator(".tiles .tile .eyebrow").allTextContents();
  expect(headings).not.toContain("Critical");
  // 3.5: the tile is named "People's details", and says "tools hold them".
  await expect(tiles.filter({ has: page.locator(".eyebrow", { hasText: /^People's details$/ }) })).toContainText("tools hold them");
  // "usually free" is gone from Fix it ourselves, now (Paul, 29 Sep)
  await expect(tiles.filter({ hasText: "Fix it ourselves, now" })).not.toContainText("usually free");
});

test("not-for-profits only: no business option in the picker; a saved business list still opens (Paul, 30 Sep)", async ({ page }) => {
  await fresh(page);
  // 3.1: the organisation type is on the start screen, and folded at the top of the list of tools.
  await expect(page.locator('input[name="org"]')).toHaveCount(3);
  await expect(page.locator("#view")).not.toContainText("A small or medium business");
  await page.click("#startNew");
  await expect(page.locator('input[name="org"]')).toHaveCount(3);
  await expect(page.locator("#view")).not.toContainText("A small or medium business");
  const opened = await page.evaluate(() => stateFromFile(JSON.stringify({ app: "stack-check", state: { v: 6, org: "business", tools: [{ name: "Xero", data: "Internal" }] } })).org);
  expect(opened).toBe("business");
});

test("card links go to the card's own page under the guide", async ({ page }) => {
  await fresh(page);
  await page.evaluate(() => { state.mode = "own"; state.tools.find((t) => t.lib === "dropbox").decision = "Retire"; });
  await step(page, 3);
  await openDetail(page); // 3.1: inside the detail fold
  await page.locator('details[data-fold="cards"] summary').click();
  const href = await page.locator('details[data-fold="cards"] a', { hasText: "Full card" }).first().getAttribute("href");
  expect(href).toBe("https://juralabs.org/updates/stay-in-command-of-your-technology/files");
});

// 3.4: register v2.5.
// Paul, 30 Sep: the offline register templates are offered on the page, not only without JavaScript.
test("the register templates can be downloaded from the start screen and the footer", async ({ page, request }) => {
  await fresh(page);
  for (const where of ["#view", "footer"]) {
    for (const ext of ["xlsx", "ods"]) {
      const link = page.locator(`${where} a[href="downloads/stay-in-command-register-v2.5.${ext}"]`);
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("download", "");
      // 3.0: the size shown is the file's own, in KB.
      const kb = Math.round(fs.statSync(path.join(__dirname, "..", "downloads", `stay-in-command-register-v2.5.${ext}`)).size / 1024);
      await expect(link, `${where} ${ext} size`).toContainText(`${kb} KB`);
    }
  }
  for (const ext of ["xlsx", "ods"]) {
    const res = await request.get(`/downloads/stay-in-command-register-v2.5.${ext}`);
    expect(res.status()).toBe(200);
    expect((await res.body()).length).toBeGreaterThan(50000);
  }
});
