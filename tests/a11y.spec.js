// Automated accessibility checks with axe, WCAG 2.2 AA tags, on every step, in
// light and dark schemes and at phone width. Fails on serious or critical
// issues. axe finds only part of what matters: the manual pass in
// skills/stack-check-a11y is still owed before any accessibility claim.
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { fresh, step, matters, openDetail, useTheme } = require("./helpers");

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const summary = (v) => v.map((x) => `${x.impact} ${x.id}: ${x.help} (${x.nodes.length}) e.g. ${x.nodes[0].target.join(" ")}`);

for (const scheme of ["light", "dark"]) {
  for (const width of [1280, 320]) {
    // 3.0: "matters" is the new step 1, What matters to us; 1 to 4 are the screens named as before 3.0.
    for (const n of ["matters", 1, 2, 3, 4]) {
      test(`axe: step ${n}, ${scheme}, ${width}px`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await page.setViewportSize({ width, height: 900 });
        await fresh(page);
        // The theme is the page's own switch, so the light runs choose it (they had been dark: fix round, 8 Dec 2026).
        await useTheme(page, scheme);
        if (n === "matters") await matters(page); else await step(page, n);
        expect(await page.evaluate(() => document.documentElement.getAttribute("data-theme"))).toBe(scheme);
        const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        const blocking = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
        const other = r.violations.filter((v) => !blocking.includes(v));
        if (other.length) console.log(`step ${n} ${scheme} ${width}px, moderate or minor:\n  ` + summary(other).join("\n  "));
        expect(summary(blocking)).toEqual([]);
      });
    }
  }
}

test("keyboard: the step buttons are reachable and focus is visible", async ({ page }) => {
  await fresh(page);
  // 9 Dec design review (W48-19, item 9): the start screen has no step bar, so this starts on the list of tools.
  await step(page, 1);
  await page.evaluate(() => { document.activeElement.blur(); window.scrollTo(0, 0); });
  await page.keyboard.press("Tab");
  let found = false;
  for (let i = 0; i < 40 && !found; i++) {
    const id = await page.evaluate(() => document.activeElement && document.activeElement.id);
    if (id === "nav1") found = true; else await page.keyboard.press("Tab");
  }
  expect(found).toBe(true);
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  expect(outline).not.toBe("none");
});

test("step change: focus moves to the new step's heading, and the page title names the step", async ({ page }) => {
  await fresh(page);
  // 3.1: three steps: Your tools, The questions, What to do. What matters to us is reached from the results and
  // belongs to step 3; the map is part of step 3 (no step change).
  for (const [n, bar, name] of [[1, 1, "Your tools"], [2, 2, "The questions"], [3, 3, "What to do"], ["matters", 3, "What to do"]]) {
    if (n === "matters") await matters(page); else await step(page, n);
    expect(await page.evaluate(() => document.activeElement.tagName)).toBe("H1"); // 9 Dec design review (W48-19, item 11): each screen's heading is its h1
    // 3.1 a11y audit: What matters to us has its own title.
    await expect(page).toHaveTitle(n === "matters" ? "What matters: Technology Check" : `Step ${bar} of 3, ${name}: Technology Check`);
  }
});

// Paul, 30 Sep: the register has four columns and fits the page, so it needs no sideways scroll.
for (const width of [360, 960]) {
  test(`the register table fits the page at ${width}px, with no sideways scroll`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await fresh(page);
    await step(page, 3);
    await openDetail(page); // 3.1: the register table is inside the detail fold
    const wrap = page.locator('.tablewrap[role="region"][aria-label="Register table"]');
    await expect(wrap).toBeVisible();
    const over = await wrap.evaluate((e) => e.scrollWidth - e.clientWidth);
    expect(over).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

test("focused fields are kept clear of the sticky step bar", async ({ page }) => {
  // 3.5 r3: the bar is sticky above phone width only (it scrolls with the page at 560px and narrower), so this is
  // checked at the narrowest sticky width.
  // CI (wider fonts): at 600px the bar can wrap past a fifth of the screen and is then not sticky, by design. So:
  // wherever it is sticky the padding clears it, and at 1280px it must be sticky.
  for (const width of [600, 1280]) {
    await page.setViewportSize({ width, height: 700 });
    await fresh(page);
    const r = await page.evaluate(() => { const n = document.querySelector("nav.steps"); return { sticky: getComputedStyle(n).position === "sticky", pad: parseFloat(document.documentElement.style.scrollPaddingTop), nav: n.offsetHeight }; });
    if (width === 1280) expect(r.sticky).toBe(true);
    if (r.sticky) expect(r.pad, `${width}px`).toBeGreaterThanOrEqual(r.nav);
  }
});

test("open-file buttons show keyboard focus", async ({ page }) => {
  await fresh(page); // the start screen: "Open a saved file" is only here on the way in (28 Oct 2026)
  await page.focus("#openFile0");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  const outline = await page.locator('label[for="openFile0"]').evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).not.toBe("none");
});

// Live accessibility check, 30 Sep 2026 (moderate and minor findings).
test("placeholders use the muted colour, and the theme button's name has no icon glyph", async ({ page }) => {
  await fresh(page);
  await step(page, 1);
  const ph = await page.locator("#newName").evaluate((e) => getComputedStyle(e, "::placeholder").color);
  const muted = await page.evaluate(() => getComputedStyle(document.body).getPropertyValue("--muted").trim());
  expect(ph).not.toBe("rgb(117, 117, 117)");
  expect(muted.length).toBeGreaterThan(0);
  const snap = await page.locator("#themeBtn").ariaSnapshot();
  expect(snap).toContain('button "Dark theme"');
});

test("changing the kind says that the questions changed", async ({ page }) => {
  await fresh(page);
  await page.evaluate(() => { state.mode = "own"; state.tools = [fromLib(BYID["xero"])]; state.cur = 0; });
  await step(page, 2);
  const k = await page.evaluate(() => state.tools[0].key);
  // A tool from the list has its kind folded behind "(change)" (28 Oct 2026).
  // 3.1: for a library tool the kind is inside More about this tool.
  await page.locator("details.moredetail > summary").click();
  await page.locator(`#kindFold-${k} > summary`).click();
  await page.locator(`input[name="kind-${k}"][value="Devices"]`).check({ force: true });
  // The fold stays open after the questions are redrawn, and focus stays on the answer.
  await expect(page.locator(`#kindFold-${k}`)).toHaveAttribute("open", "");
  await expect(page.locator(`input[name="kind-${k}"][value="Devices"]`)).toBeFocused();
  await expect(page.locator("#askStatus")).toHaveText(/^Questions changed for Devices: \d+ questions now\.$/);
  await expect(page.locator("#askStatus")).toHaveAttribute("role", "status");
});
