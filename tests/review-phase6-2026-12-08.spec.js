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
