// Technology Check review of 8 December 2026 (W48-19), phase 6: question-first mode, role chips for "Who is responsible?",
// a mark on a check that rests on an answer we filled in and the person has not confirmed, and two small wording fixes.
// scoring.js is unchanged, and so are the stored values: these tests compare stored answers, not only the lights.
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { watchErrors, fresh, step } = require("./helpers");

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const summary = (v) => v.map((x) => `${x.impact} ${x.id}: ${x.help} (${x.nodes.length}) e.g. ${x.nodes[0].target.join(" ")}`);

async function ownList(page, tools, org = "nonprofit") {
  await page.evaluate(({ tools, org }) => {
    state = blank(); state.mode = "own"; state.org = org; state.loc = "UK"; state.home = "GB";
    tools.forEach((x) => { const t = Object.assign(fromLib(x.lib ? BYID[x.lib] : { name: x.name, job: "" }), x.a || {}); state.tools.push(t); });
    render();
  }, { tools, org });
}
const toTool = (page, i) => page.evaluate((i) => { go(3); state.allPage = false; state.grid = false; state.qmode = false; state.cur = i; render(); }, i);

test("phase 6 (leftovers): the updates question's hints follow the device, and the tick note speaks of checks", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "win11" }, { lib: "work-phones" }, { lib: "chromebooks" }, { lib: "linux-laptops" }, { lib: "mac" }]);
  const upd = () => page.getByRole("group", { name: "Do they still get security updates?" });
  await toTool(page, 0);
  await expect(upd()).toContainText("Windows 10 stopped getting free updates in October 2025");
  for (const [i, words] of [[1, "The phone's Settings shows"], [2, "About ChromeOS"], [3, "Ask whoever set them up"], [4, "Software Update in System Settings"]]) {
    await toTool(page, i);
    await expect(upd()).not.toContainText("Windows 10");
    await expect(upd().getByText(words)).toBeVisible();
  }
  // The tick note says "checks", as the rest of the tool does.
  await page.evaluate(() => { state = example(); render(); go(4); });
  await expect(page.locator("section.todo p.small").filter({ hasText: /Ticking marks/ })).toContainText("To update the checks, change your answer in step 2.");
});

test("phase 6 (role chips): after the first answer, the roles used are one tap away, by keyboard too; a sole trader has Me", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await ownList(page, [{ lib: "microsoft-365" }, { lib: "mailchimp" }, { lib: "zoom" }]);
  await toTool(page, 0);
  // Nothing used yet: no buttons.
  await expect(page.locator(".rolechips")).toHaveCount(0);
  await page.fill("#owner-" + (await page.evaluate(() => state.tools[0].key)), "Treasurer");
  await page.click("#nextT");
  const chips = page.getByRole("group", { name: /Already used in your list, for Mailchimp/ });
  await expect(chips.getByRole("button", { name: "Treasurer" })).toBeVisible();
  // By keyboard: from the text box, Tab reaches the button, and Enter answers.
  const key = await page.evaluate(() => state.tools[1].key);
  await page.focus("#owner-" + key);
  await page.keyboard.press("Tab");
  await expect(chips.getByRole("button", { name: "Treasurer" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#owner-" + key)).toHaveValue("Treasurer");
  expect(await page.evaluate(() => state.tools[1].owner)).toBe("Treasurer");
  await expect(page.locator("#askStatus")).toContainText("Responsible: Treasurer.");
  // Written as first typed, once each.
  await page.click("#nextT");
  await expect(page.locator(".rolechips .rchip")).toHaveText(["Treasurer"]);
  // The grid offers them as the box's suggestions.
  await page.evaluate(() => { state.grid = true; render(); });
  await expect(page.locator("#roleList option")).toHaveCount(1);
  expect(await page.locator("#roleList option").first().getAttribute("value")).toBe("Treasurer");
  // A sole trader is offered "Me" from the start.
  await ownList(page, [{ lib: "xero" }], "sole");
  await toTool(page, 0);
  await page.getByRole("button", { name: "Me", exact: true }).click();
  expect(await page.evaluate(() => state.tools[0].owner)).toBe("Me");
  expect(errors).toEqual([]);
});

test("phase 6 (role chips): in the example, a role button is stopped like typing, and nothing changes", async ({ page }) => {
  await fresh(page);
  await page.evaluate(() => { state = example(); state.step = 3; state.cur = 3; render(); });
  const before = await page.evaluate(() => state.tools[3].owner);
  await page.locator(".rolechips .rchip").first().click();
  await expect(page.locator("#exampleEdit")).toBeVisible();
  expect(await page.evaluate(() => state.tools[3].owner)).toBe(before);
});
