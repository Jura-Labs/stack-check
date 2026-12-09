// 9 Dec, Paul's test of 3.8.0 (W48-19). With two tools and nothing to do, What to do "looks like the table from step 2":
// three empty kinds of action, "All 2 of your tools are working well" above two Check lights, and a grid of turned
// column heads. And with no tool fully answered, "See what to do now" led to a page of empty results.
const { test, expect } = require("@playwright/test");
const { fresh, watchErrors, kindsAgree } = require("./helpers");

// The repro: every question answered with its first option.
const FIRST = { owner: "Office manager", account: "Organisation", admins: "Two or more", depend: "Critical", data: "None", signin: "Yes", recovery: "Yes", copy: "Yes", value: "Green", fits: "Yes" };
// Nothing that shows Check (as v31's OK set, with Xero and Canva).
const OK = { owner: "Office manager", account: "Organisation", admins: "Two or more", data: "Personal", signin: "Yes", recovery: "Yes", depend: "Important", terms: "Yes", where: "UK, EU or EEA", copy: "Yes", exp: "Yes", value: "Green" };

async function own(page, org, tools, a) {
  await fresh(page);
  await page.evaluate(([org, tools, a]) => {
    state = blank(); state.mode = "own"; state.org = org; state.loc = "UK"; state.home = "GB"; state.ccy = "GBP";
    state.tools = tools.map((l) => Object.assign(fromLib(BYID[l]), a));
    state.cur = 0; go(4);
  }, [org, tools, a]);
}
const lead = (page) => page.locator("section.todo p.lead");
const EMPTY = (who) => `Nothing to fix now, nothing for ${who} to decide, and nothing planned for this year.`;

test("nothing to do: one line instead of three empty kinds of action, in the trustees' words", async ({ page }) => {
  const errors = watchErrors(page);
  await own(page, "nonprofit", ["xero", "canva"], FIRST);
  await expect(page.locator("#planEmpty")).toHaveText(EMPTY("your trustees"));
  await expect(page.locator("section.todo .plan, section.todo .todogroup, section.todo p.nonyet")).toHaveCount(0);
  await expect(page.locator("#verdict")).toHaveCount(0);
  // The plan, the tiles and the summary still agree (the summary keeps its own "Nothing" and "None" lines).
  await kindsAgree(page, "nothing to do");
  expect(errors).toEqual([]);
});

test("with one action or more, the three kinds all show, None yet where a kind has none, and no one line", async ({ page }) => {
  await own(page, "nonprofit", ["xero", "canva"], Object.assign({}, FIRST, { owner: "", data: "Personal" }));
  await expect(page.locator("section.todo .plan .todogroup")).toHaveCount(3);
  await expect(page.locator("section.todo .todogroup.empty p.nonyet").first()).toHaveText("None yet");
  await expect(page.locator("#planEmpty")).toHaveCount(0);
});

test("the lead is honest: tools with nothing to do but Check lights are fine for now, with the checks named and Worth a look one click away", async ({ page }) => {
  await own(page, "nonprofit", ["xero", "canva"], FIRST);
  await expect(lead(page)).toHaveText("Both of your tools are fine for now. 4 checks are worth a look: Free to leave and Fits our values for Xero and Canva. See why, under Worth a look.");
  await expect(lead(page)).not.toContainText("working well");
  const link = lead(page).getByRole("link", { name: "See why, under Worth a look" });
  await expect(link).toHaveAttribute("href", "#worthLook");
  await link.click();
  await expect(page.locator("#worthLookH")).toBeFocused();
  await expect(page.locator("#worthLook")).toContainText("Xero:");
  // One tool on its own: no "for Xero" (it is the only one).
  await own(page, "nonprofit", ["xero"], FIRST);
  await expect(lead(page)).toHaveText("Your tool is fine for now. 2 checks are worth a look: Free to leave and Fits our values. See why, under Worth a look.");
});

test("two tools are Both, more are All N; with nothing to check they are working well", async ({ page }) => {
  await own(page, "nonprofit", ["xero", "canva"], OK);
  await expect(lead(page)).toHaveText("Both of your tools are working well. Look at this list again once a year.");
  await own(page, "nonprofit", ["xero", "canva", "slack"], OK);
  await expect(lead(page)).toHaveText("All 3 of your tools are working well. Look at this list again once a year.");
});

test("four tools or fewer: each tool is a block of five checks (shape, name, word) with what to do and Why; no grid", async ({ page }) => {
  const errors = watchErrors(page);
  await own(page, "nonprofit", ["xero", "canva", "slack", "zoom"], FIRST);
  const blocks = page.locator(".picture .tblocks .tblock");
  await expect(blocks).toHaveCount(4);
  await expect(page.locator(".lstrip")).toHaveCount(0);
  // The key is said once, above the blocks.
  await expect(page.locator("#stripKey")).toHaveCount(1);
  const xero = blocks.filter({ has: page.locator(":scope > :is(h3,h4)", { hasText: /^Xero$/ }) });
  await expect(xero.locator(".tact .when")).toHaveText("No action needed");
  await expect(xero.locator("ul.checks > li.chk")).toHaveCount(5);
  await expect(xero.locator("ul.checks .cname")).toHaveText(["Safe to use", "Someone in charge", "Free to leave", "Worth the cost", "Fits our values"]);
  // Never colour alone: each check has its shape and its word.
  for (const li of await xero.locator("ul.checks > li").all()) {
    await expect(li.locator("svg.mk5")).toHaveCount(1);
    await expect(li.locator(".cword")).toHaveText(/^(OK|Check|Problem|Not checked)/);
  }
  await expect(xero.locator("li.chk.warn .cname")).toHaveText(["Free to leave", "Fits our values"]);
  // Why opens the reasons, as the table's Why does.
  const why = xero.getByRole("button", { name: "Why for Xero" });
  await expect(why).toHaveAttribute("aria-expanded", "false");
  const box = xero.locator("p.hwhy");
  await expect(box).toBeHidden();
  await why.click();
  await expect(why).toHaveAttribute("aria-expanded", "true");
  await expect(box).toBeVisible();
  await expect(box).toContainText("You can only download some of the information.");
  // The Why target is the block's own (no id is used twice with the table's).
  expect(await page.evaluate(() => { const ids = [...document.querySelectorAll("[id]")].map((e) => e.id); return ids.filter((x, i) => ids.indexOf(x) !== i); })).toEqual([]);
  // The table below is unchanged.
  await expect(page.locator("table.health tr[data-hrow]")).toHaveCount(4);
  expect(errors).toEqual([]);
});

test("five tools or more: the grid of each tool's checks stays", async ({ page }) => {
  await own(page, "nonprofit", ["xero", "canva", "slack", "zoom", "mailchimp"], FIRST);
  await expect(page.locator(".lstrip li:not(.shead)")).toHaveCount(5);
  await expect(page.locator(".tblocks")).toHaveCount(0);
  await expect(page.locator("#stripKey")).toHaveCount(1);
});

test("a sole trader and a cultural organisation get their own words", async ({ page }) => {
  await own(page, "sole", ["xero", "canva"], OK);
  await expect(page.locator("#planEmpty")).toHaveText(EMPTY("you"));
  await expect(page.locator(".tblock").first().locator(".cname")).toHaveText(["Safe to use", "Not just me", "Free to leave", "Worth the cost", "Fits my values"]);
  await expect(page.locator("section.todo")).not.toContainText("trustees");
  await own(page, "sole", ["xero", "canva"], FIRST);
  await expect(lead(page)).toContainText("Fits my values");
  await expect(lead(page)).not.toContainText("Fits our values");
  await own(page, "cci", ["xero", "canva"], FIRST);
  await expect(page.locator("#planEmpty")).toHaveText(EMPTY("your board"));
  await expect(page.locator("section.todo")).not.toContainText("trustees");
});

test("See what to do now waits until one tool is fully answered, on the tool card and in question-first", async ({ page }) => {
  await fresh(page);
  await page.evaluate(() => {
    state = blank(); state.mode = "own"; state.org = "nonprofit"; state.loc = "UK"; state.home = "GB"; state.ccy = "GBP";
    state.tools = ["xero", "canva", "slack"].map((l) => fromLib(BYID[l]));
    state.cur = 0; go(3); state.allPage = false; state.grid = false; state.qmode = false; render();
  });
  // The tool card: hidden, and the primary Next button is there as before.
  await expect(page.locator("#toResults")).toBeHidden();
  await expect(page.locator("#nextT")).toBeVisible();
  const k = await page.evaluate(() => { Object.assign(state.tools[0], { owner: "Office manager", account: "Organisation", admins: "Two or more", depend: "Important", data: "Personal", signin: "Yes", value: "Green" }); render(); return state.tools[0].key; });
  await expect(page.locator("#toResults")).toBeHidden();
  // The answer that finishes the tool shows it at once, without a redraw.
  await page.click(`label[for="copy-${k}-0"]`);
  await expect(page.locator("#toResults")).toBeVisible();
  // Question-first: hidden with nothing finished, shown once one tool is.
  await page.evaluate(() => { state.tools[0].copy = ""; state.qmode = true; state.qf = "copy"; render(); });
  await expect(page.locator("#qfResults")).toBeHidden();
  await expect(page.locator("#qfNext")).toBeVisible();
  await page.locator(`input[name="copy-${k}"]`).first().evaluate((e) => e.click());
  await expect.poll(() => page.evaluate(() => scored(state.tools[0]))).toBe(true);
  await expect(page.locator("#qfResults")).toBeVisible();
});

test("with no tool fully answered, a phone that can share still offers nothing to share", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });
  const page = await context.newPage();
  await page.addInitScript(() => { navigator.share = () => Promise.resolve(); });
  await fresh(page);
  expect(await page.evaluate(() => matchMedia("(pointer:coarse)").matches && !!navigator.share)).toBe(true);
  await page.evaluate(() => {
    state = blank(); state.mode = "own"; state.org = "nonprofit"; state.loc = "UK"; state.home = "GB"; state.ccy = "GBP";
    state.tools = ["xero", "canva"].map((l) => fromLib(BYID[l])); state.cur = 0; go(4);
  });
  await expect(page.locator("#shareTop")).toBeHidden();
  await expect(page.locator("#shareNote")).toBeHidden();
  // Once a tool is answered, Share is offered as before.
  await page.evaluate(() => { Object.assign(state.tools[0], { owner: "Office manager", account: "Organisation", admins: "Two or more", depend: "Important", data: "Personal", signin: "Yes", copy: "Yes", value: "Green" }); render(); });
  await expect(page.locator("#shareTop")).toBeVisible();
  await context.close();
});

test("What to do with no tool fully answered: one line with Answer them, and nothing that looks like results", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await page.evaluate(() => {
    state = blank(); state.mode = "own"; state.org = "nonprofit"; state.loc = "UK"; state.home = "GB"; state.ccy = "GBP";
    state.tools = ["xero", "canva"].map((l) => fromLib(BYID[l])); state.tools[0].signin = "Yes"; state.foldDetail = true;
    state.cur = 0; go(4);
  });
  await expect(page.locator("#todoH")).toBeFocused();
  const line = page.locator("section.todo #notYet");
  await expect(line).toHaveText("Xero and Canva are still to do. Answer the questions for at least one tool to see what to do.Answer them");
  await expect(line).toHaveAttribute("role", "status");
  await expect(line.locator("#finish")).toHaveClass(/primary/);
  // Nothing else in What to do, and the rest is hidden: no tiles, no empty tables, no detail fold, no Print.
  await expect(page.locator("section.todo > :visible")).toHaveCount(2);
  await expect(page.locator("details.detail")).toBeHidden();
  await expect(page.locator("details.detail")).not.toHaveAttribute("open", "");
  for (const sel of [".tiles", "table.health", "table.reg", "#printDecide", "#comeBack", ".picture", "#planEmpty", "section.todo p.lead"]) await expect(page.locator(sel), sel).toBeHidden();
  // What is on screen (the hidden fold is in the page only for its controls).
  const shown = await page.locator("#view").innerText();
  for (const x of ["Nothing needs attention", "Tools checked", "No tools are answered yet", "Come back to it", "Copy summary"]) expect(shown, x).not.toContain(x);
  // The fold's own open state is kept for when there are results.
  expect(await page.evaluate(() => state.foldDetail)).toBe(true);
  await page.click("#finish");
  await expect.poll(() => page.evaluate(() => [state.step, state.cur])).toEqual([3, 0]);
  expect(errors).toEqual([]);
});
