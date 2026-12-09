// 9 Dec brand round (W48-19): Technology Check against the Jura Labs brand book, as Paul decided it.
// Montserrat for headings, served from this site (font-src 'self', nothing else new in the CSP); terracotta on the start
// screen's h1 only, and on links (underline kept); pill buttons, 12px cards, 4px inputs; hairlines, not shadows; the
// tool card's section heads in sentence case; the favicon in #A04838; "Used for" in place of "Unlocks"; and, from Paul's
// thin-results test, the health table hidden when four tools or fewer are drawn as blocks.
const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const path = require("node:path");
const { fresh, watchErrors, useTheme, step } = require("./helpers");

const ROOT = path.join(__dirname, "..");
const FONT = "/assets/fonts/montserrat-latin-wght.woff2";
// The CSPs in full: the only change from 3.7.0 is font-src ('none' to 'self' in index.html; added to 404.html).
const CSP_INDEX = "default-src 'none'; script-src 'self' https://analytics.juralabs.org; style-src 'self'; img-src 'self'; connect-src https://analytics.juralabs.org; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; manifest-src 'self'";
const CSP_404 = "default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'";
const csp = (file) => fs.readFileSync(path.join(ROOT, file), "utf8").match(/http-equiv="Content-Security-Policy" content="([^"]*)"/)[1];

const OK = { owner: "Office manager", account: "Organisation", admins: "Two or more", data: "Personal", signin: "Yes", recovery: "Yes", depend: "Important", terms: "Yes", where: "UK, EU or EEA", copy: "Yes", exp: "Yes", value: "Green" };
async function own(page, tools) {
  await fresh(page);
  await page.evaluate(([tools, a]) => {
    state = blank(); state.mode = "own"; state.org = "nonprofit"; state.loc = "UK"; state.home = "GB"; state.ccy = "GBP";
    state.tools = tools.map((l) => Object.assign(fromLib(BYID[l]), a));
    state.cur = 0; go(4);
  }, [tools, OK]);
}
const rgb = (page, sel, prop) => page.locator(sel).first().evaluate((e, p) => getComputedStyle(e)[p], prop);

test("the CSP: font-src 'self' in both pages, and nothing else changed", () => {
  expect(csp("index.html")).toBe(CSP_INDEX);
  expect(csp("404.html")).toBe(CSP_404);
});

test("Montserrat is served from this site, licensed (OFL), and used for headings; the body keeps the system fonts", async ({ page, baseURL }) => {
  const errors = watchErrors(page);
  const fonts = [];
  page.on("request", (r) => { if (r.resourceType() === "font" || /\.(woff2?|ttf|otf)(\?|$)/.test(r.url())) fonts.push(r.url()); });
  await fresh(page, { folded: true });
  await page.evaluate(() => document.fonts.ready);
  const st = await page.evaluate(() => {
    const f = [...document.fonts].filter((x) => x.family.replace(/"/g, "") === "Montserrat");
    return { n: f.length, status: f.map((x) => x.status), display: f.map((x) => x.display), h1: getComputedStyle(document.querySelector("#startH")).fontFamily, body: getComputedStyle(document.body).fontFamily };
  });
  expect(st.n).toBe(1);
  expect(st.status).toEqual(["loaded"]);
  expect(st.display).toEqual(["swap"]);
  expect(st.h1).toMatch(/^"?Montserrat"?,/);
  expect(st.body).not.toMatch(/Montserrat/);
  expect(fonts).toEqual([new URL(FONT, baseURL).href]);
  expect(errors).toEqual([]);
  // The licence sits beside the file, and is the SIL Open Font License.
  expect(fs.readFileSync(path.join(ROOT, "assets/fonts/OFL.txt"), "utf8")).toContain("SIL OPEN FONT LICENSE Version 1.1");
  expect(fs.statSync(path.join(ROOT, FONT)).size).toBeLessThan(45000);
});

test("the 404 page loads the font under its own CSP, with no violation", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/404.html");
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => [...document.fonts].filter((x) => x.family.replace(/"/g, "") === "Montserrat").map((x) => x.status))).toEqual(["loaded"]);
  expect(errors.filter((e) => /Content Security Policy|font/i.test(e))).toEqual([]);
});

for (const scheme of ["light", "dark"]) {
  test(`terracotta on the start screen's h1 only; inner h1s stay charcoal; links are the accent and underlined (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await fresh(page, { folded: true });
    await useTheme(page, scheme);
    const accent = scheme === "light" ? "rgb(160, 72, 56)" : "rgb(232, 185, 168)";
    const ink = scheme === "light" ? "rgb(43, 45, 47)" : "rgb(241, 233, 210)";
    expect(await rgb(page, "#startH", "color")).toBe(accent);
    // Links: the footer's and the start screen's, the accent colour with the underline kept (WCAG 1.4.1).
    for (const sel of ["footer .flinks a", "#view .linklabel", "details.setup .chg"]) {
      expect(await rgb(page, sel, "color"), sel).toBe(accent);
      expect(await rgb(page, sel, "textDecorationLine"), sel).toContain("underline");
    }
    await page.click("#seeExample");
    await page.waitForFunction(() => state.step === 4);
    await step(page, 2);
    expect(await rgb(page, "#view h1", "color")).toBe(ink);
  });
}

test("corners: pill buttons and tabs (capped at 1.5rem), 12px cards, 4px inputs", async ({ page }) => {
  await fresh(page);
  expect(await rgb(page, "#startNew", "borderTopLeftRadius")).toBe("24px");
  expect(await rgb(page, "#seeExample", "borderTopLeftRadius")).toBe("24px");
  expect(await rgb(page, "#view select", "borderTopLeftRadius")).toBe("4px");
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4);
  await step(page, 2);
  expect(await rgb(page, "#view .panel", "borderTopLeftRadius")).toBe("12px");
  expect(await rgb(page, "#view .btn", "borderTopLeftRadius")).toBe("24px");
  expect(await rgb(page, "#view .opt span, #view .bopt span", "borderTopLeftRadius")).toBe("4px");
});

test("the tool card's section heads are in sentence case, and no visible text says Unlocks", async ({ page }) => {
  await fresh(page);
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4);
  await step(page, 2);
  await page.evaluate(() => document.querySelectorAll("details.moredetail").forEach((d) => { d.open = true; }));
  const heads = page.locator(".sect>.h3, .sect>h3, .job .group .h3");
  expect(await heads.count()).toBeGreaterThan(0);
  // No capitals and no added tracking (the headings' own -0.01em stays).
  for (const [tt, ls] of await heads.evaluateAll((es) => es.map((e) => [getComputedStyle(e).textTransform, getComputedStyle(e).letterSpacing]))) {
    expect(tt).toBe("none");
    expect(ls === "normal" || parseFloat(ls) <= 0).toBe(true);
  }
  expect(await page.locator("#view").innerText()).not.toMatch(/unlock/i);
});

test("hairlines, not shadows: the strip and the fixed prompt have none", async ({ page }) => {
  await fresh(page);
  for (const sel of [".sofar", ".banner.exedit"]) {
    const s = await page.evaluate((sel) => { const e = document.createElement("div"); e.className = sel.replace(/\./g, " ").trim(); document.body.append(e); const v = getComputedStyle(e).boxShadow; e.remove(); return v; }, sel);
    expect(s, sel).toBe("none");
  }
});

test("thin results: four tools or fewer, the table is hidden (each block draws the checks); five or more, it shows", async ({ page }) => {
  await own(page, ["xero", "canva"]);
  await expect(page.locator(".tblock")).toHaveCount(2);
  await expect(page.locator("section.health-s")).toBeHidden();
  await expect(page.locator("#healthH")).toBeHidden();
  await own(page, ["xero", "canva", "mailchimp", "trello"]);
  await expect(page.locator(".tblock")).toHaveCount(4);
  await expect(page.locator("section.health-s")).toBeHidden();
  await own(page, ["xero", "canva", "mailchimp", "trello", "zoom"]);
  await expect(page.locator(".tblock")).toHaveCount(0);
  await expect(page.locator("section.health-s")).toBeVisible();
});

test("thin results: '(filled in, not confirmed)' is on its own line under the word; the word stays beside the name", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await own(page, ["xero"]);
  const li = page.locator(".tblock .checks li.unconf").first();
  await expect(li).toBeVisible();
  const r = await li.evaluate((li) => {
    const name = li.querySelector(".cname").getBoundingClientRect(), uc = li.querySelector(".uc").getBoundingClientRect();
    const w = li.querySelector(".cword"), rg = document.createRange(); rg.selectNodeContents(w.firstChild); const word = rg.getBoundingClientRect();
    return { word: w.firstChild.textContent.trim(), sameLine: Math.abs(word.top - name.top) < 6, below: uc.top >= name.bottom - 1, wide: document.documentElement.scrollWidth };
  });
  expect(r.word).toBe("OK");
  expect(r.sameLine).toBe(true);
  expect(r.below).toBe(true);
  expect(r.wide).toBeLessThanOrEqual(375);
  // Screen readers still hear the name, the word and the note together.
  expect((await li.textContent()).replace(/\s+/g, " ")).toContain("Someone in charge: OK (filled in, not confirmed)");
});

test("the monthly reading of suppliers' pages is said once on the results", async ({ page }) => {
  await fresh(page);
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4);
  const text = await page.locator("#view").innerText();
  expect((text.match(/every month/g) || []).length).toBeLessThanOrEqual(1);
});

test("the favicon is #A04838; the retired #A9533B is nowhere in the icons or the wordmark", () => {
  for (const f of ["favicon.svg", "assets/jura-labs-wordmark.svg", "index.html"]) {
    expect(fs.readFileSync(path.join(ROOT, f), "utf8").toLowerCase(), f).not.toContain("a9533b");
  }
  expect(fs.readFileSync(path.join(ROOT, "favicon.svg"), "utf8").toLowerCase()).toContain("#a04838");
});

test("the donations line follows the organisation: donors for a charity, audiences for a cultural organisation", async ({ page }) => {
  for (const [org, word] of [["nonprofit", "donors"], ["cci", "audiences"]]) {
    await fresh(page);
    await page.evaluate(([org, a]) => {
      state = blank(); state.mode = "own"; state.org = org; state.loc = "UK"; state.home = "GB"; state.ccy = "GBP";
      state.tools = ["stripe", "paypal"].map((l) => Object.assign(fromLib(BYID[l]), a));
      state.cur = 0; go(4);
    }, [org, OK]);
    const d = page.locator("details.detail");
    await d.evaluate((e) => { e.open = true; });
    const t = await page.locator("#view").textContent();
    expect(t).toContain(`Offering ${word} a choice of how to pay is fine.`);
  }
});
