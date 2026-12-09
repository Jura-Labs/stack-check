// Technology Check review of 8 December 2026 (W48-19), phase 1: bugs, the job list, the start screen and wording.
// One test or more per item, named by its number in the review.
const { test, expect } = require("@playwright/test");
const { watchErrors, fresh, step, pick } = require("./helpers");

// A new list of the person's own, with the given tools from the library and their answers.
async function ownList(page, tools, org = "nonprofit", loc = "UK") {
  await page.evaluate(({ tools, org, loc }) => {
    state = blank(); state.mode = "own"; state.org = org; state.loc = loc; state.howSeen = true;
    tools.forEach((x) => state.tools.push(Object.assign(fromLib(x.lib ? BYID[x.lib] : { name: x.name, job: "", k: x.k || "Software" }), x.a)));
    render();
  }, { tools, org, loc });
}

// ---------- 1a-1: every Problem light gets an action, or says why not ----------
test("1a-1: Microsoft 365 behind a fix: its Free to leave Problem says why it is not an action yet, and what it becomes", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await ownList(page, [{ lib: "microsoft-365", a: { owner: "", account: "Organisation", admins: "One person", depend: "Critical", data: "Personal", signin: "No", copy: "No", value: "Green", fits: "Yes" } }]);
  await page.evaluate(() => go(4));
  // The register's rule is unchanged: one action, the fix.
  expect(await page.evaluate(() => action(state.tools[0]))).toBe("Fix it ourselves, now");
  const gaps = page.locator("section.todo #gaps");
  await expect(gaps).toBeVisible();
  // Fix round (audience item 6): in plain words, without "Free to leave shows Problem:".
  await expect(gaps).toContainText("Microsoft 365: You can only download some of the information. You have no copy of Microsoft 365's information that you have tried opening, and you rely on it.");
  await expect(gaps).toContainText("After the fix, this becomes a This year action: Keep your own copy of everything in it, and check you can open it.");
  await expect(gaps.locator("summary")).toHaveText("What comes after the first fix (1)"); // 9 Dec design review (W48-19): warmer words
  await expect(gaps.locator("p").first()).toHaveText("Each tool shows one fix at a time, the most urgent first. These come next.");
  await expect(gaps).not.toContainText("shows Problem");
  // The same note is in the tool's reasons in the five checks table.
  await page.evaluate(() => { const h = document.querySelector('details[data-fold="health"]'); if (h) h.open = true; }); // 9 Dec fix round (W48-19): the table is no longer folded
  await page.click("[data-hwhy]");
  await expect(page.locator("tr.hwhy")).toContainText("After the fix, this becomes a This year action");
  expect(errors).toEqual([]);
});

test("1a-1: a tool with no action and one Problem says why it is not on the plan", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "canva", a: { owner: "Comms lead", account: "Organisation", admins: "Two or more", recovery: "Yes", depend: "Minor", data: "None", signin: "Yes", exp: "No", copy: "No", value: "Green", fits: "Yes" } }]);
  await page.evaluate(() => go(4));
  expect(await page.evaluate(() => [action(state.tools[0]), exitL(state.tools[0])])).toEqual(["Keep", "Red"]);
  await expect(page.locator("#gaps")).toContainText("Canva: You may not be able to get your information out. You have no copy of Canva's information that you have tried opening.");
  await expect(page.locator("#gaps summary")).toHaveText("Not on the plan yet, and why (1)"); // 9 Dec design review (W48-19): warmer words
  await expect(page.locator("#gaps")).toContainText("It is not on the plan, because it holds nothing about people and it is not a tool you could not work without. If it were either, keeping your own copy would be a This year action.");
});

test("1a-1: over many answer sets, every Problem light has an action, a card, or a reason why not", async ({ page }) => {
  await fresh(page);
  const bad = await page.evaluate(() => {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pickOne = (a) => a[Math.floor(rnd() * a.length)];
    const kinds = ["Software", "AI tool", "Devices", "App on our computers", "Account on a platform", "Other"];
    const out = [];
    for (const org of ["nonprofit", "cci", "sole"]) {
      state = blank(); state.mode = "own"; state.org = org;
      for (let i = 0; i < 400; i++) {
        const t = fromLib({ name: "Tool " + i, job: "", k: pickOne(kinds) });
        Object.assign(t, { owner: pickOne(["", "Treasurer"]), account: pickOne(OPT.account), admins: pickOne(OPT.admins), depend: pickOne(OPT.depend), data: pickOne(OPT.data),
          signin: pickOne(OPT.signin), recovery: pickOne(["", ...OPT.recovery]), copy: pickOne(OPT.copy), exp: pickOne(["", ...OPT.exp]), where: pickOne(["", ...OPT.where]), based: pickOne(["", ...OPT.based]),
          terms: pickOne(["", ...OPT.terms]), value: pickOne(OPT.value), fits: pickOne(["", ...OPT.fits]), ai: pickOne(["", ...OPT.ai]), rights: pickOne(["", ...OPT.rights]), env: pickOne(["", ...OPT.env]), approved: pickOne(["", "", "Chair, May"]) });
        if (t.kind === "Devices") { t.enc = pickOne(OPT.enc); t.upd = pickOne(OPT.upd); t.signin = deviceSignin(t); }
        state.tools = [t];
        if (!scored(t)) continue;
        // Fix round: the notes no longer name the check in their words; gapItems says which check each note is about.
        const a = action(t), gi = gapItems(t), notes = { includes: (k) => gi.some((x) => x.c.split(" ").some((c) => k === checkName(c) + " shows Problem")) }, cards = orgCards([t]).map((c) => c.id);
        const covered = {
          safety: a === "Fix it ourselves, now",
          control: a === "Fix it ourselves, now" || a === "This year" || notes.includes(checkName("control") + " shows Problem"),
          exit: a === "This year" || notes.includes(checkName("exit") + " shows Problem"),
          value: cards.includes("costs"),
          mission: a === "A decision for the trustees" || pendingMission(t) || notes.includes(checkName("mission") + " shows Problem"),
        };
        // A Problem on Someone in charge behind a fix that the fix does not cure is named in a note too.
        if (a === "Fix it ourselves, now" && control(t) === "Red") { const c = Object.assign({}, t, { owner: "x", admins: oneAdmin(t) ? "Two or more" : t.admins, account: t.account === "Personal" && personal(t) && !app(t) ? "Organisation" : t.account }); if (control(c) === "Red" && !notes.includes(checkName("control") + " shows Problem")) covered.control = false; }
        if (a === "Fix it ourselves, now" || a === "A decision for the trustees") { if (exitL(t) === "Red" && !notes.includes(checkName("exit") + " shows Problem")) covered.exit = false; }
        for (const k of ["safety", "control", "exit", "value", "mission"]) if (checkVal(t, k) === "Red" && !covered[k]) out.push(org + " " + k + " " + JSON.stringify(t));
      }
    }
    return out;
  });
  expect(bad.slice(0, 5)).toEqual([]);
});

// ---------- 1a-2: one action, one time ----------
test("1a-2: no action card says both Start this week and a later time", async ({ page }) => {
  await fresh(page);
  // The example answers How we work with "Some of them", "No" and "Not sure": the Agree how we work card has all three steps.
  await step(page, 4);
  const cards = await page.$$eval("ol.prio > li", (ls) => ls.map((l) => l.textContent));
  expect(cards.length).toBeGreaterThan(3);
  const how = cards.find((c) => c.includes("Agree how we work"));
  expect(how).toContain("When: Start this week");
  expect(how).toContain("Start with one tool.");
  for (const c of cards) if (c.includes("Start this week")) expect(c, c).not.toMatch(/Within the next few months|Before it next renews/);
});

// ---------- 1a-3: partial results say what is waiting, not "None listed" ----------
test("1a-3: devices not yet answered show as waiting for answers, with a button to them", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await ownList(page, [
    { lib: "canva", a: { owner: "Comms lead", account: "Organisation", admins: "Two or more", depend: "Minor", data: "None", signin: "Yes", copy: "Yes", value: "Green" } },
    { lib: "win11", a: {} },
    { lib: "mac", a: { depend: "Important" } },
  ]);
  await page.evaluate(() => go(4));
  await page.evaluate(() => { const f = document.querySelector('details[data-fold="fits"]'); f.open = true; });
  const devices = page.locator(".layer", { has: page.locator("#ly-devices") });
  await expect(devices).not.toContainText("None listed");
  const b = devices.locator("[data-wait]");
  await expect(b).toHaveText("2 waiting for answers");
  // Their names are in the banner, not the glance (3.5 r3, F2).
  expect(await page.locator("section.glance").textContent()).not.toContain("Macs");
  await expect(devices).toContainText("None checked yet: 2 waiting for answers");
  // A layer with nothing at all still says None listed.
  await expect(page.locator(".layer", { has: page.locator("#ly-ai") })).toContainText("None listed.");
  // Who holds our information says so too.
  await page.click("#tab-holders");
  await expect(page.locator("#panel-holders .waiting")).toContainText("Not shown yet: 2 tools waiting for answers");
  await page.click("#tab-layers");
  await b.click();
  await expect.poll(() => page.evaluate(() => [state.step, state.tools[state.cur].lib])).toEqual([3, "win11"]);
  await expect(page.locator("#askH")).toHaveText("Laptops on Windows 11");
  expect(errors).toEqual([]);
});

// ---------- 1a-4: the chips do not move when one is ticked ----------
test("1a-4: ticking and unticking a chip at 555px does not move the chips; the count is said below them", async ({ page }) => {
  await page.setViewportSize({ width: 555, height: 900 });
  await fresh(page);
  await page.click("#startNew");
  await page.waitForFunction(() => state.step === 2);
  const y = (id) => page.locator(`[data-lib="${id}"]`).evaluate((e) => Math.round(e.getBoundingClientRect().top + window.scrollY));
  const before = [await y("microsoft-365"), await y("google-workspace")];
  await page.click('[data-lib="microsoft-365"]');
  await expect(page.locator("#pickCount")).toContainText("Added Microsoft 365. 1 tool chosen");
  expect([await y("microsoft-365"), await y("google-workspace")]).toEqual(before);
  await page.click('[data-lib="microsoft-365"]');
  await expect(page.locator("#view .undo")).toContainText("Removed Microsoft 365");
  expect([await y("microsoft-365"), await y("google-workspace")]).toEqual(before);
  // Both messages are after the chips in the page.
  const after = await page.evaluate(() => { const c = document.querySelector('[data-lib="microsoft-365"]'); return [document.getElementById("pickCount"), document.querySelector("#view .undo")].map((e) => !!(c.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING)); });
  expect(after).toEqual([true, true]);
});

// ---------- 1a-5: the header moves with each answer ----------
test("1a-5: the questions' header counts this tool's questions as they are answered", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "microsoft-365", a: {} }, { lib: "win11", a: {} }, { lib: "libreoffice", a: {} }, { lib: "zoom", a: {} }]);
  await page.evaluate(() => go(3));
  const k = await page.evaluate(() => state.tools[0].key);
  // 9 Dec design review (W48-19, item 8): the card's top says "Tool N of M" only; what is answered shows in the list of tools under the questions and in the step bar.
  // The question count went from the header; the count of questions a tool asks is still checked below (askFields).
  await expect(page.locator("#askCount")).toHaveText("Tool 1 of 4");
  expect(await page.evaluate(() => askFields(state.tools[0]).length)).toBe(8);
  await page.click(`label[for="depend-${k}-0"]`);
  await page.click(`label[for="data-${k}-2"]`);
  await page.click(`label[for="copy-${k}-1"]`);
  // Two-step sign-in on adds the account recovery question to this page, and to the count.
  await page.click(`label[for="signin-${k}-0"]`);
  await expect.poll(() => page.evaluate(() => askFields(state.tools[0]).length)).toBe(9);
  // Devices ask two questions in place of sign-in; a program on your computers has no account question.
  expect(await page.evaluate(() => state.tools.slice(1).map((t) => askFields(t).length))).toEqual([9, 7, 8]);
  // The step bar keeps counting tools.
  await expect(page.locator("#nav2 .sub")).toHaveText("0 of 4 answered");
});

// ---------- 1a-6: the key and the lights agree ----------
test("1a-6: with only the main values question answered, Fits our values shows Check, and the key says why", async ({ page }) => {
  await fresh(page);
  await ownList(page, [
    { lib: "microsoft-365", a: { owner: "IT lead", account: "Organisation", admins: "Two or more", recovery: "Yes", depend: "Critical", data: "Personal", signin: "Yes", copy: "Yes", value: "Green", fits: "Yes" } },
    { lib: "canva", a: { owner: "Comms lead", account: "Organisation", admins: "Two or more", recovery: "Yes", depend: "Minor", data: "None", signin: "Yes", copy: "Yes", value: "Green" } },
  ]);
  await page.evaluate(() => go(4));
  await page.evaluate(() => { const h = document.querySelector('details[data-fold="health"]'); if (h) h.open = true; }); // 9 Dec fix round (W48-19): the table is no longer folded
  const cell = (name) => page.locator("table.health tr", { has: page.locator("th", { hasText: name }) }).locator('td[data-label="Fits our values"]');
  await expect(cell("Microsoft 365")).toHaveText("Check");
  await expect(cell("Canva")).toHaveText("Not checked");
  // 9 Dec fix round (W48-19, design item 15): the table's second key is gone; what it said about Fits our values is in
  // What the five checks mean, next to the table.
  await expect(page.locator(".hkey")).toHaveCount(0);
  const key = page.locator("section.health-s details.facts");
  await expect(key).toContainText("Fits our values shows Check until all four of its questions are answered, and Not checked while none is.");
  await expect(key).not.toContainText("the values questions are not answered");
});

// ---------- 1a-7: a sole trader is not asked about staff's laptops ----------
test("1a-7: a sole trader's job 10 offers personal laptops or phones also used for work, and keeps that name", async ({ page }) => {
  await fresh(page);
  await page.click("#org-2");
  await page.click("#startNew");
  await page.waitForFunction(() => state.step === 2 && state.org === "sole");
  await page.evaluate(() => { state.job = 9; render(); });
  const chip = page.locator('[data-lib="byod"]');
  await expect(chip).toHaveText("Personal laptops or phones also used for work");
  await expect(page.locator("section.job:not([hidden])")).not.toContainText("Staff's own");
  await chip.click();
  await expect(page.locator("#pickCount")).toContainText("Added Personal laptops or phones also used for work.");
  expect(await page.evaluate(() => state.tools[0].name)).toBe("Personal laptops or phones also used for work");
  // A charity keeps the library's own name.
  await page.evaluate(() => { state.org = "nonprofit"; render(); });
  await expect(page.locator('[data-lib="byod"]')).toHaveText("Staff's own laptops or phones");
});

// ---------- 1a-8: Delete all my answers is last, apart from Print, and marked as a warning ----------
test("1a-8: Delete all my answers is the last control on What to do, not beside Print, and styled as a warning", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "canva", a: { owner: "Comms lead", account: "Organisation", admins: "Two or more", depend: "Minor", data: "None", signin: "Yes", copy: "Yes", value: "Green" } }]);
  await page.evaluate(() => go(4));
  const del = page.locator("#clearAll");
  await expect(del).toHaveText("Delete all my answers");
  await expect(del).toHaveClass(/danger/);
  // Not in the row with Print, and after it.
  expect(await page.evaluate(() => document.getElementById("printDecide").parentElement.contains(document.getElementById("clearAll")))).toBe(false);
  expect(await page.evaluate(() => !!(document.getElementById("printDecide").compareDocumentPosition(document.getElementById("clearAll")) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  expect(await page.evaluate(() => [...document.querySelectorAll("#view button")].filter((b) => b.getClientRects().length).pop().id)).toBe("clearAll");
  await expect(page.locator(".dangerzone")).toContainText("This removes your list and every answer from this browser.");
  // Its colour is the Problem colour, not the ordinary button's.
  expect(await del.evaluate((b) => getComputedStyle(b).color)).toBe(await page.evaluate(() => { const s = document.createElement("span"); s.className = "light r"; document.body.appendChild(s); const c = getComputedStyle(s).color; s.remove(); return c; }));
  // Still asks first, and Keep my answers returns to it.
  await del.click();
  await expect(page.locator("#confirmClear")).toBeVisible();
  await page.click("#clearNo");
  await expect(del).toBeFocused();
});

// ---------- 1a-9: the chip's text is the tool's name only ----------
test("1a-9: chips read as the tool's name, with the tick drawn by the style sheet", async ({ page }) => {
  await fresh(page);
  await page.click("#startNew");
  await page.waitForFunction(() => state.step === 2);
  const chip = page.locator('[data-lib="microsoft-365"]');
  await expect(chip).toHaveText("Microsoft 365");
  expect(await page.$$eval("#view [data-lib]", (cs) => cs.filter((c) => /✓/.test(c.textContent)).length)).toBe(0);
  const tick = chip.locator(".tick");
  expect(await tick.evaluate((e) => getComputedStyle(e).opacity)).toBe("0");
  await chip.click();
  await expect(chip).toHaveAttribute("aria-pressed", "true");
  await expect(chip).toHaveText("Microsoft 365");
  expect(await tick.evaluate((e) => { const s = getComputedStyle(e); return [s.opacity, s.borderRightWidth !== "0px", s.borderBottomWidth !== "0px", e.getBoundingClientRect().width > 0]; })).toEqual(["1", true, true, true]);
  await expect(page.getByRole("button", { name: "Microsoft 365", exact: true })).toHaveCount(1);
});

// ---------- 1b: the job list ----------
async function startList(page, loc = "UK", home) {
  await fresh(page);
  await page.locator(`#view input[name="loc"][value="${loc}"]`).evaluate((e) => e.click());
  if (home) await page.selectOption("#home", home);
  await page.click("#startNew");
  await page.waitForFunction(() => state.step === 2);
}
const jobGroups = (page, n) => page.evaluate((n) => { state.job = n; render(); return [...document.querySelectorAll(`section.job[data-job="${n}"] .group > :is(h2,h3)`)].map((h) => h.textContent); }, n);
const shownChips = (page, n) => page.evaluate((n) => { state.job = n; render(); return [...document.querySelectorAll(`section.job[data-job="${n}"] [data-lib]`)].filter((c) => !c.hidden && c.getClientRects().length).map((c) => c.dataset.lib); }, n);

test("1b: job 1 asks about passwords too; job 9 is the other everyday tools; job 7 names advertising", async ({ page }) => {
  await startList(page);
  expect(await page.evaluate(() => [0, 6, 8].map(jobQ))).toEqual([
    "How do you send email, keep shared files and keep passwords?",
    "Where are you on social media, and where do you advertise?",
    "What other everyday tools do you use, for tasks, notes or graphics?",
  ]);
  expect(await jobGroups(page, 0)).toEqual(["Email, documents and files", "Passwords"]);
  const pw = await shownChips(page, 0);
  for (const id of ["1password", "bitwarden", "lastpass", "keepassxc"]) expect(pw).toContain(id);
  expect(await jobGroups(page, 8)).toEqual(["Other everyday tools", "Design"]);
  const other = await shownChips(page, 8);
  expect(other.filter((id) => BYID_PW.includes(id))).toEqual([]);
  expect(other).toContain("trello");
  // A password manager is never taken for the main account people sign in with (that is an email and files tool).
  expect(await page.evaluate(() => mainAccount([fromLib(BYID.bitwarden)]))).toBeNull();
});
const BYID_PW = ["1password", "bitwarden", "lastpass", "proton-pass", "keepassxc"];

test("1b: job 2 says Teams and Meet count as part of Microsoft 365 and Google Workspace", async ({ page }) => {
  await startList(page);
  await page.evaluate(() => { state.job = 1; render(); });
  await expect(page.locator('section.job[data-job="1"] .jobnote')).toHaveText("Teams, OneDrive and SharePoint count as Microsoft 365. Meet and Drive count as Google Workspace. Tick them on job 1.");
  await expect(page.locator('section.job[data-job="0"] .jobnote')).toHaveCount(0);
});

test("1b: Google Analytics 4 is a chip on job 6 in the UK, and search-only elsewhere", async ({ page }) => {
  await startList(page, "UK");
  expect(await shownChips(page, 5)).toContain("google-analytics-4");
  expect(await shownChips(page, 5)).not.toContain("plausible-analytics");
  await startList(page, "EU", "DK");
  expect(await shownChips(page, 5)).not.toContain("google-analytics-4");
  await page.fill("#findTool", "ga4");
  await expect(page.locator('button.chip[data-lib="google-analytics-4"]')).toBeVisible();
});

test("1b: in the UK, tools mainly used in Europe come last, under Also listed; in Denmark they are not set apart", async ({ page }) => {
  await startList(page, "UK");
  await page.evaluate(() => { state.job = 0; render(); });
  const g = page.locator('section.job[data-job="0"] .group', { has: page.locator(":is(h2,h3)", { hasText: "Email, documents and files" }) });
  await expect(g.locator(".alsohead")).toHaveText("Also listed: tools mainly used in Europe");
  const main = await g.locator(".chips:not(.also) [data-lib]").evaluateAll((cs) => cs.map((c) => c.dataset.lib));
  const also = await g.locator(".chips.also [data-lib]").evaluateAll((cs) => cs.map((c) => c.dataset.lib));
  expect(main.slice(0, 3)).toEqual(["microsoft-365", "google-workspace", "dropbox"]);
  expect(also).toContain("proton");
  expect(await page.evaluate((ids) => ids.filter((id) => BYID[id].region !== "EU"), also)).toEqual([]);
  // A search that finds nothing in Also listed hides its line.
  await page.fill("#findTool", "dropbox");
  await expect(g.locator(".alsohead")).toBeHidden();
  await page.fill("#findTool", "proton");
  await expect(g.locator(".alsohead")).toBeVisible();
  await startList(page, "EU", "DK");
  await page.evaluate(() => { state.job = 0; render(); });
  await expect(page.locator('section.job[data-job="0"] .alsohead')).toHaveCount(0);
});

test("1b: job 10 offers work phones, Chromebooks and Linux laptops, as devices with no supplier facts", async ({ page }) => {
  await startList(page);
  const chips = await shownChips(page, 9);
  for (const id of ["work-phones", "chromebooks", "linux-laptops"]) expect(chips).toContain(id);
  const facts = await page.evaluate(() => ["work-phones", "chromebooks", "linux-laptops"].map((id) => { const l = BYID[id]; return [l.name, l.k, l.note, !!l.src, !!l.checked, l.group]; }));
  expect(facts).toEqual([
    ["Work phones (iPhone or Android)", "Devices", "", false, false, "Laptops and phones"],
    ["Chromebooks", "Devices", "", false, false, "Laptops and phones"],
    ["Laptops on Linux", "Devices", "", false, false, "Laptops and phones"],
  ]);
  // Ticked, a phone is asked the device questions.
  await page.click('[data-lib="work-phones"]');
  await page.evaluate(() => go(3));
  await expect(page.locator("#askH")).toHaveText("Work phones (iPhone or Android)");
  await expect(page.locator("#view")).toContainText("If one is lost or stolen, is the information on it locked?");
});

// ---------- 1c: the start screen ----------
test("1c-1, 1c-3: the start screen does not repeat the header's line, and says when the first results come", async ({ page }) => {
  await fresh(page);
  // 9 Dec design review (W48-19, item 9): the header's third line is gone; the slogan and the tagline are said once, on
  // the start screen, with the buttons straight under them.
  const text = await page.locator("body").innerText();
  expect(text).not.toContain("List your software and devices");
  expect(text.match(/Stay in command of your technology/g)).toHaveLength(1);
  expect(text.match(/A plain check of the software and devices your organisation relies on\./g)).toHaveLength(1);
  // Phase 5c (Paul, 8 Dec 2026, decisions/2026-12-08-technology-check-review-amendments.md): the first results come after the
  // five key tools at about 3 minutes each, so 15 minutes, not the review's suggested 10.
  await expect(page.locator("#view")).toContainText("It helps you see where your data is kept, what suppliers say about AI and how hard it would be to leave. First results take about 20 minutes: list your tools, then answer for the five you rely on most. Add the rest when you can."); // 9 Dec brand round (W48-19): the benefit first (claims row 93), then the time
  await expect(page.locator("#view")).not.toContainText("10 tools take");
});

test("1c-2: the numbered steps are replaced by a picture of a finished result, read out as one image", async ({ page }) => {
  await fresh(page);
  await expect(page.locator("#view ol.startsteps")).toHaveCount(0);
  // 9 Dec design review (W48-19, item 9): what you get is drawn as the five rows the tool's checks use (no small map),
  // read as text: the made-up tool, each check's name and word, and what to do. Replaces the one image, like for like.
  const pic = page.locator("#view section.preview");
  await expect(pic.locator("h2")).toHaveText("What you get at the end");
  await expect(pic.locator(".toolname")).toHaveText("Shared files a made-up tool");
  expect(await pic.locator("ul.checks li").evaluateAll((ls) => ls.map((l) => l.textContent))).toEqual(["Safe to use: OK", "Someone in charge: OK", "Free to leave: Problem", "Worth the cost: OK", "Fits our values: Check"]);
  // Each check has its shape and word, not only a colour.
  expect(await pic.locator("ul.checks svg.mk5").count()).toBe(5);
  await expect(pic).toContainText("What to do: This year");
  await expect(pic.locator("p.small")).toHaveText("Each tool's five checks and what to do, and a map of where your information is kept.");
  // No picture file is loaded: the CSP allows images from this site only, and none is asked for.
  expect(await page.evaluate(() => performance.getEntriesByType("resource").filter((r) => r.initiatorType === "img").length)).toBe(0);
});

test("1c-4: See an example first has the same weight as Start, and says what it asks", async ({ page }) => {
  await fresh(page);
  await expect(page.locator("#seeExample")).toHaveText("See an example first (2 minutes, nothing to fill in)");
  expect(await page.evaluate(() => [document.getElementById("startNew").className, document.getElementById("seeExample").className])).toEqual(["btn primary", "btn primary"]);
  await page.click("#seeExample");
  await expect.poll(() => page.evaluate(() => [state.step, state.mode])).toEqual([4, "example"]);
});

test("1c-5: who it is set up for is chosen on screen and says it can change; the choice carries into the list", async ({ page }) => {
  await fresh(page, { folded: true });
  await expect(page.locator("#org-0")).toBeChecked();
  await expect(page.locator("#loc-0")).toBeChecked();
  // 9 Dec design review (W48-19, item 9): "Set up for: ..." is the summary of a fold, with "Change" (Paul, 9 Dec 2026).
  await expect(page.locator("#setFor")).toHaveText("Set up for: A charity or non-profit, UK.");
  await expect(page.locator('details[data-fold1="setup"] > summary')).toContainText("Change");
  await page.locator('details[data-fold1="setup"] > summary').click();
  await page.click('label[for="org-1"]');
  await expect(page.locator("#setFor")).toHaveText("Set up for: A cultural or creative organisation, UK.");
  // The fold stays open through the redraw, and focus stays on the choice.
  await expect(page.locator('details[data-fold1="setup"]')).toHaveAttribute("open", "");
  await page.click("#startNew");
  await expect.poll(() => page.evaluate(() => [state.org, state.loc])).toEqual(["cci", "UK"]);
});

test("1c-6: the three principles, word for word, each with its checks, for an organisation and a sole trader", async ({ page }) => {
  await fresh(page);
  const items = () => page.locator("#view .principles li").allInnerTexts();
  // 9 Dec fix round (W48-19, walk-through item 8): moved, whole, from the start screen to How this works.
  await expect(page.locator("#view .principles")).toHaveCount(0);
  await page.click("#footHow");
  expect(await items()).toEqual([
    "Your data is yours. In the check: Free to leave, and where your information is kept.",
    "People make the decisions. In the check: Someone in charge.",
    "Use what works, not what's biggest. In the check: Worth the cost and Fits our values.",
  ]);
  await page.click("#hwBack");
  await page.click('label[for="org-2"]');
  await page.click("#footHow");
  expect(await items()).toEqual([
    "Your data is yours. In the check: Free to leave, and where your information is kept.",
    "People make the decisions. In the check: Not just me.",
    "Use what works, not what's biggest. In the check: Worth the cost and Fits my values.",
  ]);
  expect(await page.locator("#view .principles b").allTextContents()).toEqual(["Your data is yours.", "People make the decisions.", "Use what works, not what's biggest."]);
});

// ---------- 1d: wording ----------
test("1d: the values question asks about supporters, audiences or clients, with the new hint", async ({ page }) => {
  await fresh(page);
  const HINT = "Think about how it uses your information for AI, and its record on people and the planet.";
  for (const [org, who] of [["nonprofit", "supporters"], ["cci", "audiences"], ["sole", "clients"]]) {
    await ownList(page, [{ lib: "canva", a: {} }], org);
    await page.evaluate(() => go(3));
    const k = await page.evaluate(() => state.tools[0].key);
    const fs = page.locator("fieldset.q.big", { has: page.locator(`input[name="fits-${k}"]`) });
    await expect(fs.locator("legend")).toHaveText(`Would you be comfortable if your ${who} knew you used it?`);
    await expect(fs.locator(".hint")).toHaveText(HINT);
    await expect(page.locator("#view")).not.toContainText("charity's values check");
    expect(await page.evaluate(() => checkLine(CHECKS[4]))).toBe(`You would be comfortable if your ${who} knew you used it.`);
  }
  // The register download keeps the register's own column name.
  expect(await page.evaluate(() => registerRows()[0])).toContain("Happy to say in public that we use it");
});

test("1d: the account question's second answer gives an example, not a line that reads like a third answer", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "canva", a: {} }]);
  await page.evaluate(() => go(3));
  const k = await page.evaluate(() => state.tools[0].key);
  await expect(page.locator(`label[for="account-${k}-1"]`)).toHaveText("One person's (for example, a personal Gmail)");
  await expect(page.locator(`label[for="account-${k}-1"] small`)).toHaveCount(0);
  await expect(page.locator("#view")).not.toContainText("Their own account, used for work");
});

test("1d: the rules question asks one thing, with the same stored answers, so old saved answers still show", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "canva", a: {} }]);
  await page.evaluate(() => { state.how = { rule: "Some of them" }; state.howPage = true; go(3); state.howPage = true; render(); });
  const fs = page.locator("fieldset.q", { has: page.locator('input[name="how-rule"]') });
  await expect(fs.locator("legend")).toHaveText("Which of these have agreed rules: accounts, AI and bringing in new tools?");
  expect(await fs.locator("label").allInnerTexts()).toEqual(["All three", "Some of them", "None of them"]);
  expect(await fs.locator("input").evaluateAll((is) => is.map((i) => i.value))).toEqual(["Yes", "Some of them", "No"]);
  await expect(fs.locator('input[value="Some of them"]')).toBeChecked();
  await fs.locator("label", { hasText: "None of them" }).click();
  expect(await page.evaluate(() => state.how.rule)).toBe("No");
  // A file saved before keeps its answer.
  expect(await page.evaluate(() => stateFromFile(JSON.stringify({ app: "stack-check", state: { v: 7, how: { rule: "Yes" }, tools: [{ name: "X" }] } })).how.rule)).toBe("Yes");
});

test("1d: More questions are in labelled groups, each with what it unlocks and how many questions", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "canva", a: { depend: "Critical" } }]);
  await page.evaluate(() => go(3));
  await page.locator("details.moredetail > summary").click();
  const heads = await page.locator("details.moredetail .sect > :is(h2,h3)").allInnerTexts();
  expect(heads.map((h) => h.replace(/\s+/g, " ").toLowerCase())).toEqual([
    "about this tool (2 questions)", "costs and renewals (5 questions)", "where information is kept (some answers filled in from the supplier's pages: check them) (7 questions)",
    "people and the supplier (5 questions)", "values (4 questions)",
  ].map((h) => h.toLowerCase()));
  // 9 Dec brand round (W48-19): "Unlocks" (a banned word) is "Used for"; the class name stays.
  const unlocks = await page.locator("details.moredetail .unlocks").allInnerTexts();
  for (const u of unlocks) expect(u).not.toMatch(/unlock/i);
  expect(unlocks[1]).toBe("Used for your renewal list (Coming up) and the yearly cost in the results.");
  expect(unlocks[2]).toBe("Used for the map, and counts towards Someone in charge and Free to leave.");
  expect(unlocks[4]).toBe("Used for the Fits our values check: it can show OK only once the three concern questions here and the question above are answered.");
});

// ---------- After the advisor's review ----------
test("1a-1: the tool's card in Every action, in order points to the note when its step does not cover a Problem it names", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "microsoft-365", a: { owner: "", account: "Organisation", admins: "One person", depend: "Critical", data: "Personal", signin: "No", copy: "No", value: "Green", fits: "Yes" } }]);
  await page.evaluate(() => go(4));
  const card = page.locator("ol.prio > li", { has: page.locator(":is(h2,h3)", { hasText: "Microsoft 365" }) });
  await expect(card.locator(".gapref")).toHaveText("This step does not cover every Problem above. See What comes after the first fix."); // 9 Dec design review (W48-19): warmer words
  await expect(card.locator('.gapref a[href="#gaps"]')).toHaveCount(1);
  await expect(page.locator("#gaps")).toHaveCount(1);
});

test("1a-2: a sole trader's How I work card has one time too", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "canva", a: {} }], "sole");
  await page.evaluate(() => { state.how = { rule: "No" }; go(4); });
  const card = page.locator("ol.prio > li", { has: page.locator(":is(h2,h3)", { hasText: "Agree how I work" }) });
  await expect(card).toContainText("Start this week");
  await expect(card).toContainText("This week: write three short rules for yourself");
  await expect(card).not.toContainText("This month");
});

test("1a-8: the delete warning is not printed", async ({ page }) => {
  await fresh(page);
  await ownList(page, [{ lib: "canva", a: {} }]);
  await page.evaluate(() => go(4));
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".dangerzone")).toBeHidden();
  await page.emulateMedia({ media: "screen" });
  await expect(page.locator(".dangerzone")).toBeVisible();
});

// 9 Dec design review (W48-19, item 16): the all-tools grid is retired (Paul, 9 Dec 2026); its values column is
// checked, like for like, on question-first's values question.
test("1d: question-first's values question names who would know, by organisation", async ({ page }) => {
  await fresh(page);
  for (const [org, who] of [["nonprofit", "supporters"], ["cci", "audiences"], ["sole", "clients"]]) {
    await ownList(page, [{ lib: "canva", a: {} }, { lib: "xero", a: {} }], org);
    await page.evaluate(() => go(3));
    await page.click("#toQF");
    await page.evaluate(() => { state.qf = "fits"; render(); });
    await expect(page.locator("#qfH")).toHaveText(`Would you be comfortable if your ${who} knew you used it?`);
    await expect(page.locator('#view .qftools input[name^="fits-"]').first()).toBeAttached();
    expect(await page.locator(".qftools").innerText()).toContain("Canva");
    await page.evaluate(() => { state.qmode = false; });
  }
});
