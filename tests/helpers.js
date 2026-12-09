"use strict";
// Shared helpers for the browser tests.

// Collects page errors, console errors and Content Security Policy violations.
function watchErrors(page) {
  const errors = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push("console: " + m.text());
  });
  return errors;
}

const fs = require("node:fs");
const path = require("node:path");
// Fetched by global-setup.js before the tests start. Not kept in the repository.
const UMAMI = fs.readFileSync(path.join(__dirname, ".cache", "umami-script.js"), "utf8");

// Tests never send anything to the real analytics server. The real Umami
// script (fetched once, see global-setup.js) is served from a local copy, and
// whatever it sends is captured in page.analyticsSent for the network test
// to inspect.
async function stubAnalytics(page) {
  page.analyticsSent = [];
  await page.route("https://analytics.juralabs.org/**", (route) => {
    const req = route.request();
    if (req.url().endsWith("/script.js")) return route.fulfill({ contentType: "application/javascript", body: UMAMI });
    page.analyticsSent.push({ url: req.url(), body: req.postData() || "" });
    return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
  });
}

// A fresh visit: nothing saved from an earlier test.
// 9 Dec design review (W48-19, item 9): on the start screen "Who is this for?" and "Where are you based?" are folded
// behind "Set up for: ... Change". fresh() opens that fold, as a person changing them would, so the tests written before
// 3.8.0 reach the same controls; { folded: true } leaves it as a first visit shows it (tests/redesign-3.8.0.spec.js).
async function fresh(page, opts = {}) {
  if (!page.analyticsSent) await stubAnalytics(page);
  await page.addInitScript(() => {
    try { if (!sessionStorage.getItem("sc-test-init")) { localStorage.clear(); sessionStorage.setItem("sc-test-init", "1"); } } catch (e) {}
  });
  await page.goto("/index.html");
  await page.waitForFunction(() => typeof render === "function" && !!document.querySelector("#view").children.length);
  if (!opts.folded) await page.evaluate(() => { const d = document.querySelector('details[data-fold1="setup"]'); if (d) { d.open = true; FOLD1.setup = true; } });
}

// 3.1 has three steps in the bar: #nav1 the list of tools (state.step 2), #nav2 the questions (3),
// #nav3 what to do (4). Tests name the screens as before 3.0: 1 the list of tools, 2 the questions,
// 3 the results, 4 the data (now inside the results' detail fold). matters() opens What matters
// (state.step 1), which 3.1 reaches from the results (#toMatters).
const SCREEN = { 1: 2, 2: 3, 3: 4, 4: 4 };
const NAV = { 2: "#nav1", 3: "#nav2", 4: "#nav3" };
async function step(page, n) {
  const m = SCREEN[n];
  // 3.5: on a first visit the step bar starts the person's own list (flow review). Tests that walk the example from
  // the start screen go to the screen directly, so they keep the example.
  // 9 Dec design review (W48-19, item 9): the start screen has no step bar, so from it the screen is opened directly.
  if (await page.evaluate(() => state.step === 0)) await page.evaluate((m) => go(m), m);
  else await page.click(NAV[m]);
  await page.waitForFunction((m) => state.step === m, m);
  if (n === 4) await openDetail(page);
  // 3.5 r3 (decision 1): the glance and the map moved from the results page into the fold "See how it fits together";
  // the results (3) open it, as the screen before 3.5 r3 showed them.
  if (n === 3) await openFits(page);
  // 3.5 r3: the map is drawn only when a tool is checked (F2).
  if (n === 4) await page.evaluate(() => { const w = document.getElementById("whereH"); if (w) w.scrollIntoView(); });
}
// 3.1: everything that was on the results page before is inside details.detail (state.foldDetail).
async function openFits(page) {
  await page.evaluate(() => { const f = document.querySelector('details[data-fold="fits"]'); if (f && !f.open) { f.open = true; state.foldFits = true; } });
}
// 3.5 r3 (decision 1): the glance and the map are in their own fold ("See how it fits together", state.foldFits), and the
// health table is in a fold that starts closed on a phone; both are opened here too, as a person reading on would.
async function openDetail(page) {
  await page.evaluate(() => {
    const d = document.querySelector("details.detail"); if (d && !d.open) { d.open = true; state.foldDetail = true; }
    const f = document.querySelector('details[data-fold="fits"]'); if (f && !f.open) { f.open = true; state.foldFits = true; }
    const h = document.querySelector('details[data-fold="health"]'); if (h && !h.open) { h.open = true; HEALTH_OPEN = true; }
  });
}
async function matters(page) {
  await page.evaluate(() => go(1));
  await page.waitForFunction(() => state.step === 1);
}

// 3.2: the list of tools is guided by job (JOBS), and only state.job's section.job shows while Find a tool is empty.
// toJob shows the job whose section holds the chip for this library id, the way #jobNext and #jobPrev do (it does
// not type in Find a tool, which would change which chips show and what is announced). pick also clicks the chip.
async function toJob(page, id) {
  const n = await page.evaluate((id) => {
    const c = document.querySelector(`#view [data-lib="${id}"]`);
    const s = c && c.closest("section.job");
    if (!s) return -1;
    if (state.job !== +s.dataset.job) { state.job = +s.dataset.job; render(); }
    return state.job;
  }, id);
  if (n < 0) throw new Error(`no chip for ${id} on this screen`);
  return n;
}
async function pick(page, id) {
  await toJob(page, id);
  await page.click(`[data-lib="${id}"]`);
}

// 3.5 (Paul, 1 Dec 2026): one list of actions (planLines in assets/app.js) is shown three ways: the plan's three
// columns on What to do, the three action tiles in the detail, and sections 2 to 4 of the copied summary. These read
// each of the three from what the person sees, so a test can check that they agree, kind by kind.
const BOARD_HEADS = [
  /^2\. What (?:we are|I am) fixing now \((\d+)\)$/,
  /^3\. What (?:we need you|I need) to decide \((\d+)\)$/,
  /^4\. What (?:we|I) will look at this year \((\d+)\)$/,
];
function parseBoard(b) {
  const L = b.split("\n");
  const secs = BOARD_HEADS.map((re) => {
    const i = L.findIndex((l) => re.test(l));
    if (i < 0) return null;
    const raw = [];
    for (let j = i + 1; j < L.length && L[j] !== ""; j++) raw.push(L[j]);
    const lines = raw.filter((l) => l.startsWith("- "));
    const items = lines.filter((l) => l !== "- Nothing" && l !== "- None");
    return { n: +L[i].match(re)[1], head: L[i], raw, lines, items, done: items.filter((l) => / Done\.$/.test(l)).length, options: raw.filter((l) => /^ {2}Option \d+: /.test(l)) };
  });
  const t = b.match(/^(\d+) actions?(?:, (\d+) done)?\.$/m);
  return { secs, total: t ? +t[1] : 0, done: t && t[2] ? +t[2] : 0, hasTotal: !!t };
}
async function readPlan(page) {
  return page.evaluate(() => [0, 1, 2].map((k) => {
    const g = document.querySelector(`section.todo .plan > .pcol.k${k}`);
    if (!g) return { k, shown: false, count: 0, lines: [] };
    return {
      k, shown: true, count: +(g.querySelector(":is(h2,h3) .muted").textContent.match(/\((\d+)\)/) || [0, -1])[1], none: (g.querySelector("p.nonyet") || {}).textContent === "None yet",
      lines: [...g.querySelectorAll("li.pcard")].map((li) => {
        const s = li.querySelector("label > span"), w = s.querySelector("span.muted"), c = li.querySelector("input[data-done]");
        return { text: s.childNodes[0].textContent.trim(), who: w ? w.textContent.replace(/^\(|\)$/g, "") : "", checked: c.checked, key: c.dataset.done };
      }),
    };
  }));
}
// The tiles are in the detail fold, drawn whether it is open or not: Tools, People's details, then one per kind.
async function readTiles(page) {
  return page.$$eval(".tiles .tile", (ts) => ts.map((t) => ({ label: t.querySelector(".eyebrow").textContent.trim(), num: +t.querySelector(".num").textContent, sub: (t.querySelector(".small") || { textContent: "" }).textContent.replace(/\s+/g, " ").trim(), cls: t.className })));
}
// On the results (state.step 4): the plan, the tiles and the summary list the same actions, with the same counts per
// kind, and the summary's lines are the plan's lines (text, who, and Done for a ticked box). Returns what it read.
async function kindsAgree(page, msg) {
  const { expect } = require("@playwright/test");
  const plan = await readPlan(page), tiles = await readTiles(page), b = await page.evaluate(() => board()), pb = parseBoard(b);
  const sole = await page.evaluate(() => SOLE()), anyScored = await page.evaluate(() => state.tools.some(scored));
  const sums = await page.evaluate(() => { const ls = planLines(state.tools.filter(scored)); return [0, 1, 2].map((k) => ls.filter((l) => l.k === k).map(sumLine)); });
  const m = (s) => `${msg || ""} ${s}\n${b}`;
  // 9 Dec, Paul's test of 3.8.0 (W48-19): the three kinds show once a tool is checked and there is an action of any kind; with none, one line.
  const anyLines = sums.some((x) => x.length), planEmpty = await page.evaluate(() => { const e = document.querySelector("section.todo #planEmpty"); return e ? e.textContent : null; });
  expect(planEmpty !== null, m("one line for a plan with no action")).toBe(anyScored && !anyLines);
  let total = 0, done = 0;
  for (const k of [0, 1, 2]) {
    const col = plan[k], sec = pb.secs[k], tile = tiles[2 + k];
    expect(sec, m(`summary section ${k + 2}`)).not.toBeNull();
    // W48-19 review (phase 2, item 4): the three columns are always shown once a tool is checked, "None yet" when empty.
    expect(col.shown, m(`plan column ${k} is always shown when there is an action`)).toBe(anyScored && anyLines);
    if (col.shown) expect(col.count, m(`plan column ${k} heading count`)).toBe(col.lines.length);
    if (col.shown) expect(col.none, m(`plan column ${k} says None yet when empty`)).toBe(!col.lines.length);
    expect(tile.num, m(`tile ${tile.label}`)).toBe(col.lines.length);
    expect(sec.n, m(`summary section ${k + 2} count`)).toBe(col.lines.length);
    expect(sec.items.length, m(`summary section ${k + 2} lines`)).toBe(col.lines.length);
    if (!col.lines.length) expect(sec.lines, m(`summary section ${k + 2} empty`)).toEqual([k ? "- None" : "- Nothing"]);
    // 3.5 r3 (F7): the summary has its own words for a decision ("Please decide whether we accept it") and leaves out
    // "(Nobody yet)", so its lines are compared with the app's one summary-line function (sumLine), in the plan's order,
    // and each must still start with the plan line's tool or action.
    if (!sole) expect(sec.items, m(`summary section ${k + 2} lines are the plan's`)).toEqual(sums[k].map((x) => "- " + x));
    // For fixes and this year the summary's words are the plan's words, so they are compared with the plan itself too.
    if (!sole && k !== 1) expect(sec.items, m(`summary section ${k + 2} lines are the plan's own words`)).toEqual(col.lines.map((l) => "- " + l.text + (l.who && l.who !== "Nobody yet" ? " (" + l.who + ")" : "") + (l.checked ? " Done." : "")));
    sec.items.forEach((it, i) => expect(it.startsWith("- " + col.lines[i].text.split(/[:,]/)[0]), m(`summary line ${i} of section ${k + 2} is the plan's line`)).toBe(true));
    expect(sec.done, m(`summary section ${k + 2} done`)).toBe(col.lines.filter((l) => l.checked).length);
    total += col.lines.length; done += col.lines.filter((l) => l.checked).length;
  }
  expect(pb.hasTotal, m("the N actions line is there when there are actions")).toBe(total > 0);
  if (total) { expect(pb.total, m("N actions")).toBe(total); expect(pb.done, m("N done")).toBe(done); }
  return { plan, tiles, board: b, pb, total, done };
}

// The page's theme follows the device unless the switch was used (theme.js, 3.8.0; it was dark unless light was chosen), so a
// test for one scheme must choose it with the switch as a person would, and check it took (fix round, 8 Dec 2026: the
// "light" axe runs had been dark).
async function useTheme(page, scheme) {
  const now = () => page.evaluate(() => document.documentElement.getAttribute("data-theme"));
  // 3.8.0: with no choice made, the page follows a change of the device's setting a moment later; wait for that first, so
  // the switch is not pressed at the same time (9 Dec design review, W48-19).
  await page.waitForFunction((s) => document.documentElement.getAttribute("data-theme") === s, scheme, { timeout: 300 }).catch(() => {});
  if ((await now()) !== scheme) await page.click("#themeBtn");
  if ((await now()) !== scheme) throw new Error("the page did not switch to the " + scheme + " theme");
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor.match(/\d+/g).slice(0, 3).map(Number));
  const light = bg.reduce((a, b) => a + b, 0) / 3 > 128;
  if (light !== (scheme === "light")) throw new Error("the page background is not " + scheme + ": rgb(" + bg.join(",") + ")");
}

module.exports = { watchErrors, fresh, useTheme, step, matters, openDetail, openFits, stubAnalytics, toJob, pick, parseBoard, readPlan, readTiles, kindsAgree };
