// Accessibility audit of 3.7.0 (9 December 2026, W48-19): the serious and moderate findings.
const { test, expect } = require("@playwright/test");
const { watchErrors, fresh } = require("./helpers");

async function ownList(page, tools) {
  await page.evaluate((tools) => {
    state = blank(); state.mode = "own"; state.org = "nonprofit"; state.loc = "UK"; state.howSeen = true;
    tools.forEach((x) => state.tools.push(Object.assign(fromLib(x.lib ? BYID[x.lib] : { name: x.name, job: "", k: "Software" }), x.a || {})));
    render();
  }, tools);
}

function lum(rgb) {
  const [r, g, b] = rgb.match(/\d+/g).slice(0, 3).map((v) => { v = v / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }

for (const theme of ["light", "dark"]) {
  test(`S1: unselected answer cards have an edge of 3:1 or more (${theme})`, async ({ page }) => {
    await fresh(page);
    await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
    await ownList(page, [{ lib: "microsoft-365" }]);
    await page.evaluate(() => { state.step = 3; state.cur = 0; render(); });
    const span = page.locator(".bopt input:not(:checked) + span").first();
    await expect(span).toBeVisible();
    const { edge, bg } = await span.evaluate((el) => {
      const s = getComputedStyle(el);
      return { edge: s.borderTopColor, bg: getComputedStyle(el.closest(".card, section, main") || document.body).backgroundColor };
    });
    const surface = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--surface").trim());
    const hex = surface.replace("#", "");
    const sRgb = `rgb(${parseInt(hex.slice(0, 2), 16)}, ${parseInt(hex.slice(2, 4), 16)}, ${parseInt(hex.slice(4, 6), 16)})`;
    expect(ratio(edge, sRgb)).toBeGreaterThanOrEqual(3);
  });
}

test("M2: the map thumbnail's name is its sentence, not the map's labels", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await page.evaluate(() => { state = example(); go(4); });
  const thumb = page.locator("#mapThumb");
  await expect(thumb).toBeVisible();
  expect(await thumb.locator("svg").first().evaluate((el) => !!el.closest('[aria-hidden="true"]'))).toBe(true);
  await expect(thumb).toHaveAccessibleName(/^Where your information is kept: \d+ places?\. Open the map$/);
  expect(errors).toEqual([]);
});

test("M3: arriving at results with tools unanswered puts focus on the What to do heading", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ name: "Our booking spreadsheet" }]);
  await page.evaluate(() => go(4));
  await expect(page.locator("#todoH")).toBeFocused();
});

test("M1: the Show whose law applies tick box is at least 24px", async ({ page }) => {
  await fresh(page);
  await page.evaluate(() => { state = example(); go(4); });
  await page.click("#mapThumb");
  const box = await page.locator("#lawToggle").boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(24);
  expect(box.width).toBeGreaterThanOrEqual(24);
});
