// Technology Check 3.8.0: the 9 Dec design review (W48-19), as Paul chose it on 9 Dec 2026.
// New tests for what the redesign adds. Tests changed elsewhere for it cite "9 Dec design review (W48-19)".
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { watchErrors, fresh, useTheme } = require("./helpers");

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const summary = (v) => v.map((x) => `${x.impact} ${x.id}: ${x.help} (${x.nodes.length}) e.g. ${x.nodes[0].target.join(" ")}`);

async function ownList(page, tools) {
  await page.evaluate((tools) => {
    state = blank(); state.mode = "own"; state.org = "nonprofit"; state.loc = "UK"; state.home = "GB";
    tools.forEach((x) => { state.tools.push(Object.assign(fromLib(BYID[x.lib]), x.a || {})); });
    render();
  }, tools);
}
const toTool = (page, i) => page.evaluate((i) => { go(3); state.allPage = false; state.grid = false; state.qmode = false; state.cur = i; render(); }, i);

// ---------- Theme ----------
test("theme: a dark device gets the dark page, with no choice saved; the light page otherwise", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await fresh(page);
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe("dark");
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(38, 34, 32)"); // #262220
  await page.emulateMedia({ colorScheme: "light" });
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.theme)).toBe("light");
  expect(await page.evaluate(() => localStorage.getItem("stackcheck.theme"))).toBeNull();
});

// ---------- Item 6: one drawing of the five checks ----------
test("item 6: a tool's checks are five rows of shape, name and word; the shape is never the only sign", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "mailchimp", a: { data: "Personal", signin: "No" } }, { lib: "zoom" }]);
  await toTool(page, 0);
  const rows = page.locator("#liveLights ul.checks li");
  await expect(rows).toHaveCount(5);
  for (let k = 0; k < 5; k++) {
    await expect(rows.nth(k).locator("svg.mk5")).toHaveAttribute("aria-hidden", "true");
    await expect(rows.nth(k).locator(".cname")).not.toBeEmpty();
    await expect(rows.nth(k).locator(".cword")).not.toBeEmpty();
  }
  await expect(rows.first()).toHaveText("Safe to use: Problem");
  expect(await rows.first().locator("svg.mk5 rect").count()).toBe(1); // a square for Problem
});

// ---------- Item 7: what an answer did stays in view ----------
test("item 7: the strip shows what the answer did, is hidden from screen readers, and the status line says it once", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 375, height: 700 });
  await fresh(page);
  await ownList(page, [{ lib: "mailchimp" }, { lib: "zoom" }]);
  await toTool(page, 0);
  const strip = page.locator("#soFar");
  await expect(strip).toBeHidden();
  const k = await page.evaluate(() => state.tools[0].key);
  await page.click(`label[for="data-${k}-0"]`);
  await page.click(`label[for="signin-${k}-1"]`);
  await expect(strip).toBeVisible();
  await expect(strip).toHaveAttribute("aria-hidden", "true");
  expect(await strip.locator("[aria-live], [role=status], [role=alert]").count()).toBe(0);
  await expect(strip.locator("svg.mk5")).toHaveCount(5);
  await expect(page.locator("#soFarText")).toContainText("now shows");
  await expect(page.locator("#askStatus")).toContainText(await page.locator("#soFarText").textContent());
  // Leaving the tool's page takes the strip and the room kept for it away.
  await page.evaluate(() => go(4));
  expect(await page.evaluate(() => document.documentElement.classList.contains("sofar-on"))).toBe(false);
  expect(errors).toEqual([]);
});

for (const height of [700, 500]) {
  test(`item 7: the strip never covers the focused control (WCAG 2.4.11), 375 by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height });
    await fresh(page);
    await ownList(page, [{ lib: "mailchimp" }, { lib: "zoom" }]);
    await toTool(page, 0);
    const k = await page.evaluate(() => state.tools[0].key);
    await page.click(`label[for="data-${k}-0"]`);
    await expect(page.locator("#soFar")).toBeVisible();
    await page.locator(`#data-${k}-0`).focus();
    for (let n = 0; n < 40; n++) {
      await page.keyboard.press("Tab");
      const hit = await page.evaluate(() => {
        const a = document.activeElement, s = document.getElementById("soFar");
        if (!a || !s || s.hidden || s.contains(a)) return null;
        // A radio, tick box or file input is drawn by its label (the input itself is hidden or tiny).
        const el = a.matches("input[type=radio],input[type=checkbox],input[type=file]") && a.labels && a.labels[0] ? a.labels[0] : a;
        const r = el.getBoundingClientRect(), q = s.getBoundingClientRect();
        if (getComputedStyle(s).position !== "sticky") return null;
        const covered = Math.max(0, Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top)) * Math.max(0, Math.min(r.right, q.right) - Math.max(r.left, q.left));
        return covered >= r.width * r.height - 1 && r.width * r.height > 0 ? (a.id || a.name || a.textContent) : null;
      });
      expect(hit, "the strip covers the focused control").toBeNull();
    }
  });
}

// ---------- Item 8: the tool card's top ----------
test("item 8: the card's top says which tool; the list of tools and the other ways to answer are under the questions", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "mailchimp" }, { lib: "zoom" }, { lib: "canva" }]);
  await toTool(page, 2);
  await expect(page.locator("#askCount")).toHaveText("Tool 3 of 3");
  const pos = await page.evaluate(() => {
    const q = document.querySelector("#view fieldset"), more = document.querySelector(".cardmore");
    return !!(q.compareDocumentPosition(more) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(pos).toBe(true);
  await expect(page.locator(".cardmore")).toContainText("All 3 tools");
  await expect(page.locator(".cardmore")).toContainText("Other ways to answer");
  for (const id of ["#toQF", "#toAllQ", "#toHowW"]) await expect(page.locator(".cardmore " + id)).toBeVisible();
  await expect(page.getByRole("list", { name: "Your tools" }).getByRole("button", { name: /Canva/ })).toHaveAttribute("aria-current", "true");
});

// ---------- Item 5: one filled button a screen ----------
test("item 5: one filled button on a tool's page, after the jobs, and on the results; the start keeps two", async ({ page }) => {
  await fresh(page);
  const filled = () => page.locator("#view .btn.primary:visible, .banner:not([hidden]) .btn.primary:visible").count();
  // The start: Start and See an example, equal weight (Paul, 9 Dec 2026).
  expect(await filled()).toBe(2);
  await ownList(page, [{ lib: "mailchimp" }, { lib: "zoom" }]);
  await toTool(page, 0);
  expect(await filled()).toBe(1);
  await page.evaluate(() => go(4));
  expect(await filled()).toBeLessThanOrEqual(1);
});

for (const scheme of ["light", "dark"]) {
  test(`axe: the tool card with the strip showing, ${scheme}, 320px`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.emulateMedia({ colorScheme: scheme });
    await fresh(page);
    await useTheme(page, scheme);
    await ownList(page, [{ lib: "mailchimp" }, { lib: "zoom" }]);
    await toTool(page, 0);
    const k = await page.evaluate(() => state.tools[0].key);
    await page.click(`label[for="data-${k}-0"]`);
    await expect(page.locator("#soFar")).toBeVisible();
    const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(summary(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical"))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
}
