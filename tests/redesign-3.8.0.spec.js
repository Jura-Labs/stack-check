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
  // 9 Dec fix round (W48-19, walk-through item 4): the strip shows only checks that changed and have a value, as "is now";
  // the status line (screen readers) says its own sentence once, as before.
  await expect(page.locator("#soFarText")).toContainText("is now");
  await expect(page.locator("#soFarText")).not.toContainText("now shows");
  await expect(page.locator("#soFarText")).not.toContainText("Not checked");
  await expect(page.locator("#askStatus")).toContainText("now shows");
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
    await page.click(`label[for="signin-${k}-1"]`); // 9 Dec fix round (W48-19): an answer that gives a check a value shows the strip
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
  await expect(page.locator("#allToolsL")).toHaveText("All 3 tools, 0 answered");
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
    await page.click(`label[for="signin-${k}-1"]`); // 9 Dec fix round (W48-19): an answer that gives a check a value shows the strip
    await expect(page.locator("#soFar")).toBeVisible();
    const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(summary(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical"))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
}

// ---------- Item 9: the start screen ----------
test("item 9: the start screen: the slogan, two sentences and the buttons on a phone's first screen; no step bar; set-up folded", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await fresh(page, { folded: true });
  await expect(page.locator("#startH")).toHaveText("Stay in command of your technology");
  await expect(page.locator("nav.steps")).toBeHidden();
  for (const id of ["#startNew", "#seeExample"]) {
    const box = await page.locator(id).boundingBox();
    expect(box.y + box.height, id).toBeLessThanOrEqual(667);
  }
  await expect(page.locator('details[data-fold1="setup"]')).not.toHaveAttribute("open", "");
  await expect(page.getByRole("group", { name: "Who is this for?" })).toBeHidden();
  // Changing where you are based redraws the page: the fold stays open and focus stays on the choice.
  await page.locator('details[data-fold1="setup"] > summary').click();
  await page.click('label[for="loc-1"]');
  await expect(page.locator('details[data-fold1="setup"]')).toHaveAttribute("open", "");
  await expect(page.locator("#setFor")).toContainText("Europe");
  // The country list starts with "not stated" (Ireland had been first, so it looked chosen); the stored value is as before.
  const opts = await page.locator("#home option").allTextContents();
  expect(opts[0]).toBe("EU or EEA, country not stated");
  expect(opts.slice(1)).toEqual([...opts.slice(1)].sort((a, b) => a.localeCompare(b, "en-GB")));
  expect(await page.evaluate(() => [state.home, document.getElementById("home").value])).toEqual(["EU", "EU"]);
  await page.selectOption("#home", "DK");
  expect(await page.evaluate(() => [state.home, state.ccy])).toEqual(["DK", "DKK"]);
});

// ---------- Item 11: one h1 a screen, the page title fixed ----------
test("item 11: every screen has one h1, its own heading; the header has no h1; the page title does not follow the heading", async ({ page }) => {
  await fresh(page);
  for (const [n, title] of [[1, "Step 1 of 3, Your tools: Technology Check"], [2, "Step 2 of 3, The questions: Technology Check"], [3, "Step 3 of 3, What to do: Technology Check"]]) {
    await page.evaluate((m) => go(m), { 1: 2, 2: 3, 3: 4 }[n]);
    expect(await page.locator("h1").count(), `step ${n}`).toBe(1);
    expect(await page.locator("header h1").count()).toBe(0);
    await expect(page).toHaveTitle(title);
  }
});

// ---------- Item 12: the footer ----------
test("item 12: the footer is one sentence and links; the analytics links are as they were; the moved text is whole in How this works", async ({ page }) => {
  await fresh(page);
  const html = await page.locator("footer").innerHTML();
  for (const a of [
    '<a href="downloads/stay-in-command-register-v2.5.xlsx" download="" data-umami-event="register-download" data-umami-event-format="xlsx" data-umami-event-place="footer">Excel (.xlsx, 95 KB)</a>',
    '<a href="downloads/stay-in-command-register-v2.5.ods" download="" data-umami-event="register-download" data-umami-event-format="ods" data-umami-event-place="footer">LibreOffice (.ods, 110 KB)</a>',
    '<a href="https://juralabs.org/updates/stay-in-command-of-your-technology" data-umami-event="guide-visit" data-umami-event-place="footer">The guide</a>',
  ]) expect(html).toContain(a);
  await expect(page.locator("footer > p")).toContainText("a Community Interest Company registered in the UK. This is general guidance, not legal advice."); // 9 Dec fix round (W48-19, walk-through item 7)
  await expect(page.locator("footer > p")).not.toContainText("Stay in command register:");
  await page.click("#footLicence");
  await expect(page.locator("#hwLicence")).toBeFocused();
  const text = await page.locator("#view").innerText();
  for (const s of [
    "© 2026 Jura Labs CIC. The questions, scoring rules and text are licensed under Creative Commons Attribution 4.0 (CC BY 4.0). Share and adapt them as long as you credit Jura Labs. Suggested credit: \"Based on the Stay in command register by Jura Labs (juralabs.org), CC BY 4.0.\"",
    "Pre-filled facts about each tool come from the suppliers' own pages, checked between 29 September and 2 December 2026. Each tool shows its own date.",
    "Source code (MIT).",
    "Jura Labs is a public-interest technology lab. We challenge technological dependency and build alternatives. We make open tools and provide independent advice to help people and organisations understand the technology they rely on, retain control of their data and make their own decisions." /* 9 Dec brand round (W48-19): the approved public story, word for word */,
    "A Community Interest Company registered in the UK.",
  ]) expect(text.replace(/\s*\(opens in a new tab\)\s*/g, "").replace(/\s+/g, " ")).toContain(s);
});

// ---------- Item 14: an empty What to do ----------
test("item 14: with nothing answered, What to do says one thing and offers one filled button; nothing to copy", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "mailchimp" }, { lib: "zoom" }]);
  await page.evaluate(() => go(4));
  await expect(page.locator("#notYet")).toContainText("Answer the questions for at least one tool to see what to do."); // 9 Dec, Paul's test of 3.8.0 (W48-19): one line, the banner
  await expect(page.locator("section.todo p.lead")).toHaveCount(0);
  await expect(page.locator("#view .btn.primary:visible")).toHaveCount(1);
  await expect(page.locator("#finish")).toHaveClass(/primary/);
  await expect(page.locator("#copyBoardTop")).toBeHidden();
  await expect(page.locator("#previewTop")).toBeHidden();
});

// ---------- Item 10: the results' top ----------
test("item 10: What to do leads with what is fine, then the verdict and Start with this, before the plan; the checks' drawing follows it", async ({ page }) => {
  await fresh(page);
  await page.evaluate(() => { state = example(); go(4); });
  await expect(page.locator("section.todo p.lead")).toHaveText("4 of your 9 tools are fine. 5 need attention.");
  const order = await page.evaluate(() => ["p.lead", "#verdict", "#firstStep", "p.planmeta", ".plan", ".picture"].map((s) => document.querySelector("section.todo " + s).getBoundingClientRect().top));
  expect([...order].sort((a, b) => a - b)).toEqual(order);
});

// ---------- Item 16: the all-tools grid is retired ----------
test("item 16: no way into the grid; a file and a browser list saved with the grid on open one tool at a time, answers whole", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await ownList(page, [{ lib: "mailchimp", a: { account: "Organisation", signin: "Yes" } }, { lib: "zoom" }]);
  await toTool(page, 0);
  await expect(page.locator("#toGrid")).toHaveCount(0);
  await expect(page.getByText("Answer all tools in one grid")).toHaveCount(0);
  // A saved file with a grid flag in it (files do not store the flag; one written by hand, or by a later version, might).
  const saved = await page.evaluate(() => { let t = ""; const d = window.downloadFile; window.downloadFile = (n, m, x) => { t = x; }; saveToFile(); window.downloadFile = d; return t; });
  const text = JSON.stringify(Object.assign(JSON.parse(saved), { grid: true, step: 3 }));
  const back = await page.evaluate((text) => { const s = stateFromFile(text); state = s; go(3); return [!!state.grid, !!document.getElementById("askH"), !!document.querySelector("table.grid"), state.tools.map((t) => [t.name, t.account, t.signin])]; }, text);
  expect(back).toEqual([false, true, false, [["Mailchimp", "Organisation", "Yes"], ["Zoom", "", ""]]]);
  // The list kept in this browser, with the grid on, opens the same way after a reload.
  await page.evaluate(() => { state.grid = true; state.step = 3; save(); });
  await page.reload();
  await page.waitForFunction(() => typeof render === "function" && !!document.querySelector("#view").children.length);
  await page.evaluate(() => { const s = ownSaved(); state = s; go(3); });
  await expect(page.locator("#askH")).toBeVisible();
  await expect(page.locator("table.grid")).toHaveCount(0);
  // How we work says "Back to the last tool", never "Back to the grid".
  await page.evaluate(() => { state.grid = true; toHowPage(); });
  await expect(page.locator("#howBack")).toHaveText("Back to the last tool");
  expect(errors).toEqual([]);
});

test("item 16 (forced colours): a chosen answer card looks different from the others, on a tool's page and in question-first", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await fresh(page);
  await ownList(page, [{ lib: "mailchimp", a: { account: "Organisation" } }, { lib: "zoom", a: { account: "Organisation" } }]);
  const k = (sel) => page.evaluate((sel) => { const e = document.querySelector(sel); const c = getComputedStyle(e); return [c.backgroundColor, c.borderTopWidth, c.borderTopStyle, c.outlineStyle].join("|"); }, sel);
  await toTool(page, 0);
  expect(await k(".bopt input:checked + span")).not.toBe(await k(".bopt input:not(:checked) + span"));
  await page.evaluate(() => { state.qmode = true; state.qf = "account"; render(); });
  expect(await k("#view .qftools input:checked + span")).not.toBe(await k("#view .qftools input:not(:checked) + span"));
});

for (const scheme of ["light", "dark"]) {
  test(`axe: the start screen as a first visit shows it (set-up folded), ${scheme}, 320px`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.emulateMedia({ colorScheme: scheme });
    await fresh(page, { folded: true });
    await useTheme(page, scheme);
    await expect(page.locator('details[data-fold1="setup"]')).not.toHaveAttribute("open", "");
    // "Change" is part of the fold's name (WCAG 2.5.3: the visible words are in the name).
    await expect(page.locator('details[data-fold1="setup"] > summary')).toHaveAccessibleName(/Set up for: A charity or non-profit, UK\. Not right\? Change this\./); // 9 Dec fix round (W48-19, walk-through item 1)
    const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(summary(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical"))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
}

test("item 7: with reduced motion the strip's changed shape does not animate; the count of tools answered can be seen", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await fresh(page);
  await ownList(page, [{ lib: "mailchimp" }, { lib: "zoom" }]);
  await toTool(page, 0);
  const k = await page.evaluate(() => state.tools[0].key);
  await page.click(`label[for="data-${k}-0"]`);
  await page.click(`label[for="signin-${k}-1"]`); // 9 Dec fix round (W48-19): an answer that gives a check a value shows the strip
  await expect(page.locator("#soFar .changed").first()).toBeAttached();
  const dur = await page.locator("#soFar .changed").first().evaluate((e) => getComputedStyle(e).animationDuration);
  expect(parseFloat(dur)).toBeLessThan(0.02);
  await expect(page.locator("#allToolsL")).toBeVisible();
  await expect(page.locator("#allToolsL")).toHaveText("All 2 tools, 0 answered");
});

test("item 7: at 320px with a long message the strip still leaves the focused answer in view", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await fresh(page);
  await ownList(page, [{ lib: "mailchimp" }, { lib: "zoom" }]);
  await toTool(page, 0);
  const k = await page.evaluate(() => state.tools[0].key);
  await page.click(`label[for="data-${k}-0"]`);
  await page.click(`label[for="signin-${k}-1"]`);
  // 9 Dec fix round (W48-19, a11y M2): the long message goes through the strip itself, which keeps room for its own height.
  await page.evaluate(() => { soFar(liveVals(state.tools[0]), null, "Safe to use is now Problem. Someone in charge is now Check. Free to leave is now Check. Worth the cost is now OK. Fits our values is now Check."); });
  const stripH = await page.locator("#soFar").evaluate((e) => e.getBoundingClientRect().height);
  const pad = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom));
  expect(stripH + 8, `strip ${stripH}px, room ${pad}px`).toBeLessThanOrEqual(pad);
});
