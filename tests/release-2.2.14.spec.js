// 2.2.14 (W44-15, 3 Nov 2026): large text (#32, #33, #34) and Clear everything with two tabs open (#21).
// Text size is set on the root element, the same way as tests/step-bar.spec.js.
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { fresh, step, stubAnalytics, watchErrors, openDetail } = require("./helpers");

async function textSize(page, size) {
  await page.evaluate((s) => { document.documentElement.style.fontSize = s; }, size);
  await page.waitForTimeout(50); // let the step bar's size observer run
}

// What sticks out past the right edge of the page inside a region.
function outside(page, sel) {
  return page.evaluate((sel) => [...document.querySelectorAll(sel + " *")]
    .filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.right > innerWidth + 1; })
    .map((e) => e.tagName + "." + (typeof e.className === "string" ? e.className : "")), sel);
}

test("#32: the header and the step bar stay inside the page at 300% and 400% text", async ({ page }) => {
  for (const [w, h] of [[320, 640], [640, 800], [1280, 800]]) {
    await page.setViewportSize({ width: w, height: h });
    await fresh(page);
    for (const s of [0, 1, 3]) {
      if (s) await step(page, s);
      for (const size of ["300%", "400%"]) {
        await textSize(page, size);
        expect(await outside(page, "header.top"), `${w}px step ${s} text ${size}: header`).toEqual([]);
        expect(await outside(page, "nav.steps"), `${w}px step ${s} text ${size}: step bar`).toEqual([]);
      }
      await textSize(page, "");
    }
  }
});

test("#32: above phone width the steps are one row of four, two rows of two, or one a row, never three and one", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await fresh(page);
  await step(page, 1);
  const rows = () => page.evaluate(() => { const by = {}; for (const l of document.querySelectorAll("nav.steps li")) { const t = Math.round(l.getBoundingClientRect().top); by[t] = (by[t] || 0) + 1; } return Object.values(by).join("+"); });
  // 3.0: three steps, so one row of three or one a row, never two and one.
  expect(await rows(), "1280px, normal text").toBe("3");
  for (const w of [561, 640, 700, 761, 768, 820, 900, 1024, 1280]) {
    await page.setViewportSize({ width: w, height: 800 });
    for (const size of ["", "125%", "150%", "200%"]) {
      await textSize(page, size);
      expect(["3", "1+1+1"], `${w}px text ${size || "100%"}`).toContain(await rows());
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    }
  }
});

test("#33: the decision and date fields on step 3 pass target size at 200% text", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await fresh(page);
  await step(page, 3);
  await openDetail(page); // 3.1: the register is inside the detail fold
  await textSize(page, "200%");
  // Every row of the register, each scrolled into view in turn.
  // 3.3: the glance tables also have class "reg"; the register is the one in the detail fold.
  const n = await page.locator("details.detail table.reg tbody tr").count();
  for (let i = 0; i < n; i++) {
    await page.locator("details.detail table.reg tbody tr").nth(i).scrollIntoViewIfNeeded();
    const r = await new AxeBuilder({ page }).include("details.detail table.reg tbody tr:nth-child(" + (i + 1) + ")").withRules(["target-size"]).analyze();
    expect(r.violations.flatMap((v) => v.nodes.map((n) => n.target.join(" "))), `row ${i + 1}`).toEqual([]);
  }
});

test("#33: at normal text the decision select is wide enough for its longest choice", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await fresh(page);
  await step(page, 3);
  await openDetail(page); // 3.1: the register is inside the detail fold
  // At 200% text the closed select still cuts off "Reduce dependency" in a four-column table
  // at 1280px; it was 31px wide before 2.2.14. Open, the choices show in full.
  for (const size of [""]) {
    await textSize(page, size);
    const r = await page.evaluate(() => [...document.querySelectorAll("details.detail table.reg select")].map((s) => {
      const c = document.createElement("canvas").getContext("2d"); const cs = getComputedStyle(s); c.font = cs.font;
      const text = Math.max(...[...s.options].map((o) => c.measureText(o.text).width));
      return { have: s.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), need: text + 20 }; // 20px for the arrow
    }));
    for (const x of r) expect(x.have, `text ${size || "100%"}`).toBeGreaterThanOrEqual(x.need);
  }
});

test("#34: the step 3 priority list does not scroll sideways at 320px with text at 200%", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await fresh(page);
  await step(page, 3);
  await textSize(page, "200%");
  // 3.1: the one-screen list first, then the cards inside the opened detail fold.
  expect(await outside(page, "section.todo")).toEqual([]);
  await openDetail(page);
  expect(await page.locator("ol.prio > li").first().isVisible()).toBe(true);
  expect(await outside(page, "ol.prio")).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

// 9 Dec, Paul's test of 3.8.0 (W48-19): with four tools or fewer, each tool's checks are a block; at 320px with text at
// 200% the longest word ("Check (filled in, not confirmed)") wraps under the check's name, and nothing scrolls sideways.
test("3.8.0: the per-tool check blocks do not scroll sideways at 320px with text at 200%", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await fresh(page);
  await page.evaluate(() => {
    state = blank(); state.mode = "own"; state.org = "nonprofit"; state.loc = "UK"; state.home = "GB"; state.ccy = "GBP";
    state.tools = ["xero", "canva"].map((l) => Object.assign(fromLib(BYID[l]), { owner: "Office manager", account: "Organisation", admins: "Two or more", depend: "Critical", data: "None", signin: "Yes", recovery: "Yes", copy: "Yes", value: "Green", fits: "Yes" }));
    state.cur = 0; go(4);
  });
  await expect(page.locator(".tblocks .tblock")).toHaveCount(2);
  for (const size of ["", "200%"]) {
    await textSize(page, size);
    expect(await outside(page, "section.todo"), `text ${size || "100%"}`).toEqual([]);
    expect(await outside(page, ".tblocks"), `text ${size || "100%"}`).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `text ${size || "100%"}`).toBeLessThanOrEqual(0);
    // Each check's name is never broken mid-word.
    const broken = await page.$$eval(".tblock .cname", (ns) => ns.filter((n) => { const r = document.createRange(); r.selectNodeContents(n); const lines = new Set([...r.getClientRects()].map((x) => Math.round(x.top))); return n.textContent.split(" ").length < lines.size; }).map((n) => n.textContent));
    expect(broken, `text ${size || "100%"}`).toEqual([]);
  }
  // A long name with no space in it, as a person may type, wraps in What to do (the block's heading, Worth a look).
  await page.evaluate(() => { state.tools[1].name = "Kommunikationsafdelingensbilledbehandling"; render(); });
  for (const size of ["", "200%"]) {
    await textSize(page, size);
    expect(await outside(page, "section.todo"), `long name, text ${size || "100%"}`).toEqual([]);
  }
});

test("#21: Clear everything in one tab is not undone by a second open tab", async ({ page, context }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await page.evaluate(() => { state.mode = "own"; state.tools[0].owner = "Finance lead"; render(); });
  await step(page, 3);
  expect(await page.evaluate(() => localStorage.getItem("stackcheck.v5"))).toContain("Finance lead");

  // A second tab, in the same browser, carries on with the same list.
  const other = await context.newPage();
  const otherErrors = watchErrors(other);
  await stubAnalytics(other);
  await other.goto("/index.html");
  await other.waitForFunction(() => typeof render === "function" && !!document.querySelector("#view").children.length);
  await other.click("#carryOn");
  await expect.poll(() => other.evaluate(() => state.step)).toBe(4); // 3.0: the results are state.step 4
  expect(await other.evaluate(() => state.tools.length)).toBeGreaterThan(0);

  // Clear everything in the first tab.
  await page.click("#clearAll");
  await page.click("#clearYes");
  await expect.poll(() => page.evaluate(() => state.step)).toBe(2); // 3.5 r3 (F17): Clear and start lands on step 1

  // The second tab drops its copy and shows the start screen, with no list to carry on.
  await expect.poll(() => other.evaluate(() => state.step)).toBe(0);
  expect(await other.evaluate(() => JSON.stringify(state))).not.toContain("Finance lead");
  await expect(other.locator("#carryOn")).toHaveCount(0);
  // It says why, in a status line, and focus is on the start screen's heading.
  await expect(other.locator("#fileStatus")).toHaveText("Your list was cleared or replaced in another tab.");
  await expect(other.locator("#fileStatus")).toHaveAttribute("role", "status");
  expect(await other.evaluate(() => document.activeElement.tagName + " " + document.activeElement.textContent)).toMatch(/^H1 /); // 9 Dec design review (W48-19, item 11): each screen's heading is its h1

  // Moving around in the second tab writes nothing old back.
  await other.click("#startNew");
  await expect.poll(() => other.evaluate(() => state.step)).toBe(2); // 3.1: Start your own opens the list of tools
  await other.click("#nav3");
  expect(await page.evaluate(() => localStorage.getItem("stackcheck.v5") || "")).not.toContain("Finance lead");

  // The tab that cleared was not sent back to the start screen by the other one.
  expect(await page.evaluate(() => [state.step, state.tools.length])).toEqual([2, 0]); // 3.5 r3 (F17): the tab that cleared stays on its new empty list
  expect(errors).toEqual([]);
  expect(otherErrors).toEqual([]);
});

test("#21: an edit to the same list in another tab does not reset this tab; a different list does", async ({ page, context }) => {
  await fresh(page);
  await page.evaluate(() => { state.mode = "own"; render(); });
  await step(page, 2);
  const other = await context.newPage();
  await stubAnalytics(other);
  await other.goto("/index.html");
  await other.waitForFunction(() => typeof render === "function" && !!document.querySelector("#view").children.length);
  await other.click("#carryOn");
  // 3.0: the questions are state.step 3.
  await expect.poll(() => other.evaluate(() => state.step)).toBe(3);

  // An edit in the first tab, and Carry on in the second, leave both where they are.
  await page.evaluate(() => { state.tools[0].owner = "Office manager 2"; save(); });
  await other.waitForTimeout(200);
  expect(await other.evaluate(() => state.step)).toBe(3);
  expect(await page.evaluate(() => state.step)).toBe(3);

  // A different list saved in the first tab: the second shows the start screen, and Carry on brings it.
  await page.evaluate(() => { state.tools = state.tools.slice(0, 2); save(); });
  await expect.poll(() => other.evaluate(() => state.step)).toBe(0);
  await other.click("#carryOn");
  expect(await other.evaluate(() => state.tools.length)).toBe(2);
  // Carry on in the second tab saves the same list, so the first tab is not reset by it.
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => state.step)).toBe(3);
});

test("#21: Clear everything with no tools listed is not undone by a second tab (privacy check, PR #35)", async ({ page, context }) => {
  await fresh(page);
  await page.evaluate(() => { state = blank(); state.mode = "own"; state.org = "cci"; state.loc = "EU"; state.home = "DK"; state.ccy = "DKK"; render(); });
  await step(page, 3);
  expect(await page.evaluate(() => localStorage.getItem("stackcheck.v5"))).toContain("DKK");
  const other = await context.newPage();
  await stubAnalytics(other);
  await other.goto("/index.html");
  await other.waitForFunction(() => typeof render === "function" && !!document.querySelector("#view").children.length);
  await other.evaluate(() => { state = load(); go(4); }); // 3.0: the results are step 4
  expect(await other.evaluate(() => state.ccy)).toBe("DKK");

  await page.click("#clearAll");
  await page.click("#clearYes");
  await expect.poll(() => other.evaluate(() => state.step)).toBe(0);
  await other.click("#startNew");
  await other.click("#nav3");
  const saved = await page.evaluate(() => localStorage.getItem("stackcheck.v5") || "");
  for (const old of ['"cci"', '"DK"', "DKK"]) expect(saved).not.toContain(old);
});

test("#19: no unicode line break in a name or next step can start a line of Copy for owners, or get into a register cell", async ({ page }) => {
  await fresh(page);
  await page.evaluate(() => {
    window.__copied = [];
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: (t) => { window.__copied.push(t); return Promise.resolve(); } } });
    state.mode = "own";
    state.tools[0].owner = "A\u2028=1+1"; state.tools[1].owner = "B\u2029@X"; state.tools[2].owner = "C\v=2"; state.tools[3].owner = "D\f=3";
    state.tools[4].owner = "E\u0085-4"; state.tools[3].name = "N\u2028=HYPERLINK(1)"; state.tools[3].next = "Tidy\u2029=1+1";
    render();
  });
  await step(page, 3);
  await openDetail(page); // 3.1: Copy for owners is inside the detail fold
  await page.click("#copyOwners");
  await expect.poll(() => page.evaluate(() => window.__copied.length)).toBe(1);
  const text = await page.evaluate(() => window.__copied[0]);
  for (const line of text.split(/[\n\r\v\f\u0085\u2028\u2029]/)) expect(line === "" || /^(- |Owner: |Nobody yet|Your )/.test(line), JSON.stringify(line)).toBe(true);
  const cells = await page.evaluate(() => [...state.tools.slice(0, 5).map((t) => tsvCell(t.owner)), tsvCell(state.tools[3].name)]);
  for (const c of cells) expect(c).not.toMatch(/[\v\f\u0085\u2028\u2029]/);
});
