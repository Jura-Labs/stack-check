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

// 3.0 has three steps in the bar. Tests name the screens as before 3.0: 1 the list of tools, 2 the
// questions, 3 the results, 4 the data (now the end of the results screen). matters() opens What matters.
const SCREEN = { 1: 2, 2: 3, 3: 4, 4: 4 };
async function step(page, n) {
  const m = SCREEN[n];
  if (m === 2) await page.click("#nav2");
  else if (m === 4) await page.click("#nav3");
  else await page.evaluate((m) => go(m), m);
  await page.waitForFunction((m) => state.step === m, m);
  if (n === 4) await page.evaluate(() => document.getElementById("whereH").scrollIntoView());
}
async function matters(page) {
  await page.click("#nav1");
  await page.waitForFunction(() => state.step === 1);
}

module.exports = { watchErrors, fresh, step, matters, stubAnalytics };
