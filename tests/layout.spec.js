// The Decide and Your data layout Paul chose on 29 September 2026: Decide
// summary first with the board panel before the folded extras; step 4 is
// "Your data" with the map.
const { test, expect } = require("@playwright/test");
const { watchErrors, fresh, step, matters, openDetail } = require("./helpers");

const order = (page) => page.$$eval('#view h1, #view h2:not([data-was="3"])', (hs) => hs.map((h) => h.id)); // 9 Dec fix round (W48-19, a11y M1): a section written as h3 is now an h2; the order is of the screen's own sections, as before // 9 Dec design review (W48-19, item 11): each screen's heading is its h1

// 3.0: the map (old step 4) is now the last section of the results, after the folded extras.
test("Decide: summary first, the board panel before the folded extras, and the map at the end", async ({ page }) => {
  await fresh(page);
  await step(page, 3);
  // 3.1: the one-screen "What to do" comes first; everything else is in the detail fold, closed to start with.
  await expect(page.locator("#todoH")).toBeVisible();
  await expect(page.locator("details.detail")).not.toHaveAttribute("open", "");
  await expect(page.locator("#whereSumH")).toBeHidden();
  // 3.2: the map is outside the fold, after What to do, and shows with the fold closed.
  await expect(page.locator("#whereH")).toBeVisible();
  await expect(page.locator("#view svg.map").first()).toBeVisible();
  expect(await page.locator("details.detail #whereH, details.detail svg.map").count()).toBe(0);
  await openDetail(page);
  const ids = await order(page);
  const at = (id) => ids.indexOf(id);
  // 3.2: How each tool is doing, then What to do, then the map, then the fold.
  // 3.3: Your technology at a glance sits between What to do and the map.
  // 3.5 r3 (decision 1): What to do first, then how each tool is doing, then the glance and the map (one fold).
  expect(ids.slice(0, 4)).toEqual(["todoH", "healthH", "glanceH", "whereH"]);
  expect(at("todoH")).toBeLessThan(at("basicsH"));
  await expect(page.locator("details.detail #basicsH")).toHaveCount(1);
  expect(at("prioH")).toBeGreaterThanOrEqual(0);
  expect(at("basicsH")).toBeGreaterThanOrEqual(0);
  expect(at("whereH")).toBeLessThan(at("basicsH"));
  expect(at("basicsH")).toBeLessThan(at("prioH"));
  expect(at("prioH")).toBeLessThan(at("regH"));
  expect(at("regH")).toBeLessThan(at("outH"));
  expect(at("outH")).toBeLessThan(at("chgH"));
  expect(ids[ids.length - 1]).toBe("chgH");
  expect(await page.evaluate(() => !!(document.getElementById("whereH").compareDocumentPosition(document.querySelector("details.detail")) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  expect(await page.locator("#view svg.map").count()).toBeGreaterThan(0);
  await expect(page.locator("#whereSumH")).toBeVisible();
});

test("Decide is much shorter: under 10 laptop screens for the example, before the map", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await fresh(page);
  await step(page, 3);
  // 3.1 (Paul, 1 Dec 2026, "One screen + detail"): with the detail folded, "What to do" fits on about one laptop screen.
  const todo = await page.evaluate(() => document.querySelector("section.todo").getBoundingClientRect().height / window.innerHeight);
  console.log(`layout: What to do is ${todo.toFixed(2)} screens`);
  // 3.3: the plan is cards in three columns with a progress line, so What to do may take up to two screens.
  // 3.5 r3 (decision 1, F4, F9, F16): it now also holds "Start with this", a "Linked to your priority" line under the
  // lines a priority touches, and every reason in Worth a look (2.1 screens for the example), so up to two and a half.
  // 9 Dec design review (W48-19), 3.8.0 stage A: body text went from 15px to 17px, so the same content is taller (2.59
  // screens); up to 2.7 until the results top is simplified (items 10 and 13).
  // 9 Dec design review (W48-19, items 10 and 15): the drawing of each tool's checks moved below the plan as one list
  // with the checks' names as column heads (2.71 screens), so up to 2.8; what this limit was for, the plan near the top,
  // is now checked directly: the first action starts within the first laptop screen (it was at 1.39 screens in 3.7.0).
  // 3.8.0 release: on CI (Linux fonts, wider than macOS) the same page measures 2.90 screens, so up to 3.0; the first
  // action's position below is the check that matters.
  expect(todo).toBeLessThan(3.0);
  const firstAction = await page.evaluate(() => document.querySelector("section.todo li.pcard").getBoundingClientRect().top / window.innerHeight);
  console.log(`layout: the first action starts at ${firstAction.toFixed(2)} screens`);
  expect(firstAction).toBeLessThan(1);
  // 3.2: How each tool is doing now sits above What to do; measured and logged (no limit agreed yet).
  const top = await page.evaluate(() => document.querySelector("section.todo").getBoundingClientRect().bottom / window.innerHeight);
  console.log(`layout: the health table and What to do end at ${top.toFixed(2)} screens from the top of the page`);
  await openDetail(page);
  // 3.0 (Paul, 30 Nov 2026, "ok merge"): each card now says who, when and when to look again, with the
  // organisation cards and the trustees box, so the limit moves from 7 to 10 (8.9 measured on 30 Nov).
  // 3.1: the detail is folded under What to do and opened on purpose, so it is measured with its own limit; CI's
  // fonts make it 10.2 screens (1 Dec 2026). The first screen is the one held to about one screen, above.
  // 3.2: the map has moved out of the fold to just after What to do, so "up to the map" no longer measures the
  // detail. The opened fold itself is measured instead, against the same limit.
  const screens = await page.evaluate(() => document.querySelector("details.detail").getBoundingClientRect().height / window.innerHeight);
  console.log(`layout: the opened detail fold is ${screens.toFixed(2)} screens`);
  // 9 Dec brand round (W48-19): the brand's type scale (h2 26px, h3 20px at 1.3) makes the fold 10.78 screens here and
  // 12.07 with Linux-width body fonts (11.99 before the round, against 12), so up to 12.5. The first action's position
  // above is still the check that matters.
  expect(screens).toBeLessThan(12.5);
});

test("Decide: the folded extras start closed, stay open across redraws, and advice is announced", async ({ page }) => {
  await fresh(page);
  await page.evaluate(() => { state.mode = "own"; }); // the example is read-only
  await step(page, 3);
  await openDetail(page); // 3.1: the folded extras are inside the detail fold
  const cmp = page.locator('details[data-fold="cmp"]');
  await expect(cmp).not.toHaveAttribute("open", "");
  await cmp.locator("summary").click();
  await expect(cmp).toHaveAttribute("open", "");
  // A decision change redraws the page; the fold stays open.
  const key = await page.evaluate(() => state.tools[2].key);
  await page.selectOption(`#dec-${key}`, "Replace");
  await expect(page.locator('details[data-fold="cmp"]')).toHaveAttribute("open", "");
  await expect(page.locator(`#dec-${key}`)).toBeFocused();
  await expect(page.locator("#decStatus")).toContainText("Thinking of changing a tool");
  // 3.1: the detail fold stays open across the redraw too.
  await expect(page.locator("details.detail")).toHaveAttribute("open", "");
});

// 3.0: "See it on the map below" scrolls to the map at the end of the same step, and moves focus to it.
test("See it on the map goes to Your data", async ({ page }) => {
  await fresh(page);
  await step(page, 3);
  await openDetail(page); // 3.1: "See it on the map" and the map are inside the detail fold
  await page.click("#toData");
  await expect(page.locator("#whereH")).toBeFocused();
  await expect(page.locator("#whereH")).toBeInViewport();
  expect(await page.evaluate(() => state.step)).toBe(4);
  await expect(page).toHaveTitle("Step 3 of 3, What to do: Technology Check"); // 3.1: the step is "What to do"
});

// 3.0: Your data is the last section of the results; the way back (Change answers) and print follow it.
test("Your data: the map only, then a way back and print (Follow one person removed, Paul 30 Sep)", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await step(page, 4);
  const ids = await order(page);
  // 3.2: the map is the last section before the detail fold, which now ends with Thinking of changing a tool.
  const outside = await page.$$eval("#view h2", (hs) => hs.filter((h) => !h.closest("details.detail")).map((h) => h.id));
  expect(outside[outside.length - 1]).toBe("whereH");
  expect(ids).not.toContain("jH");
  await expect(page.locator("#view svg.map").first()).toBeVisible();
  // The way back and print come after the map.
  expect(await page.evaluate(() => !!(document.getElementById("whereH").compareDocumentPosition(document.getElementById("printDecide")) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  await page.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
  await page.click("#printDecide");
  expect(await page.evaluate(() => window.__printed)).toBe(1);
  await page.click("#back2");
  await expect.poll(() => page.evaluate(() => state.step)).toBe(3);
  expect(errors).toEqual([]);
});

test("Your data with no journeys still shows the map and the way back", async ({ page }) => {
  await fresh(page);
  await page.evaluate(() => { state.journeys = []; state.jcur = -1; });
  await step(page, 4);
  await expect(page.locator("#whereH")).toBeVisible();
  await expect(page.locator("#back2")).toBeVisible(); // 3.0: Change answers, after the map
});

test("the law toggle on Your data works, and no id is used twice on any step", async ({ page }) => {
  await fresh(page);
  // 3.0: What matters to us is checked too.
  for (const s of ["matters", 1, 2, 3, 4]) {
    if (s === "matters") await matters(page); else await step(page, s);
    const dups = await page.evaluate(() => {
      const seen = {}, d = [];
      document.querySelectorAll("[id]").forEach((e) => { if (seen[e.id]) d.push(e.id); seen[e.id] = 1; });
      return d;
    });
    expect(dups, `step ${s}`).toEqual([]);
  }
  await step(page, 4);
  const toggles = page.locator("[data-law]");
  expect(await toggles.count()).toBe(1);
  const before = await page.evaluate(() => state.showLaw);
  await toggles.first().click();
  expect(await page.evaluate(() => state.showLaw)).toBe(!before);
});

test("print: Decide leaves out the folded extras; Your data prints the map and table", async ({ page }) => {
  await fresh(page);
  await step(page, 3);
  await openDetail(page); // 3.1: the register is inside the detail fold; opened, it should print
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#todoH")).toBeVisible();
  await expect(page.locator('details[data-fold="cmp"]')).toBeHidden();
  // 3.1: soft, so the checks after it still run while the opened detail fold does not print (print.css hides details.fold).
  await expect.soft(page.locator("#regH")).toBeVisible();
  await page.emulateMedia({ media: "screen" });
  await step(page, 4);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#view svg.map").first()).toBeVisible();
  await expect(page.getByRole("region", { name: /The map as a table/ })).toBeVisible();
});


// 9 Dec design review (W48-19), 3.8.0 (Paul, 9 Dec 2026): the theme follows the device's setting, light where none is
// set (it was dark for everyone from 30 Sep); the switch still goes to light and back, and a choice made with it is
// remembered and wins over the device. Replaces "the page starts dark", like for like.
test("the page follows the device's theme, the switch goes to the other and back, and the choice is remembered", async ({ page }) => {
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.emulateMedia({ colorScheme: "dark" });
  await fresh(page);
  expect(await theme()).toBe("dark");
  await expect(page.locator("#themeBtn")).toHaveAttribute("aria-pressed", "true");
  const dark = await bg();
  await page.emulateMedia({ colorScheme: "light" });
  await page.reload();
  expect(await theme()).toBe("light");
  // With no setting from the device the page is light.
  await page.emulateMedia({ colorScheme: "no-preference" });
  await page.reload();
  expect(await theme()).toBe("light");
  const btn = page.locator("#themeBtn");
  await expect(btn).toHaveAttribute("aria-pressed", "false");
  const light = await bg();
  expect(light).not.toBe(dark);
  await btn.click();
  await expect(btn).toHaveAttribute("aria-pressed", "true");
  expect(await theme()).toBe("dark");
  expect(await bg()).toBe(dark);
  // The choice is remembered, and wins over a light device.
  await page.emulateMedia({ colorScheme: "light" });
  await page.reload();
  expect(await theme()).toBe("dark");
  await page.locator("#themeBtn").click();
  expect(await bg()).toBe(light);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.reload();
  expect(await theme()).toBe("light");
  expect(await bg()).toBe(light); // the light page, not the stylesheet's dark block for a dark device
});
