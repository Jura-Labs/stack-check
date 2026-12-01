// The sticky step bar (W44-15, 2 Nov 2026), from the a11y audit of 1 Nov 2026: at 320px with text
// at 200% the bar was about 145px tall, its words broke mid-word, and while sticky it could cover the
// control in focus (WCAG 2.4.11).
const { test, expect } = require("@playwright/test");
const { fresh, step } = require("./helpers");

// 3.0: three steps in the bar.
function bar(page) {
  return page.evaluate(() => {
    const nav = document.querySelector("nav.steps");
    const lines = [...nav.querySelectorAll(".short")].map((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getClientRects().length; });
    return { h: nav.offsetHeight, position: getComputedStyle(nav).position, lines, vh: innerHeight };
  });
}

test("at 320px with text at 150% and 200%, step names never break mid-word and a tall bar is not sticky", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await fresh(page);
  await step(page, 1);
  for (const size of ["150%", "200%"]) {
    await page.evaluate((s) => { document.documentElement.style.fontSize = s; }, size);
    await page.waitForTimeout(50); // let the bar's size observer run
    const b = await bar(page);
    console.log(`320x640 ${size}: bar ${b.h}px, ${b.position}, lines ${b.lines}`);
    expect(b.lines, `${size}: each step name on one line`).toEqual([1, 1, 1]);
    expect(b.position === "static" || b.h <= b.vh / 5, `${size}: bar ${b.h}px is ${b.position}`).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), size).toBeLessThanOrEqual(0);
    if (b.position === "static") expect(await page.evaluate(() => document.documentElement.style.scrollPaddingTop), size).toBe("");
  }
  // Back to normal text, the bar is one row. 3.5 r3: at phone width (560px and narrower) the bar scrolls with the page,
  // so it never sits over a button (axe target-size at 320px); it is sticky again above phone width.
  await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
  await page.waitForTimeout(50);
  const b = await bar(page);
  expect(b.position).toBe("static");
  expect(await page.evaluate(() => document.documentElement.style.scrollPaddingTop)).toBe("");
  expect(b.lines).toEqual([1, 1, 1]);
  await page.setViewportSize({ width: 600, height: 640 });
  await page.waitForTimeout(50);
  expect((await bar(page)).position).toBe("sticky");
});

test("on a desktop, tabbing to a chip scrolled under the sticky bar brings it clear of the bar", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await fresh(page);
  await step(page, 1);
  expect((await bar(page)).position).toBe("sticky");
  const chips = page.locator("button.chip:visible");
  // 3.2: only the first job's chips show now, fewer than 13, so the last visible chip is used (at least the second).
  const count = await chips.count();
  expect(count).toBeGreaterThan(1);
  const i = Math.min(12, count - 1);
  // Scroll so the chip sits just under the bar, then Tab to it from the chip before.
  // 3.2: measured twice, since the bar only sticks once the page has scrolled past it.
  await chips.nth(i).evaluate((c) => {
    for (let k = 0; k < 2; k++) {
      const nav = document.querySelector("nav.steps").getBoundingClientRect();
      window.scrollBy(0, c.getBoundingClientRect().top - nav.top - 4);
    }
  });
  // 3.2: with fewer chips on screen, check the scroll really left the chip under the bar before the Tab.
  expect(await chips.nth(i).evaluate((c) => c.getBoundingClientRect().top < document.querySelector("nav.steps").getBoundingClientRect().bottom), "the chip starts under the bar").toBe(true);
  await chips.nth(i - 1).evaluate((c) => c.focus({ preventScroll: true }));
  await page.keyboard.press("Tab");
  const r = await page.evaluate(() => {
    const a = document.activeElement.getBoundingClientRect();
    const nav = document.querySelector("nav.steps").getBoundingClientRect();
    return { isChip: document.activeElement.classList.contains("chip"), top: a.top, navBottom: nav.bottom };
  });
  expect(r.isChip).toBe(true);
  expect(r.top, "the focused chip is below the bar").toBeGreaterThanOrEqual(r.navBottom);
});
