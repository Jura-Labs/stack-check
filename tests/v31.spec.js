// Technology Check 3.1, the simpler version (Paul, 1 Dec 2026): start with who it is for; three steps (Your tools,
// The questions, What to do); the essentials on screen and the rest in "More about this tool"; a one-screen
// "What to do" with the detail folded; What matters to us after the results; and the faults fixed with it
// (an empty card, device advice, the start-screen counts, the pause box on devices).
const { test, expect } = require("@playwright/test");
const { fresh, step, openDetail } = require("./helpers");

async function own(page, org, tools, extra) {
  await fresh(page);
  await page.evaluate(([org, tools, extra]) => {
    state = blank(); state.mode = "own"; state.org = org; state.loc = "UK"; state.home = "GB"; state.ccy = "GBP";
    state.tools = tools.map((x) => Object.assign(x.lib ? fromLib(BYID[x.lib]) : fromLib(x.custom), x.a || {}));
    Object.assign(state, extra || {});
    state.cur = 0; render();
  }, [org, tools, extra]);
}
const OK = { owner: "Office manager", account: "Organisation", admins: "Two or more", data: "Personal", signin: "Yes", recovery: "Yes", depend: "Important", terms: "Yes", where: "UK, EU or EEA", copy: "Yes", exp: "Yes", value: "Green" };
const ok = (a) => Object.assign({}, OK, a || {});
// 3.3: each h3 reads "<label> (<count>)": the label is in .when, and the count is checked here against the lines.
// A line is now a checkbox label then " (who)"; its textContent is the same words as before.
// W48-19 review (phase 2, item 4): a kind with no lines is shown as "None yet" (class empty); these read the kinds with lines.
const todo = async (page) => {
  const gs = await page.evaluate(() => [...document.querySelectorAll("section.todo .todogroup:not(.empty)")].map((g) => [g.querySelector(":is(h2,h3) .when").textContent, [...g.querySelectorAll("li")].map((l) => l.textContent), g.querySelector(":is(h2,h3)").textContent]));
  for (const [when, ls, h3] of gs) expect(h3, "3.3: the heading counts its lines").toBe(`${when} (${ls.length})`);
  return gs.map(([when, ls]) => [when, ls]);
};

// ---------- Start with who it is for ----------
test("the start screen's organisation, place and currency carry into the new list", async ({ page }) => {
  await fresh(page);
  await expect(page.getByRole("group", { name: "Who is this for?" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Where are you based?" })).toBeVisible();
  await page.locator('label[for="org-1"]').click(); // a cultural or creative organisation
  await page.locator('#view input[name="loc"][value="EU"]').evaluate((e) => e.click());
  await page.selectOption("#home", "DK");
  await expect.poll(() => page.evaluate(() => [state.org, state.loc, state.home, state.ccy])).toEqual(["cci", "EU", "DK", "DKK"]);
  await page.click("#startNew");
  await expect.poll(() => page.evaluate(() => [state.step, state.mode, state.org, state.loc, state.home, state.ccy])).toEqual([2, "own", "cci", "EU", "DK", "DKK"]);
  // Folded at the top of the list, named in the summary, and kept in this browser.
  const fold = page.locator('details[data-fold1="org"]');
  await expect(fold).not.toHaveAttribute("open", "");
  await expect(fold.locator("> summary")).toHaveText("For: A cultural or creative organisation, Denmark. Not right? Change this."); // 9 Dec fix round (W48-19, walk-through items 1 and 5: the country is named)
  await fold.locator("> summary").click();
  await expect(page.locator('input[name="org"][value="cci"]')).toBeChecked();
  await expect(page.locator("#home")).toHaveValue("DK");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem(KEY)));
  expect([saved.org, saved.loc, saved.home, saved.ccy]).toEqual(["cci", "EU", "DK", "DKK"]);
  // A change in the fold redraws its summary.
  await page.locator('label[for="org-2"]').click();
  await expect(page.locator('details[data-fold1="org"] > summary')).toHaveText("For: A sole trader or freelancer, Denmark. Not right? Change this."); // 9 Dec fix round (W48-19)
});

test("a currency chosen on the start screen is kept as chosen in the new list", async ({ page }) => {
  await fresh(page);
  await page.locator("#ccySum").click();
  await page.selectOption("#ccy", "SEK");
  await page.click("#startNew");
  expect(await page.evaluate(() => state.ccy)).toBe("SEK");
  // B1 (28 Oct 2026): a currency the person chose stays when they change where they are based.
  await page.locator('details[data-fold1="org"] > summary').click();
  await page.locator('#view input[name="loc"][value="EU"]').evaluate((e) => e.click());
  await expect.poll(() => page.evaluate(() => state.loc)).toBe("EU");
  expect(await page.evaluate(() => state.ccy)).toBe("SEK");
  await page.locator('#view input[name="loc"][value="UK"]').evaluate((e) => e.click());
  await expect.poll(() => page.evaluate(() => state.loc)).toBe("UK");
  expect(await page.evaluate(() => state.ccy)).toBe("SEK");
});

test("a currency chosen on the start screen stays chosen even when it is the place's own", async ({ page }) => {
  // Pounds chosen on purpose while based in the UK: B1 says a chosen currency stays when the place changes.
  await fresh(page);
  await page.locator("#ccySum").click();
  await page.selectOption("#ccy", "GBP");
  expect(await page.evaluate(() => !!state.ccyMine)).toBe(true);
  await page.click("#startNew");
  await page.locator('details[data-fold1="org"] > summary').click();
  await page.locator('#view input[name="loc"][value="EU"]').evaluate((e) => e.click());
  await expect.poll(() => page.evaluate(() => state.loc)).toBe("EU");
  expect(await page.evaluate(() => [state.ccy, !!state.ccyMine])).toEqual(["GBP", true]);
});

test("a returning visitor's start screen does not ask who it is for", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "xero" }]);
  await page.evaluate(() => { save(); go(0); });
  await expect(page.locator("#view .hero")).toContainText("Welcome back."); // 9 Dec design review (W48-19, item 9): the slogan is the heading
  await expect(page.locator('#view input[name="org"]')).toHaveCount(0);
});

// ---------- The step bar ----------
test("three steps: Your tools, The questions, What to do, with their titles", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "xero", a: OK }, { lib: "canva" }]);
  for (const [id, n, name, sub] of [["#nav1", 1, "Your tools", "Tools: 2 chosen"], ["#nav2", 2, "The questions", "1 of 2 answered"], ["#nav3", 3, "What to do", null]]) {
    await page.click(id);
    await expect(page).toHaveTitle(`Step ${n} of 3, ${name}: Technology Check`);
    await expect(page.locator(id)).toHaveAttribute("aria-current", "step");
    await expect(page.locator(id + " .lbl")).toContainText(name);
    if (sub) await expect(page.locator(id + " .sub")).toHaveText(sub);
  }
  expect(await page.$$eval("nav.steps button", (bs) => bs.map((b) => [b.id, b.dataset.step, b.querySelector(".short").textContent]))).toEqual([["nav1", "2", "Tools"], ["nav2", "3", "Questions"], ["nav3", "4", "To do"]]);
});

// ---------- The questions on screen, per kind ----------
const onScreen = (page) => page.evaluate(() => {
  const names = (root) => [...new Set([...root.querySelectorAll("input[type=radio], input[type=text], input:not([type]), input[type=number]")].map((e) => (e.name || e.id).replace(/-[^-]*-?[^-]*$/, "").replace(/-.*/, "")))];
  const sec = document.querySelector('section[aria-labelledby="askH"]').cloneNode(true);
  sec.querySelectorAll("details.moredetail").forEach((d) => d.remove());
  const more = document.querySelector("details.moredetail");
  return { screen: names(sec).sort(), more: more ? names(more).sort() : [], moreOpen: !!(more && more.open) };
});

test("questions on screen: a tool from the list, a tool added by hand, devices and an app", async ({ page }) => {
  await own(page, "nonprofit", [
    { lib: "xero", a: { signin: "No" } },
    { custom: { name: "Rota sheet", job: "Volunteer rota", k: "Software" }, a: { signin: "No" } },
    { lib: "win11" },
    { lib: "keepassxc" },
  ]);
  await step(page, 2);
  // A tool from the list: the essentials, no kind, no export or where (they are pre-filled, in the fold).
  let q = await onScreen(page);
  expect(q.screen).toEqual(["account", "admins", "copy", "data", "depend", "fits", "owner", "signin", "value"]);
  expect(q.more).toEqual(expect.arrayContaining(["based", "exp", "job", "kind", "terms", "where", "cost", "users", "hours", "renewal", "ai", "rights", "env", "approved", "whyhave", "access", "open"]));
  expect(q.moreOpen).toBe(false);
  // 3.2: the fold is "More questions (optional)".
  await expect(page.locator("details.moredetail > summary")).toHaveText("More questions (optional)");
  // A tool added by hand: the kind, export and where are on screen, once each, and not again in the fold.
  await page.click("#nextT");
  q = await onScreen(page);
  // 3.5 r3 (F15): and where the supplier is based (with the two countries for the map) beside where it is kept.
  expect(q.screen).toEqual(["account", "admins", "based", "copy", "data", "depend", "exp", "fits", "kind", "owner", "signin", "value", "where"]);
  for (const f of ["exp", "where", "kind", "based"]) expect(q.more, f).not.toContain(f);
  const k = await page.evaluate(() => state.tools[1].key);
  for (const f of ["exp", "where"]) await expect(page.locator(`input[name="${f}-${k}"]`).first()).toBeVisible();
  // Devices: the two device questions instead of sign-in, and no account recovery.
  await page.click("#nextT");
  q = await onScreen(page);
  expect(q.screen).toEqual(["account", "admins", "copy", "data", "depend", "enc", "fits", "owner", "upd", "value"]);
  // An app on our computers: no account.
  await page.click("#nextT");
  q = await onScreen(page);
  expect(q.screen).toEqual(["admins", "copy", "data", "depend", "fits", "owner", "signin", "value"]);
});

test("account recovery is asked on screen once two-step sign-in is Yes (the answer redraws the questions)", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "xero" }]);
  await step(page, 2);
  const k = await page.evaluate(() => state.tools[0].key);
  await expect(page.locator(`input[name="recovery-${k}"]`)).toHaveCount(0);
  await page.locator(`input[name="signin-${k}"][value="Yes"]`).evaluate((e) => e.click());
  await expect(page.locator(`input[name="recovery-${k}"]`).first()).toBeVisible();
  await expect(page.locator(`input[name="signin-${k}"][value="Yes"]`)).toBeFocused();
  await page.locator(`input[name="signin-${k}"][value="No"]`).evaluate((e) => e.click());
  await expect(page.locator(`input[name="recovery-${k}"]`)).toHaveCount(0);
});

test("More about this tool stays closed, even with answers in it, and remembers being opened", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "xero", a: { cost: 300, renewal: "April" } }, { lib: "canva" }]);
  await step(page, 2);
  await expect(page.locator("details.moredetail")).not.toHaveAttribute("open", "");
  await page.locator("details.moredetail > summary").click();
  await page.click("#nextT");
  await expect(page.locator("details.moredetail")).not.toHaveAttribute("open", "");
  await page.click("#prevT");
  await expect(page.locator("details.moredetail")).toHaveAttribute("open", "");
  // The "So far" lights and the reasons are no longer on the questions page.
  await expect(page.locator("#lightsRow")).toHaveCount(0);
  await expect(page.locator("#whyBox")).toHaveCount(0);
});

test("the pause box: personal information on a tool, not on devices or an app", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "xero", a: { data: "Personal" } }, { lib: "win11", a: { data: "Personal" } }, { lib: "keepassxc", a: { data: "Personal" } }, { lib: "canva", a: { data: "Internal" } }]);
  await step(page, 2);
  const pause = page.locator(".pause");
  await expect(pause).toHaveCount(1);
  // 3.2: plain English.
  await expect(pause.locator("b")).toHaveText("It holds people's details.");
  await expect(pause).toContainText("You need a written agreement with the supplier about people's information");
  for (let i = 1; i < 4; i++) {
    await page.click("#nextT");
    await expect(pause, `tool ${i + 1}`).toHaveCount(0);
  }
});

// ---------- One screen: What to do ----------
test("What to do: one line per card's action, under its kind, with who; the detail folded", async ({ page }) => {
  await own(page, "nonprofit", [
    { lib: "zoom", a: ok({ signin: "No" }) }, // Fix: two-step sign-in
    { lib: "trello", a: ok({ owner: "", where: "Elsewhere", based: "Elsewhere" }) }, // Fix: no owner
    { lib: "chatgpt", a: ok({ ai: "Yes", data: "Personal" }) }, // A decision for the trustees
    { lib: "sage-accounting", a: ok({ exp: "No", copy: "No" }) }, // This year
    { lib: "canva", a: OK }, // working well
  ]);
  await step(page, 3);
  const acts = await page.evaluate(() => state.tools.map(action));
  expect(acts).toEqual(["Fix it ourselves, now", "Fix it ourselves, now", "A decision for the trustees", "This year", "Keep"]);
  await expect(page.locator("#todoH")).toHaveText("What to do");
  // 3.2: "need attention", with how many are fine; plain-English steps; "No action needed:" for the tools that are fine.
  await expect(page.locator("section.todo p.lead")).toHaveText("1 of your 5 tools is fine. 4 need attention."); // 9 Dec design review (W48-19, item 10): what is fine first
  expect(await todo(page)).toEqual([
    ["Fix it ourselves, now", ["Zoom: Turn on two-step sign-in (MFA) for everyone, so a password alone is not enough. (Office manager)", "Trello: Name someone responsible. (Nobody yet)"]],
    ["A decision for the trustees", ["ChatGPT: The supplier uses information about people that you keep in it to train its AI. Take it to your trustees. (The trustees, with whoever runs the charity day to day)"]],
    ["This year", ["Sage Accounting: Keep your own copy of everything in it, and check you can open it. (Office manager)"]],
  ]);
  await expect(page.locator("section.todo")).toContainText("No action needed: Canva.");
  // Each line is the same step as its card in the detail.
  await openDetail(page);
  const cards = await page.$$eval("ol.prio > li:not([data-card])", (ls) => ls.map((l) => [l.querySelector(":is(h2,h3)").textContent, (l.querySelector("p.small b") || {}).textContent]));
  for (const [name, b] of cards.filter((c) => c[0] !== "ChatGPT")) {
    const line = (await todo(page)).flatMap((g) => g[1]).find((l) => l.startsWith(name + ": "));
    expect(line, name).toContain(b);
  }
  expect(cards.map((c) => c[0])).toEqual(["Zoom", "Trello", "ChatGPT", "Sage Accounting"]);
});

test("What to do: a tool whose only step is in a grouped card has no card of its own, and no empty card", async ({ page }) => {
  // Three tools with one admin each: one grouped card and one grouped line, and no tool card with nothing to do.
  await own(page, "nonprofit", ["xero", "canva", "trello"].map((lib) => ({ lib, a: ok({ admins: "One person" }) })));
  await step(page, 3);
  expect(await todo(page)).toEqual([["Fix it ourselves, now", ["Give a second person full access to Xero, Canva, Trello. (Whoever is responsible for each tool)"]]]);
  await openDetail(page);
  await expect(page.locator("ol.prio > li")).toHaveCount(1);
  await expect(page.locator("ol.prio > li :is(h2,h3)")).toHaveText("3 tools can only be managed by one person");
  for (const li of await page.locator("ol.prio > li").all()) await expect(li.locator("p.small b").first()).not.toHaveText("");
});

test("What to do: a tool whose steps are all in grouped cards has no empty card of its own", async ({ page }) => {
  // Zoom needs two-step sign-in (grouped with Slack) and a second admin (grouped with Canva): nothing is left for
  // a card of its own (fault fixed in 3.1: the card used to be shown with no step).
  await own(page, "nonprofit", [{ lib: "zoom", a: ok({ signin: "No", admins: "One person" }) }, { lib: "slack", a: ok({ signin: "No" }) }, { lib: "canva", a: ok({ admins: "One person" }) }]);
  await step(page, 3);
  expect(await page.evaluate(() => state.tools.map(action))).toEqual(["Fix it ourselves, now", "Fix it ourselves, now", "Fix it ourselves, now"]);
  expect(await todo(page)).toEqual([["Fix it ourselves, now", [
    // 3.2: plain English.
    "Turn on two-step sign-in (MFA) for everyone in Zoom, Slack, so a password alone is not enough. (Whoever is responsible for each tool)",
    "Give a second person full access to Zoom, Canva. (Whoever is responsible for each tool)",
  ]]]);
  await openDetail(page);
  const card = (name) => page.locator("ol.prio > li:not([data-card])", { has: page.locator(":is(h2,h3)", { hasText: new RegExp("^" + name + "$") }) });
  await expect(card("Zoom")).toHaveCount(0);
  for (const li of await page.locator("ol.prio > li").all()) await expect(li.locator("p.small b").first()).not.toHaveText("");
});

test("What to do: a card kept only for the person's own next step has its line too", async ({ page }) => {
  // As above, with a next step of Zoom's own: the card is kept to show it, so the one-screen list should name it.
  // 3.2: the line is now given (renderResults falls back to the person's own next step), so this passes; it was red
  // in 3.1 while the question for Paul (1 Dec 2026) was open.
  await own(page, "nonprofit", [{ lib: "zoom", a: ok({ signin: "No", admins: "One person", next: "Ask the office manager to set it up" }) }, { lib: "slack", a: ok({ signin: "No" }) }, { lib: "canva", a: ok({ admins: "One person" }) }]);
  await step(page, 3);
  await openDetail(page);
  const zoom = page.locator("ol.prio > li:not([data-card])", { has: page.locator(":is(h2,h3)", { hasText: /^Zoom$/ }) });
  await expect(zoom).toHaveCount(1);
  await expect(zoom).toContainText("Your next step: Ask the office manager to set it up");
  const lines = (await todo(page)).flatMap((g) => g[1]);
  expect(lines.filter((l) => l.startsWith("Zoom")), lines.join(" | ")).toHaveLength(1);
});

test("What to do: nothing to do, and no tool answered", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "canva", a: OK }, { lib: "xero", a: OK }]);
  await step(page, 3);
  await expect(page.locator("section.todo p.lead")).toHaveText("Both of your tools are working well. Look at this list again once a year."); // 3.5 r3 (F18). // 9 Dec, Paul's test of 3.8.0 (W48-19): "Both"
  expect(await todo(page)).toEqual([]);
  await expect(page.locator("section.todo")).not.toContainText("No action needed:"); // 3.2: was "Working well:"
  await own(page, "nonprofit", [{ lib: "canva" }]);
  await step(page, 3);
  // 9 Dec, Paul's test of 3.8.0 (W48-19): with no tool fully answered, What to do is one line, the banner, with Answer them.
  await expect(page.locator("section.todo p.lead")).toHaveCount(0);
  await expect(page.locator("#notYet")).toContainText("Answer the questions for at least one tool to see what to do.");
  await expect(page.locator("#notYet") /* 9 Dec design review (W48-19): after the plan now, in What to do */).toContainText("Canva is still to do."); // 9 Dec fix round (W48-19, walk-through item 9) // 3.5 r3 (F2) wording
});

test("What to do: a sole trader's lines are in their words", async ({ page }) => {
  await own(page, "sole", [{ lib: "zoom", a: ok({ owner: "Me", signin: "No" }) }, { lib: "chatgpt", a: ok({ owner: "Me", ai: "Yes", data: "Personal" }) }]);
  await step(page, 3);
  expect(await todo(page)).toEqual([
    // 3.2: plain English.
    ["Fix now", ["Zoom: Turn on two-step sign-in (MFA). (Me)"]],
    ["A decision for you", ["ChatGPT: The supplier uses information about people that you keep in it to train its AI. Decide whether you accept it. (You)"]],
  ]);
  await expect(page.locator("#copyBoardTop")).toHaveText("Copy a summary");
});

test("What to do: a Mission concern on a tool that needs a fix is a decision line of its own", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "chatgpt", a: ok({ ai: "Yes", data: "Personal", owner: "" }) }]);
  await step(page, 3);
  expect(await todo(page)).toEqual([
    // 3.2: plain English.
    ["Fix it ourselves, now", ["ChatGPT: Name someone responsible. (Nobody yet)"]],
    // 3.5 r3 (text review no. 4): "Ask your trustees to decide", not "Your trustees decide".
    ["A decision for the trustees", ["ChatGPT, after the fix above: The supplier uses information about people that you keep in it to train its AI. Ask your trustees to decide whether to accept that. (The trustees, with whoever runs the charity day to day)"]],
  ]);
});

test("What to do: a High priority moves its line up within its kind, never across kinds", async ({ page }) => {
  // Mailchimp: one admin (Staying in control). Zoom: no two-step sign-in (information safe). Both Fix.
  await own(page, "nonprofit", [
    { lib: "zoom", a: ok({ signin: "No" }) },
    { lib: "mailchimp", a: ok({ admins: "One person", data: "Internal" }) },
    { lib: "sage-accounting", a: ok({ exp: "No", copy: "No" }) },
  ]);
  await step(page, 3);
  const order = async () => (await todo(page)).map(([k, ls]) => [k, ls.map((l) => l.split(":")[0])]);
  expect(await order()).toEqual([["Fix it ourselves, now", ["Zoom", "Mailchimp"]], ["This year", ["Sage Accounting"]]]);
  await page.evaluate(() => { state.prio = { independence: "High" }; render(); });
  expect(await order()).toEqual([["Fix it ourselves, now", ["Mailchimp", "Zoom"]], ["This year", ["Sage Accounting"]]]);
  // Money as the only High priority still cannot put This year above a fix.
  await page.evaluate(() => { state.prio = { money: "High" }; render(); });
  expect((await order()).map((g) => g[0])).toEqual(["Fix it ourselves, now", "This year"]);
});

test("What to do: Copy summary copies the same summary as the detail's button", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "zoom", a: ok({ signin: "No" }) }]);
  await page.evaluate(() => { window.__copied = []; Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: (t) => { window.__copied.push(t); return Promise.resolve(); } } }); });
  await step(page, 3);
  await expect(page.locator("#copyBoardTop")).toHaveText("Copy summary for your trustees");
  await page.click("#copyBoardTop");
  await expect(page.locator("#copiedTop")).toHaveText("Copied. Paste it where you need it.");
  expect(await page.evaluate(() => window.__copied[0] === board())).toBe(true);
  // Without a clipboard, the text is shown to copy by hand, next to the button that was used.
  await page.evaluate(() => { Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined }); });
  await page.click("#copyBoardTop");
  await expect(page.locator("#copyAreaTop")).toBeVisible();
  await expect(page.locator("#copyAreaTop")).toBeFocused();
  await expect(page.locator("#copiedTop")).toHaveText("Select all and copy the text below.");
});

// ---------- The detail fold ----------
test("the detail fold: closed at first, holds everything else, and stays open across redraws and visits", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "zoom", a: ok({ signin: "No" }) }, { lib: "canva", a: OK }]);
  await step(page, 3);
  const d = page.locator("details.detail");
  await expect(d).toHaveCount(1);
  await expect(d).toHaveAttribute("data-fold", "detail");
  await expect(d).not.toHaveAttribute("open", "");
  // 3.2: new summary text; the map has moved out of the fold.
  await expect(d.locator("> summary")).toHaveText("See the detail: results for each tool, who does what, and downloads");
  // Everything else that was on the results page before is inside it.
  for (const sel of [".tiles", "ol.prio", "#regH", "#dlCsv", "#saveFile", "#copyOwners", "#toData", 'details[data-fold="cmp"]']) {
    await expect(page.locator(sel).first(), sel).toBeHidden();
    expect(await page.locator("details.detail " + sel).count(), sel).toBeGreaterThan(0);
  }
  // Outside it: the health table, what to do, the map (3.2; in the fold "See how it fits together" since 3.5 r3, opened by
  // step()), the way back and print.
  // 9 Dec brand round (W48-19): with four tools or fewer the health table is hidden (each tool's block draws its checks), still outside the fold.
  for (const sel of ["section.todo", "#whereH", "#view svg.map", "#back2", "#printDecide", "#clearAll"]) await expect(page.locator(sel).first(), sel).toBeVisible();
  await expect(page.locator("section.health-s")).toBeHidden();
  for (const sel of ["#whereH", "svg.map", "section.health-s", "section.todo"]) expect(await page.locator("details.detail " + sel).count(), sel).toBe(0);
  await d.locator("> summary").click();
  await expect(page.locator(".tiles")).toBeVisible();
  await expect.poll(() => page.evaluate(() => state.foldDetail)).toBe(true);
  // A change inside redraws the page; the fold stays open, and is remembered in this browser.
  await page.evaluate(() => render());
  await expect(page.locator("details.detail")).toHaveAttribute("open", "");
  await page.reload();
  await page.click("#carryOn");
  await expect(page.locator("details.detail")).toHaveAttribute("open", "");
  await page.locator("details.detail > summary").click();
  await expect.poll(() => page.evaluate(() => state.foldDetail)).toBe(false);
});

// ---------- Device advice follows the answers ----------
test("device advice follows the answers, the same on the card, the line and the summary", async ({ page }) => {
  const D = { owner: "Office manager", account: "The organisation's", admins: "Two or more", depend: "Important", data: "Personal", copy: "Yes", value: "Green" };
  const cases = [
    // 3.2: plain English.
    [{ enc: "No", upd: "Yes" }, "Turn on device locking (BitLocker or FileVault) on every laptop and phone, so a lost one cannot be read."],
    [{ enc: "Some of them", upd: "Yes" }, "Turn on device locking (BitLocker or FileVault) on every laptop and phone, so a lost one cannot be read."],
    [{ enc: "Yes", upd: "No" }, "Some no longer get security updates: move them to a system that does, or replace them."],
    // W48-19 review (phase 2, item 3): one action per tick box: two parts are two lines on the plan and in the summary.
    [{ enc: "No", upd: "No" }, "Turn on device locking (BitLocker or FileVault) on every laptop and phone, so a lost one cannot be read. Some no longer get security updates: move them to a system that does, or replace them.",
      ["Turn on device locking (BitLocker or FileVault) on every laptop and phone, so a lost one cannot be read.", "Some no longer get security updates: move them to a system that does, or replace them."]],
    [{ enc: "Don't know", upd: "Yes" }, "Check each device is locked if lost (BitLocker or FileVault) and still gets updates."],
  ];
  for (const [a, want, parts] of cases) {
    await own(page, "nonprofit", [{ lib: "win11", a: Object.assign({}, D, a) }]);
    await page.evaluate(() => { const t = state.tools[0]; t.signin = deviceSignin(t); render(); });
    expect(await page.evaluate(() => [action(state.tools[0]), safety(state.tools[0])]), JSON.stringify(a)).toEqual(["Fix it ourselves, now", "Red"]);
    await step(page, 3);
    expect(await todo(page), JSON.stringify(a)).toEqual([["Fix it ourselves, now", (parts || [want]).map((p) => `Laptops on Windows 11: ${p} (Office manager)`)]]);
    await openDetail(page);
    await expect(page.locator("ol.prio > li p.small b").first()).toHaveText(want);
    for (const p of parts || [want]) expect(await page.evaluate(() => board())).toContain(`- Laptops on Windows 11: ${p}`);
  }
});
