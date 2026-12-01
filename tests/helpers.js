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
async function fresh(page) {
  if (!page.analyticsSent) await stubAnalytics(page);
  await page.addInitScript(() => {
    try { if (!sessionStorage.getItem("sc-test-init")) { localStorage.clear(); sessionStorage.setItem("sc-test-init", "1"); } } catch (e) {}
  });
  await page.goto("/index.html");
  await page.waitForFunction(() => typeof render === "function" && !!document.querySelector("#view").children.length);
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
  if (await page.evaluate(() => state.step === 0 && state.mode === "example")) await page.evaluate((m) => go(m), m);
  else await page.click(NAV[m]);
  await page.waitForFunction((m) => state.step === m, m);
  if (n === 4) await openDetail(page);
  if (n === 4) await page.evaluate(() => document.getElementById("whereH").scrollIntoView());
}
// 3.1: everything that was on the results page before is inside details.detail (state.foldDetail).
async function openDetail(page) {
  await page.evaluate(() => { const d = document.querySelector("details.detail"); if (d && !d.open) { d.open = true; state.foldDetail = true; } });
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

module.exports = { watchErrors, fresh, step, matters, openDetail, stubAnalytics, toJob, pick };
