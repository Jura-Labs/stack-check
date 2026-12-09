// Supplier-terms watch on the page (W48-19, Paul, 2 Dec 2026). assets/terms-watch.js is the monthly machine read
// of the suppliers' pages behind the library. The facts panel says when the pages were last read, beside the date
// the facts were checked; What to do lists recent changes for the person's own checked tools; the copied summary
// gets one line only when there are changes. A missing file or a tool with no entry shows nothing.
const path = require("node:path");
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { fresh, step, useTheme } = require("./helpers");

const ANALYTICS = "analytics.juralabs.org";
const SHOTS = process.env.TW_SHOTS; // a folder: screenshots of the new section are saved there when set

// Dates relative to today, so "the last three months" stays true whenever the tests run.
function daysAgo(n) { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); }
function longDate(d) { const M = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]; const p = d.split("-"); return Number(p[2]) + " " + M[Number(p[1]) - 1] + " " + p[0]; }
const RECENT = daysAgo(10), OLD = daysAgo(150);
const HOSTILE = '<img src=x onerror="window.__pwned=1">"quoted" & <b>bold</b>';
const LONG = "Test" + "x".repeat(120);
const RUN = "2026-12-02";

// A made-up file for the example's tools. The notes are test notes, not real changes (no allegations: README rules).
// Canva is left out (a tool with no entry); Dropbox was last read before the run (a page gone or not read).
function stub(changed) {
  const tools = {};
  for (const id of ["microsoft-365", "mailchimp", "zoom", "dropbox", "plausible-analytics"]) tools[id] = { checked: RUN, changed: [] };
  tools.dropbox.checked = "2026-11-03";
  Object.assign(tools, changed || {});
  return "var TERMS_WATCH=" + JSON.stringify({ run: RUN, tools }) + ";";
}
const stubbed = () => stub({
  mailchimp: { checked: RUN, changed: [{ date: OLD, theme: "price", note: "Test note: an old change, no longer recent." },
    { date: RECENT, theme: "ai", note: "Test note, not a real change. " + LONG }] },
  zoom: { checked: RUN, changed: [{ date: RECENT, theme: "location", note: HOSTILE }] },
});
// For the screenshots: readable notes, plainly made up.
const clean = () => stub({
  mailchimp: { checked: RUN, changed: [{ date: RECENT, theme: "ai", note: "Example note for this screenshot: what changed, and which fact to look at again." }] },
  zoom: { checked: RUN, changed: [{ date: RECENT, theme: "price", note: "Example note for this screenshot, not a real change." }] },
});
async function serve(page, body) {
  await page.route("**/assets/terms-watch.js*", (r) => body == null ? r.fulfill({ status: 404, body: "" }) : r.fulfill({ contentType: "application/javascript", body }));
}
// The facts panel of one example tool, in step 2, opened.
async function facts(page, lib) {
  await step(page, 2);
  await page.evaluate((lib) => { state.cur = state.tools.findIndex((t) => t.lib === lib); render(); }, lib);
  await page.locator("details.moredetail > summary").first().click();
  await page.locator("details.moredetail details.facts > summary").first().click();
  return page.locator("details.moredetail details.facts").first();
}

// The real file: it loads from this site, and nothing goes to a new host. Its contents change every month, so they
// are not pinned here.
test("the real file loads from this site, with no new request host", async ({ page, baseURL }) => {
  const hosts = new Set(), errors = [];
  page.on("request", (r) => hosts.add(new URL(r.url()).host));
  page.on("pageerror", (e) => errors.push(e.message));
  const loaded = page.waitForResponse((r) => /\/assets\/terms-watch\.js\?v=/.test(r.url()));
  await fresh(page);
  const res = await loaded;
  expect(res.status()).toBe(200);
  expect(new URL(res.url()).host).toBe(new URL(baseURL).host);
  expect(await page.evaluate(() => TERMS_WATCH.run)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  await step(page, 3);
  await expect(page.locator("#twH")).toHaveText("Your suppliers' terms");
  await facts(page, "microsoft-365");
  expect([...hosts].filter((h) => h !== new URL(baseURL).host && h !== ANALYTICS)).toEqual([]);
  expect(errors).toEqual([]);
});

test("no changes: the section says so, and the facts panel shows both dates", async ({ page }) => {
  await serve(page, stub());
  await fresh(page);
  await step(page, 3);
  await expect(page.locator(".twsec p")).toHaveText(`No changes recorded to your tools' terms since ${longDate(RUN)}. We read suppliers' pages every month.`);
  // Straight after What to do (after the plan and Copy summary), before How each tool is doing, and not a new h2, so
  // the order of the page's sections is unchanged. Outside section.todo, so a long list of changes does not count
  // against What to do's two and a half screens (tests/layout.spec.js).
  expect(await page.evaluate(() => document.querySelector("section.todo").nextElementSibling.classList.contains("twsec"))).toBe(true);
  // 9 Dec fix round (W48-19, a11y M1): it is read as an h2 now (no level is skipped), but it was written as an h3.
  expect(await page.locator('#view h2#twH:not([data-was="3"])').count()).toBe(0);
  expect(await page.evaluate(() => !!(document.getElementById("copyBoardTop").compareDocumentPosition(document.getElementById("twH")) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  expect(await page.evaluate(() => board())).not.toContain("Changes to the terms");
  const f = await facts(page, "microsoft-365");
  await expect(f).toContainText(/Facts checked: \d+ \w+ \d{4}\./);
  await expect(f).toContainText(`Supplier's pages last read: ${longDate(RUN)}.`);
  await expect(f).not.toContainText("Recent changes to its terms");
  // A page not read at the last run: no read date shown (that is for the library review).
  const d = await facts(page, "dropbox");
  await expect(d).toContainText("Facts checked:");
  await expect(d).not.toContainText("pages last read");
});

test("none of the person's tools is watched: no section", async ({ page }) => {
  await serve(page, "var TERMS_WATCH=" + JSON.stringify({ run: RUN, tools: { "not-in-the-example": { checked: RUN, changed: [] } } }) + ";");
  await fresh(page);
  await step(page, 3);
  await expect(page.locator("#todoH")).toBeVisible();
  expect(await page.locator(".twsec").count()).toBe(0);
});

test("recent changes show in What to do, the facts panel and the summary, escaped", async ({ page }) => {
  await serve(page, stubbed());
  await fresh(page);
  await step(page, 3);
  const sec = page.locator(".twsec");
  await expect(sec).toContainText("Changes to the terms of your tools in the last three months:");
  await expect(sec).toContainText(`Mailchimp, ${longDate(RECENT)}, AI training: Test note, not a real change.`);
  await expect(sec).toContainText(`Zoom Pro, ${longDate(RECENT)}, Where data is kept: ${HOSTILE}`);
  await expect(sec).not.toContainText("an old change");
  await expect(sec).not.toContainText("No changes recorded");
  // The hostile note is text, not markup.
  expect(await sec.locator("img, li b b, li > b + b").count()).toBe(0);
  expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
  // One line in the copied summary, starting with words, never with a note or a name.
  const b = await page.evaluate(() => board());
  const lines = b.split("\n").filter((l) => l.includes("Changes to the terms"));
  expect(lines.length).toBe(1);
  expect(lines[0]).toMatch(/^Changes to the terms of our tools in the last three months: /);
  expect(lines[0]).toContain("Zoom Pro, " + longDate(RECENT) + ", Where data is kept: " + HOSTILE);
  expect(lines[0]).not.toContain("an old change");
  // A sole trader's summary says "my".
  expect(await page.evaluate(() => { state.org = "sole"; return board(); })).toContain("Changes to the terms of my tools in the last three months: ");
  await page.evaluate(() => { state.org = "nonprofit"; });
  // The facts panel of Zoom lists the change; Canva, with no entry, shows no read date and no error.
  const z = await facts(page, "zoom");
  await expect(z).toContainText("Recent changes to its terms:");
  await expect(z.locator(".twchg li")).toHaveText(`${longDate(RECENT)}, Where data is kept: ${HOSTILE}`);
  expect(await z.locator(".twchg img").count()).toBe(0);
  const c = await facts(page, "canva");
  await expect(c).toContainText("Facts checked:");
  await expect(c).not.toContainText("Supplier's pages last read");
});

test("no file: no error, no section, no read date", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await serve(page, null);
  await fresh(page);
  expect(await page.evaluate(() => typeof TERMS_WATCH)).toBe("undefined");
  await step(page, 3);
  await expect(page.locator("#todoH")).toBeVisible();
  expect(await page.locator("#twH, .twsec").count()).toBe(0);
  expect(await page.evaluate(() => board())).not.toContain("Changes to the terms");
  const f = await facts(page, "microsoft-365");
  await expect(f).toContainText("Facts checked:");
  await expect(f).not.toContainText("pages last read");
  // A malformed file is the same as none.
  expect(await page.evaluate(() => { window.TERMS_WATCH = { run: "soon", tools: { zoom: { checked: 5, changed: "x" } } }; return twSection() + twFacts("zoom"); })).not.toMatch(/twsec|last read|Recent changes/);
  expect(errors).toEqual([]);
});

test("How this works explains the monthly read", async ({ page }) => {
  await fresh(page);
  await page.click("#footHow");
  await expect(page.locator("#hwH")).toBeVisible();
  const p = page.locator("#view li", { hasText: "Every month we read the suppliers' own pages" });
  await expect(p).toContainText("not a new check of the facts");
  await expect(p).toContainText("your browser compares it with your tools");
  await expect(p).toContainText("not a judgement of the supplier");
});

for (const scheme of ["light", "dark"]) {
  test(`axe on the new section and the facts lines, ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await serve(page, stubbed());
    await fresh(page);
    await useTheme(page, scheme); // the page's own switch: the light run is light (fix round, 8 Dec 2026)
    await step(page, 3);
    await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), scheme); // dark is the default (theme.js)
    const r = await new AxeBuilder({ page }).include(".twsec").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(r.violations.map((v) => `${v.impact} ${v.id}`)).toEqual([]);
    await facts(page, "zoom");
    const f = await new AxeBuilder({ page }).include(".twfacts").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(f.violations.map((v) => `${v.impact} ${v.id}`)).toEqual([]);
  });
}

for (const width of [1280, 390]) {
  test(`no sideways scroll at ${width}px, with a long note`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await serve(page, stubbed());
    await fresh(page);
    await step(page, 3);
    const sec = page.locator(".twsec");
    await sec.scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    const f = await facts(page, "zoom");
    await f.locator(".twfacts").scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
}

test("screenshots of the new section and facts lines, default (dark) theme", async ({ page }) => {
  test.skip(!SHOTS, "only when TW_SHOTS is set");
  for (const [name, body] of [["changes", clean()], ["no-changes", stub()]]) {
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await serve(page, body);
      await fresh(page);
      await step(page, 3);
      await page.locator(".twsec").screenshot({ path: path.join(SHOTS, `section-${name}-${width}.png`) });
      if (name === "changes") await (await facts(page, "zoom")).locator(".twfacts").screenshot({ path: path.join(SHOTS, `facts-${width}.png`) });
      await page.unroute("**/assets/terms-watch.js*");
    }
  }
});
