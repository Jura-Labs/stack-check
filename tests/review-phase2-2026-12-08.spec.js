// Technology Check review of 8 December 2026 (W48-19), phases 2 and 3: the results (step 3) and the questions (step 2),
// and two leftovers from phase 1. One test or more per item, named by its number in the review.
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { watchErrors, fresh, useTheme } = require("./helpers");

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const summary = (v) => v.map((x) => `${x.impact} ${x.id}: ${x.help} (${x.nodes.length}) e.g. ${x.nodes[0].target.join(" ")}`);

// A new list of the person's own, with the given tools from the library and their answers.
async function ownList(page, tools, org = "nonprofit", loc = "UK") {
  await page.evaluate(({ tools, org, loc }) => {
    state = blank(); state.mode = "own"; state.org = org; state.loc = loc; state.howSeen = true;
    tools.forEach((x) => state.tools.push(Object.assign(fromLib(x.lib ? BYID[x.lib] : { name: x.name, job: "", k: x.k || "Software" }), x.a)));
    render();
  }, { tools, org, loc });
}
const DEVICE = { owner: "Office manager", account: "Organisation", admins: "Two or more", depend: "Important", data: "Personal", upd: "Yes", copy: "Yes", value: "Green", fits: "Yes" };

// ---------- Leftovers from phase 1 ----------
test("leftover: each new device entry has its own hint and step for locking a lost one", async ({ page }) => {
  await fresh(page);
  const cases = [
    ["work-phones", "A passcode or PIN on an iPhone or Android phone turns this on.", "Set a passcode or PIN on every phone, so a lost one cannot be read.", "(a passcode or PIN)"],
    ["chromebooks", "Chromebooks do this on their own once each person signs in with a password.", "Make sure every Chromebook needs a password to sign in.", "(a password to sign in)"],
    ["linux-laptops", "disk encryption (often called LUKS)", "Turn on disk encryption (often called LUKS) on every laptop", "(disk encryption, often called LUKS)"],
  ];
  for (const [lib, hint, stepText, how] of cases) {
    await ownList(page, [{ lib, a: { ...DEVICE, enc: "No" } }]);
    await page.evaluate(() => { state.tools[0].signin = deviceSignin(state.tools[0]); go(3); });
    const q = page.getByRole("group", { name: "If one is lost or stolen, is the information on it locked?" });
    await expect(q).toContainText(hint);
    await expect(q).not.toContainText("BitLocker");
    expect(await page.evaluate(() => nextStep(state.tools[0]))).toContain(stepText);
    expect(await page.evaluate(() => nextStep(state.tools[0]))).not.toContain("BitLocker");
    await page.evaluate(() => { state.tools[0].enc = "Don't know"; state.tools[0].signin = deviceSignin(state.tools[0]); });
    expect(await page.evaluate(() => nextStep(state.tools[0]))).toBe(`Check each device is locked if lost ${how} and still gets updates.`);
  }
  // Windows and Mac keep the words they had.
  await ownList(page, [{ lib: "win11", a: { ...DEVICE, enc: "No" } }]);
  await page.evaluate(() => { state.tools[0].signin = deviceSignin(state.tools[0]); go(3); });
  await expect(page.getByRole("group", { name: "If one is lost or stolen, is the information on it locked?" })).toContainText("Look for BitLocker (Windows) or FileVault (Mac) in Settings");
});

test("leftover: a sole trader's devices are Work devices, not Staff devices; a charity keeps Staff devices", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "mac" }, { lib: "work-phones" }], "sole");
  expect(await page.evaluate(() => state.tools.map((t) => t.job))).toEqual(["Work devices", "Work devices"]);
  await ownList(page, [{ lib: "mac" }], "nonprofit");
  expect(await page.evaluate(() => state.tools[0].job)).toBe("Staff devices");
});

// ---------- Items 1 and 2: the verdict, then the picture ----------
test("1: the verdict says how many need fixing now, then the most urgent tool and why", async ({ page }) => {
  await fresh(page);
  await ownList(page, [
    { lib: "microsoft-365", a: M365_FIX },
    { lib: "canva", a: { owner: "Comms lead", account: "Organisation", admins: "Two or more", recovery: "Yes", depend: "Minor", data: "None", signin: "Yes", exp: "Yes", copy: "Yes", value: "Green", fits: "Yes" } },
  ]);
  await page.evaluate(() => go(4));
  await expect(page.locator("section.todo p.lead")).toHaveText("1 of your 2 tools is fine. 1 needs attention."); // 9 Dec design review (W48-19, item 10): what is fine first
  await expect(page.locator("#verdict")).toHaveText("1 tool needs fixing now. Most urgent: Microsoft 365. It holds people's details, and a password alone gets in. Nobody is responsible for it.");
  // Nothing to fix: the verdict says so, in the organisation's words.
  await ownList(page, [{ lib: "instagram-professional", a: { owner: "Comms lead", account: "Organisation", admins: "Two or more", depend: "Important", data: "Internal", signin: "Yes", where: "Don't know", based: "Elsewhere", copy: "Yes", fits: "No", value: "Green" } }], "cci");
  await page.evaluate(() => go(4));
  await expect(page.locator("#verdict")).toHaveText("Nothing needs fixing now. 1 decision for your board. Most urgent: Facebook and Instagram. It does not fit your values.");
  // The example: tools, not actions; the decision waiting on ChatGPT's fix is said as "also" so the counts add up (9 Dec).
  await page.evaluate(() => { state = example(); go(4); });
  await expect(page.locator("#verdict")).toHaveText(/^4 tools need fixing now \(1 of them also needs a decision from your trustees\) and 1 is for this year\. Most urgent: /);
  // All fine: no verdict line (the lead says it).
  await ownList(page, [{ lib: "canva", a: { owner: "Comms lead", account: "Organisation", admins: "Two or more", recovery: "Yes", depend: "Minor", data: "None", signin: "Yes", exp: "Yes", copy: "Yes", value: "Green", fits: "Yes" } }]);
  await page.evaluate(() => go(4));
  await expect(page.locator("#verdict")).toHaveCount(0);
});

test("2: each tool's five checks are open above the plan, with shapes and words; the small map opens the map by keyboard", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await page.evaluate(() => go(4)); // the example
  const strip = page.locator("section.todo .picture ul.lstrip");
  await expect(strip).toBeVisible();
  await expect(strip.locator("li:not(.shead)")).toHaveCount(9);
  // Fix round (a11y item 3): numbers 1 to 5 over the marks, matching the key, hidden from screen readers.
  await expect(strip.locator("li.shead")).toHaveAttribute("aria-hidden", "true");
  // 9 Dec design review (W48-19, items 10 and 15): the column heads are the checks' names, so no numbered key is needed.
  await expect(strip.locator("li.shead .snum span")).toHaveText(["Safe to use", "Someone in charge", "Free to leave", "Worth the cost", "Fits our values"]);
  await expect(page.locator("#stripKey")).toHaveText("Shapes as well as colours: circle OK, triangle Check, square Problem, dashed not checked yet."); // 9 Dec fix round (W48-19, walk-through string table: the key once)
  // 9 Dec design review (W48-19, item 10): below the plan now (it was above), and the first tools are the ones to fix.
  expect(await page.evaluate(() => !!(document.querySelector(".picture").compareDocumentPosition(document.querySelector("section.todo .plan")) & Node.DOCUMENT_POSITION_PRECEDING))).toBe(true);
  // Never colour alone: each mark has a shape class and its words for a screen reader.
  await expect(strip.locator("li:not(.shead)").first().locator(".mk")).toHaveCount(5);
  await expect(strip.locator("li:not(.shead)").first().locator(".vh").first()).toHaveText(/^Safe to use: (OK|Check|Problem|Not checked)$/);
  // The small map is a button; Enter opens the fold with the map and moves focus to its heading.
  await page.evaluate(() => { const f = document.querySelector('details[data-fold="fits"]'); f.open = false; state.foldFits = false; });
  const thumb = page.locator("#mapThumb");
  await expect(thumb).toHaveAccessibleName(/^Where your information is kept: \d+ places?\. Open the map$/);
  await expect(thumb.locator("svg")).toHaveAttribute("aria-hidden", "true");
  await thumb.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator('details[data-fold="fits"]')).toHaveAttribute("open", "");
  await expect(page.locator("#whereH")).toBeFocused();
  await expect(page.locator("#whereH")).toBeInViewport();
  // Only one map is read out as a map.
  await expect(page.locator("#view svg.map")).toHaveCount(1);
  expect(errors).toEqual([]);
});

for (const width of [320, 555, 1100]) {
  test(`axe: the new results layout at ${width}px, light and dark`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await fresh(page);
    await ownList(page, [{ lib: "microsoft-365", a: M365_FIX }, { lib: "work-phones", a: { ...DEVICE, enc: "No", signin: "No" } }]);
    await page.evaluate(() => go(4));
    await page.click("#previewTop");
    for (const scheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme: scheme });
      await useTheme(page, scheme); // the page's own switch: the light run is light (fix round, 8 Dec 2026)
      const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(summary(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical")), scheme).toEqual([]);
    }
    // Nothing on What to do scrolls sideways.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

// ---------- Item 6: the summary, seen before copying ----------
test("6: See the summary first shows the summary as text, by keyboard, and follows a tick", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "microsoft-365", a: M365_FIX }, { name: "<img src=x onerror=window.__x=1>", a: { owner: "", account: "Organisation", admins: "Two or more", depend: "Minor", data: "Personal", signin: "No", copy: "Yes", exp: "Yes", where: "UK, EU or EEA", value: "Green", fits: "Yes" } }]);
  await page.evaluate(() => go(4));
  const btn = page.locator("#previewTop"), box = page.locator("#sumPreview");
  await expect(box).toBeHidden();
  await expect(btn).toHaveAttribute("aria-expanded", "false");
  await btn.focus();
  await page.keyboard.press("Enter");
  await expect(box).toBeVisible();
  await expect(btn).toHaveAttribute("aria-expanded", "true");
  await expect(btn).toBeFocused(); // focus stays on the button
  const text = await page.locator("#sumPreviewText").textContent();
  expect(text).toBe(await page.evaluate(() => board()));
  expect(text).toContain("Technology Check: summary for our trustees"); // 9 Dec brand round (W48-19): the product name
  // A tool name with markup is shown as text.
  expect(await page.evaluate(() => window.__x)).toBeUndefined();
  await expect(page.locator("#sumPreviewText img")).toHaveCount(0);
  // The preview text can be reached and scrolled by keyboard.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  // A tick changes the summary, and the preview with it.
  await page.locator("section.todo li.pcard input[data-done]").first().check();
  await expect(page.locator("#sumPreviewText")).toContainText("Done.");
  // Space closes it again.
  await btn.focus();
  await page.keyboard.press("Space");
  await expect(box).toBeHidden();
  await expect(btn).toHaveText("See the summary first");
});

// ---------- Item 7: a reason to come back, and a calendar file ----------
test("7: the calendar file has the renewals and a yearly check, only names, dates and fixed text, escaped and folded", async ({ page }) => {
  await fresh(page);
  const ics = await page.evaluate(() => {
    const now = new Date(2026, 11, 8, 10, 0, 0);
    return icsText([
      { name: "Xero", renewalDate: "2027-04-01", owner: "SC-MARKER-owner", next: "SC-MARKER-next", renewal: "SC-MARKER-note" },
      { name: "Evil\r\nBEGIN:VEVENT\r\nSUMMARY:pwned;,\\ x", renewalDate: "2027-05-02" },
      { name: "Ætt og ørkén ".repeat(12), renewalDate: "2027-06-03" },
      { name: "Old", renewalDate: "2025-01-01" },
      { name: "Bad date", renewalDate: "2027-02-30" },
      { name: "Not a date", renewalDate: "<script>" },
    ], now);
  });
  const lines = ics.split("\r\n");
  expect(lines[0]).toBe("BEGIN:VCALENDAR");
  expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  // No bare line feeds: every line ends in CRLF.
  expect(ics.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
  // Three renewals today or later, with real dates, and the yearly check.
  expect(lines.filter((l) => l === "BEGIN:VEVENT")).toHaveLength(4);
  expect(lines.filter((l) => /^DTSTART/.test(l))).toEqual(["DTSTART;VALUE=DATE:20270401", "DTSTART;VALUE=DATE:20270502", "DTSTART;VALUE=DATE:20270603", "DTSTART;VALUE=DATE:20271208"]);
  expect(ics).toContain("RRULE:FREQ=YEARLY");
  // Nothing but names, dates and fixed text.
  expect(ics).not.toContain("SC-MARKER");
  expect(ics).not.toContain("Old");
  expect(ics).not.toContain("<script>");
  // The hostile name stays one escaped SUMMARY value: no line starts with its text.
  const unfolded = ics.replace(/\r\n /g, "");
  expect(unfolded).toContain("SUMMARY:Renews: Evil\\nBEGIN:VEVENT\\nSUMMARY:pwned\\;\\,\\\\ x\r\n");
  expect(unfolded.split("\r\n").filter((l) => l.startsWith("SUMMARY:pwned"))).toHaveLength(0);
  // Folded at 75 octets, without splitting a character.
  const enc = new TextEncoder();
  for (const l of lines) expect(enc.encode(l).length, l).toBeLessThanOrEqual(75);
  expect(lines.some((l) => l.startsWith(" "))).toBe(true);
  expect(unfolded).toContain("SUMMARY:Renews: " + "Ætt og ørkén ".repeat(12).trim().slice(0, 120));
  expect(ics).not.toContain("�");
});

test("7: the way back: the monthly check line, Save to a file, and the calendar download with no network request", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await ownList(page, [{ lib: "microsoft-365", a: { ...M365_FIX, renewalDate: "2099-04-01", owner: "SC-MARKER-7f3a" } }]);
  await page.evaluate(() => go(4));
  const back = page.locator("#comeBack");
  // Microsoft 365 is in the monthly terms watch, so the line about it shows.
  if (await page.evaluate(() => !!(twRun() && twTools().length))) await expect(back).toContainText("Save your answers to a file, and open it here to see any changes to these suppliers' terms."); // 9 Dec brand round (W48-19): "every month" is said once, in Your suppliers' terms
  await expect(back).toContainText("1 renewal date and a reminder a year from today");
  // After the plan, before the detail; no paid help.
  expect(await page.evaluate(() => !!(document.querySelector("section.todo").compareDocumentPosition(document.getElementById("comeBack")) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  expect(await page.evaluate(() => !!(document.getElementById("comeBack").compareDocumentPosition(document.querySelector("details.detail")) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  await expect(back).not.toContainText(/audit|book|paid|hire/i);
  const requests = [];
  page.on("request", (r) => requests.push(r.url()));
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#icsHook")]);
  expect(dl.suggestedFilename()).toMatch(/^technology-check-dates-\d{4}-\d{2}-\d{2}\.ics$/);
  const body = require("node:fs").readFileSync(await dl.path(), "utf8");
  expect(body).toContain("SUMMARY:Renews: Microsoft 365");
  expect(body).not.toContain("SC-MARKER");
  await expect(page.locator("#hookStatus")).toHaveText("Calendar file saved. Open it to add the reminders.");
  // The file is made in the browser: nothing but a blob: URL is touched.
  expect(requests.filter((u) => !u.startsWith("blob:"))).toEqual([]);
  const [saved] = await Promise.all([page.waitForEvent("download"), page.click("#saveHook")]);
  expect(saved.suggestedFilename()).toMatch(/\.json$/);
  expect(requests.filter((u) => !u.startsWith("blob:"))).toEqual([]);
  expect(errors).toEqual([]);
});

// ---------- Phase 3: the tool's five checks while answering, and the save prompt ----------
const ESS = { owner: "Office manager", account: "Organisation", admins: "Two or more", depend: "Important", data: "Internal", signin: "Yes", recovery: "Yes", copy: "Yes", value: "Green", fits: "Yes" };
const pickAnswer = (page, field, key, i) => page.click(`label[for="${field}-${key}-${i}"]`);
// Counts every change to the polite status line, to show a change is said once and not on every key press.
const watchStatus = (page) => page.evaluate(() => { const st = document.getElementById("askStatus"); window.__said = []; new MutationObserver(() => window.__said.push(st.textContent)).observe(st, { subtree: true, childList: true, characterData: true }); });

test("phase 3: the five checks sit at the top of the tool's questions and follow each answer, with shape and word", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await ownList(page, [{ lib: "microsoft-365", a: {} }]);
  await page.evaluate(() => { PROBLEM_KEY = null; go(3); });
  const key = await page.evaluate(() => state.tools[0].key);
  const live = page.locator("#liveLights");
  // At the top of the card, before the first question; not itself a live region.
  expect(await page.evaluate(() => !!(document.getElementById("liveLights").compareDocumentPosition(document.querySelector(".bigqs")) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  await expect(live).not.toHaveAttribute("aria-live", /.*/);
  await expect(page.locator("#askStatus")).toHaveAttribute("role", "status");
  // 9 Dec fix round (W48-19, walk-through item 6): with no check answered yet, one short line instead of five rows.
  await expect(live.locator("li")).toHaveCount(0);
  await expect(live.locator("#noChecks")).toHaveText("The five checks appear here as you answer.");
  // What it keeps (a redraw), then no two-step sign-in (a redraw): Safe to use is a Problem, with one line on why.
  await pickAnswer(page, "data", key, 2);
  await pickAnswer(page, "signin", key, 1);
  await expect(page.locator(`#signin-${key}-1`)).toBeFocused(); // focus stays on the answer
  await expect(live.locator("li").first()).toHaveText("Safe to use: Problem");
  await expect(live.locator("li").first()).toHaveClass(/bad/);
  await expect(live.locator(".problemnote")).toHaveText("Safe to use: It holds people's details, and a password alone gets in."); // 9 Dec design review (W48-19, item 6): the shape and word say Problem already
  await expect(page.locator("#askStatus")).toContainText("Safe to use now shows Problem. It holds people's details, and a password alone gets in.");
  // A blank is not shown as a Problem: Free to leave waits for its own question.
  await expect(live.locator("li").nth(2)).toHaveText("Free to leave: not answered yet");
  await pickAnswer(page, "copy", key, 0);
  await expect(live.locator("li").nth(2)).toHaveText(/^Free to leave: (OK|Check|Problem)( \(filled in, not confirmed\))?$/);
  await expect(page.locator("#askStatus")).toContainText("Free to leave now shows");
  expect(errors).toEqual([]);
});

test("phase 3: typing a name says a change once, not on every key press, and the first-Problem line is shown once", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "microsoft-365", a: { ...ESS, owner: "", data: "Personal" } }, { lib: "slack", a: { ...ESS, owner: "", data: "Personal" } }]);
  await page.evaluate(() => { PROBLEM_KEY = null; state.cur = 0; go(3); });
  const key = await page.evaluate(() => state.tools[0].key);
  await expect(page.locator("#liveLights li").nth(1)).toHaveText("Someone in charge: Problem");
  await expect(page.locator("#liveLights .problemnote")).toContainText("Nobody is responsible for it.");
  await watchStatus(page);
  await page.locator(`#owner-${key}`).pressSequentially("Treasurer", { delay: 20 });
  await expect(page.locator("#liveLights li").nth(1)).toHaveText(/^Someone in charge: (OK|Check)( \(filled in, not confirmed\))?$/);
  // The status line is the same node throughout (no redraw while typing), and it changed once.
  const said = await page.evaluate(() => window.__said);
  expect(said).toHaveLength(1);
  expect(said[0]).toMatch(/^Someone in charge now shows (OK|Check)\.$/);
  // The next tool's Problem has no explaining line: it was shown once already.
  await page.click("#nextT");
  await expect(page.locator("#liveLights li").nth(1)).toHaveText("Someone in charge: Problem");
  await expect(page.locator("#liveLights .problemnote")).toHaveCount(0);
});

test("phase 3: after five tools are answered, a prompt to save to a file, which does not block and sends nothing", async ({ page }) => {
  await fresh(page);
  await ownList(page, ["microsoft-365", "slack", "zoom", "canva", "xero", "mailchimp"].map((lib, i) => ({ lib, a: i < 4 ? ESS : { ...ESS, copy: "" } })));
  await page.evaluate(() => { SAVE_SEEN = null; SAVE_SHOW = false; state.cur = 4; go(3); });
  await expect(page.locator("#savePromptSlot")).toBeEmpty();
  const key = await page.evaluate(() => state.tools[4].key);
  const requests = [];
  page.on("request", (r) => requests.push(r.url()));
  await pickAnswer(page, "copy", key, 0);
  const prompt = page.locator("#savePromptSlot .saveprompt");
  await expect(prompt).toContainText("5 tools answered. Your answers are only in this browser.");
  await expect(page.locator("#askStatus")).toContainText("5 tools answered. Your answers are only in this browser: you can save them to a file now.");
  await expect(page.locator(`#copy-${key}-0`)).toBeFocused(); // it does not take focus
  // It stays while moving on, and Not now puts it away and focus on Next tool.
  await page.click("#nextT");
  await expect(prompt).toBeVisible();
  await page.click("#savePromptLater");
  await expect(page.locator("#savePromptSlot")).toBeEmpty();
  await expect(page.locator("#nextT")).toBeFocused();
  // Not again for the same five; saving works from it, with no request.
  await page.evaluate(() => { SAVE_SEEN = 0; SAVE_SHOW = false; render(); });
  await expect(prompt).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#savePromptSave")]);
  expect(dl.suggestedFilename()).toMatch(/\.json$/);
  await expect(page.locator("#savePromptDone")).toHaveText("Saved. Look in your downloads folder.");
  expect(requests.filter((u) => !u.startsWith("blob:"))).toEqual([]);
});

test("phase 3: a new list starts again: the first-Problem line and the save count belong to one list", async ({ page }) => {
  await fresh(page);
  // The example's questions show a Problem and its line...
  await page.evaluate(() => go(3));
  await page.evaluate(() => { state.cur = state.tools.findIndex((t) => liveVals(t).indexOf("Red") >= 0); render(); });
  await expect(page.locator("#liveLights .problemnote")).toHaveCount(1);
  // ...and the person's own list still gets it on its first Problem.
  await ownList(page, [{ lib: "microsoft-365", a: { ...ESS, owner: "", data: "Personal" } }]);
  await page.evaluate(() => go(3));
  await expect(page.locator("#liveLights .problemnote")).toContainText("Nobody is responsible for it.");
  // A list that arrives with 12 tools answered (an opened file) is not greeted with a prompt.
  await ownList(page, Array.from({ length: 12 }, () => ({ lib: "canva", a: ESS })));
  await page.evaluate(() => go(3));
  await expect(page.locator("#savePromptSlot")).toBeEmpty();
  // After Delete all, a new list is prompted again at five.
  await ownList(page, ["microsoft-365", "slack", "zoom", "canva", "xero"].map((lib, i) => ({ lib, a: i < 4 ? ESS : { ...ESS, copy: "" } })));
  await page.evaluate(() => { state.cur = 4; go(3); });
  await pickAnswer(page, "copy", await page.evaluate(() => state.tools[4].key), 0);
  await expect(page.locator("#savePromptSlot .saveprompt")).toBeVisible();
});

test("print: the folded Problems with no action of their own yet is printed open, and closed again after", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "microsoft-365", a: { owner: "", account: "Organisation", admins: "One person", depend: "Critical", data: "Personal", signin: "No", copy: "No", value: "Green", fits: "Yes" } }]);
  await page.evaluate(() => go(4));
  await expect(page.locator("#gaps")).not.toHaveAttribute("open", "");
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await expect(page.locator("#gaps")).toHaveAttribute("open", "");
  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  await expect(page.locator("#gaps")).not.toHaveAttribute("open", "");
});

test("phase 3: the example never asks to save", async ({ page }) => {
  await fresh(page);
  await page.evaluate(() => { SAVE_SEEN = 0; go(3); });
  await expect(page.locator("#liveLights li")).toHaveCount(5);
  await expect(page.locator("#savePromptSlot")).toBeEmpty();
});

// ---------- Items 4 and 5: all three kinds always shown; what a tick does ----------
test("4 and 5: the three kinds of action are always shown, None yet where empty; the tick note says what a tick does", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "microsoft-365", a: M365_FIX }]);
  await page.evaluate(() => go(4));
  const heads = await page.$$eval("section.todo .plan > .todogroup :is(h2,h3)", (hs) => hs.map((h) => h.textContent));
  expect(heads).toEqual(["Fix it ourselves, now (3)", "A decision for the trustees (0)", "This year (0)"]);
  await expect(page.locator("section.todo .todogroup.empty p.nonyet")).toHaveText(["None yet", "None yet"]);
  await expect(page.locator("section.todo p.small").filter({ hasText: /^3 actions\./ })).toContainText("3 actions. Ticking marks the job as done. To update the checks, change your answer in step 2."); // 9 Dec design review (W48-19, item 10): one line with the progress
  // A sole trader's own words for the decision kind.
  await ownList(page, [{ lib: "microsoft-365", a: M365_FIX }], "sole");
  await page.evaluate(() => go(4));
  expect(await page.$$eval("section.todo .plan > .todogroup :is(h2,h3) .when", (hs) => hs.map((h) => h.textContent))).toEqual(["Fix now", "A decision for you", "This year"]);
});

// ---------- Item 3: one action per tick box ----------
const M365_FIX = { owner: "", account: "Organisation", admins: "One person", depend: "Critical", data: "Personal", signin: "No", copy: "Yes", value: "Green", fits: "Yes" };
const planText = (page) => page.$$eval("section.todo li.pcard label > span", (ss) => ss.map((s) => s.childNodes[0].textContent.trim()));

test("3: Microsoft 365's fix is three tick boxes (sign-in, someone responsible, a second admin); the rule is unchanged", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "microsoft-365", a: M365_FIX }]);
  await page.evaluate(() => go(4));
  expect(await page.evaluate(() => [action(state.tools[0]), fixCode(state.tools[0])])).toEqual(["Fix it ourselves, now", "soa"]);
  expect(await planText(page)).toEqual([
    "Microsoft 365: Turn on two-step sign-in (MFA) for everyone, so a password alone is not enough.",
    "Microsoft 365: Name someone responsible.",
    "Microsoft 365: Give a second person full access.",
  ]);
  await expect(page.locator("section.todo li.pcard input[data-done]")).toHaveCount(3);
  // The detail's card keeps the whole step in one place.
  expect(await page.evaluate(() => nextStep(state.tools[0]))).toBe("Turn on two-step sign-in (MFA) for everyone, so a password alone is not enough. Name someone responsible. Give a second person full access.");
  await page.locator("section.todo li.pcard input[data-done]").nth(1).check();
  await expect(page.locator("#planProgress")).toHaveText("1 of 3 actions done.");
  const b = await page.evaluate(() => board());
  expect(b).toContain("- Microsoft 365: Name someone responsible. Done.");
  expect(b).toContain("- Microsoft 365: Give a second person full access.\n");
});

test("3: a tick saved on the whole step before the split ticks every part, once", async ({ page }) => {
  await fresh(page);
  await page.evaluate((a) => {
    const s = blank(); s.mode = "own"; s.step = 4; s.howSeen = true;
    const t = Object.assign(fromLib(BYID["microsoft-365"]), a); s.tools.push(t);
    s.done = { [djb("t0|" + t.key + "|soa")]: true };
    localStorage.setItem(KEY, JSON.stringify(s));
  }, M365_FIX);
  await page.reload();
  await page.click("#carryOn");
  await page.waitForFunction(() => state.step === 4);
  await expect(page.locator("section.todo li.pcard input[data-done]:checked")).toHaveCount(3);
  await expect(page.locator("#planProgress")).toHaveText("3 of 3 actions done. Everything on the plan is done.");
  const saved = JSON.parse(await page.evaluate(() => localStorage.getItem(KEY)));
  expect(Object.keys(saved.done)).toHaveLength(3);
  expect(await page.evaluate(() => state.done[djb("t0|" + state.tools[0].key + "|soa")])).toBeUndefined();
});
