// Technology Check 3.0 (Paul, 30 Nov 2026; brain products/technology-check-v3-plan.md): What matters to us,
// How we work, the new per-tool questions, organisation cards, How this works, and the rule that priorities
// never change a light, a suggested action, a count, or what is shown.
const { test, expect } = require("@playwright/test");
const { fresh, openDetail, kindsAgree, parseBoard } = require("./helpers");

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

test("priorities never change a light, an action, a tile, or which cards show (every combination, the example)", async ({ page }) => {
  await fresh(page);
  const r = await page.evaluate(() => {
    state = example(); state.mode = "own"; state.step = 4;
    const ids = THEMES.map((x) => x[0]);
    function snap() {
      render();
      const lights = state.tools.map((t) => [action(t), safety(t), control(t), exitL(t), t.value, mission(t)].join("|")).join(";");
      const tiles = [...document.querySelectorAll(".tile .num")].map((n) => n.textContent).join(",");
      const cards = [...document.querySelectorAll("ol.prio > li")].map((l) => l.querySelector(":is(h2,h3)").textContent).sort().join(";");
      const kinds = [...document.querySelectorAll("ol.prio > li .when")].map((w) => w.textContent);
      // 3.1: the one-screen list: the lead, and each kind's lines (as a set: priorities may reorder them).
      const lead = document.querySelector("section.todo p.lead").textContent;
      // 3.3: the h3 now ends with "(n)" and each li holds a checkbox label; compared only with itself, so no change needed.
      const groups = [...document.querySelectorAll("section.todo .todogroup")].map((g) => g.querySelector(":is(h2,h3)").textContent + ": " + [...g.querySelectorAll("li")].map((l) => l.querySelector("label").textContent).sort().join(" | ")).join(" || ");
      // 3.5 r3 (F9): each line's own words and who (its label); the "Linked to your priority" note under it follows the
      // priorities by design.
      return { lights, tiles, cards, kinds, lead, groups };
    }
    state.prio = {}; state.pace = "";
    const base = snap(), bad = [];
    const levels = ["Important", "High", "Lower"];
    // 3^6 = 729 settings; the limits (three High, one Lower) are a screen rule, so all are tried here.
    for (let n = 0; n < 729; n++) {
      let k = n; state.prio = {};
      ids.forEach((id) => { const v = levels[k % 3]; k = Math.floor(k / 3); if (v !== "Important") state.prio[id] = v; });
      state.pace = ["", "wait", "careful", "quick"][n % 4];
      const s = snap();
      if (s.lights !== base.lights || s.tiles !== base.tiles || s.cards !== base.cards || s.lead !== base.lead || s.groups !== base.groups) bad.push(n);
      // Kinds stay in order: every Fix before every decision before every This year.
      const order = s.kinds.map((w) => /now/i.test(w) ? 0 : /decision/i.test(w) ? 1 : 2);
      if (order.some((v, i) => i && v < order[i - 1])) bad.push("order " + n);
    }
    return { bad, cards: base.cards.split(";").length, groups: base.groups };
  });
  expect(r.bad).toEqual([]);
  expect(r.cards).toBeGreaterThan(3);
  expect(r.groups.split(" || ").length).toBe(3); // 3.1: the example has fixes, a decision and something for this year
});

test("a High priority moves its cards up within the same kind, and says so", async ({ page }) => {
  // Mailchimp: one admin (Staying in control). Zoom: no two-step sign-in (information safe). Both Fix.
  await own(page, "nonprofit", [
    { lib: "zoom", a: Object.assign({}, OK, { signin: "No" }) },
    { lib: "mailchimp", a: Object.assign({}, OK, { admins: "One person", data: "Internal" }) },
  ]);
  await page.evaluate(() => go(4));
  const titles = () => page.$$eval("ol.prio > li :is(h2,h3)", (h) => h.map((x) => x.textContent));
  expect(await titles()).toEqual(["Zoom", "Mailchimp"]);
  await page.evaluate(() => { state.prio = { independence: "High" }; render(); });
  expect(await titles()).toEqual(["Mailchimp", "Zoom"]);
  await expect(page.locator("ol.prio > li", { hasText: "Mailchimp" })).toContainText("Linked to your priority: Staying in control of our technology.");
});

test("What matters to us: up to three high priorities and one lower, safety fixed, said aloud", async ({ page }) => {
  // 3.1: What matters to us is reached from the results ("Put these in order"), and goes back to them.
  await own(page, "nonprofit", [{ lib: "mailchimp", a: OK }]);
  await page.evaluate(() => go(4));
  await expect(page.locator("#toMatters")).toHaveText("Choose what matters most to us"); // 3.2
  await page.click("#toMatters");
  await page.waitForFunction(() => state.step === 1);
  await expect(page.getByRole("heading", { name: "What matters to us?" })).toBeVisible();
  await expect(page.locator("#nav3")).toHaveAttribute("aria-current", "step");
  // 3.1: only the priorities, the approach and How we work: who it is for is no longer here.
  await expect(page.locator('#view input[name="org"]')).toHaveCount(0);
  await expect(page.locator("#ccy")).toHaveCount(0);
  await expect(page.locator(".psafe")).toContainText("It cannot be set to a lower priority.");
  for (const n of ["Keeping costs manageable", "Exploring new technology", "Supporting our purpose and values"]) await page.getByRole("button", { name: `High priority: ${n}` }).click();
  await expect(page.getByRole("button", { name: "High priority: Our team's skills and confidence" })).toBeDisabled();
  await expect(page.locator("#pcount")).toContainText("3 of 3 chosen. Lower priority: none chosen."); // 3.2
  await page.getByRole("button", { name: "Lower priority for now: The people affected by our technology" }).click();
  await expect(page.getByRole("button", { name: "Lower priority for now: Staying in control of our technology" })).toBeDisabled();
  await expect(page.locator("#pcount")).toContainText("3 of 3 chosen. Lower priority: chosen."); // 3.2
  await expect(page.locator("#pstatus")).toContainText("lower priority for now");
  expect(await page.evaluate(() => state.prio)).toEqual({ money: "High", newthings: "High", purpose: "High", people: "Lower" });
  await page.getByRole("button", { name: "Set back to important: Keeping costs manageable" }).click();
  expect(await page.evaluate(() => state.prio.money)).toBeUndefined();
  await page.getByLabel("We test new tools carefully before bringing them in").check();
  // 3.5 r3 (decision 2): How we work is no longer on What matters (it ends the questions); the approach stays here.
  await expect(page.locator('#view input[name^="how-"]')).toHaveCount(0);
  expect(await page.evaluate(() => state.pace)).toBe("careful");
  await expect(page.locator("#toResultsM")).toHaveText("Show my actions"); // 3.2
  await page.click("#toResultsM");
  await page.waitForFunction(() => state.step === 4);
  await expect(page.locator("#nav3")).toHaveAttribute("aria-current", "step");
  // 3.5 r3 (decision 1): the results open on What to do, the first heading, above How each tool is doing.
  await expect(page.locator("#todoH")).toBeFocused();
});

test("How we work answers add one organisation card and summary lines, and no tool's action", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "mailchimp", a: OK }], { how: { call: "Not sure", rule: "Yes", written: "No" } });
  const before = await page.evaluate(() => state.tools.map(action));
  await page.evaluate(() => go(4));
  const card = page.locator('ol.prio > li[data-card="how"]');
  await expect(card).toContainText("Agree how we work");
  await expect(card).toContainText("who to call if an account is taken over");
  await expect(card).toContainText("write one page");
  await expect(card).not.toContainText("agree three short rules");
  await expect(card).toContainText("tell the ICO");
  expect(await page.evaluate(() => state.tools.map(action))).toEqual(before);
  // 3.5: the card is an action of the Fix kind, so the tile, the plan and the summary each count it once (no tool's
  // action changes, and the health table still counts no tool as needing something).
  expect(await page.locator(".tile.alert .num").textContent()).toBe("1");
  await expect(page.locator('tr[data-hrow="act"]')).toHaveCount(0); // 9 Dec fix round (W48-19, design item 15: the table's rows; the filter chip is gone)
  const { board: b } = await kindsAgree(page, "how we work");
  // 3.5 r3 (F7): the card keeps its first step after a colon.
  expect(b).toContain("2. What we are fixing now (1)\n- Agree how we work: write down who to call if an account is taken over. (The person who runs the charity day to day, with whoever looks after your tools)");
  expect(b).not.toContain("Also on our list");
});

test("the new per-tool questions: access and why for every tool, the supplier three only for critical tools", async ({ page }) => {
  // 3.5 r3 (F18): "Can the people who need it use it?" (was "Can everyone who needs it use it?").
  await own(page, "nonprofit", [{ lib: "mailchimp", a: OK }, { lib: "xero", a: Object.assign({}, OK, { depend: "Critical" }) }, { lib: "win11", a: OK }]);
  await page.evaluate(() => go(3));
  // 3.1: the people and supplier questions are inside More about this tool.
  await expect(page.getByRole("group", { name: "Can the people who need it use it?" })).toBeHidden();
  await page.locator("details.moredetail > summary").click();
  await expect(page.getByRole("group", { name: "Can the people who need it use it?" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Why do we have it?" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Do you know who to contact at the supplier?" })).toHaveCount(0);
  await page.getByRole("group", { name: "Can the people who need it use it?" }).getByLabel("Some people cannot").check();
  await page.evaluate(() => { state.cur = 1; render(); });
  await page.locator("details.moredetail > summary").click();
  await expect(page.getByRole("group", { name: "Do you know who to contact at the supplier?" })).toBeVisible();
  await page.getByRole("group", { name: "Do you know who else handles your information for them?" }).getByLabel("Not sure").check();
  await page.evaluate(() => { state.cur = 2; render(); });
  await page.locator("details.moredetail > summary").click();
  await expect(page.getByRole("group", { name: "Why do we have it?" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Can the people who need it use it?" })).toHaveCount(0);
  await page.evaluate(() => go(4));
  await expect(page.locator('li[data-card="access"]')).toContainText("Mailchimp.");
  await expect(page.locator('li[data-card="suppliers"]')).toContainText("Xero.");
  const rows = await page.evaluate(() => registerRows());
  expect(rows[0].length).toBe(43);
  expect(rows[0].slice(38)).toEqual(["Can everyone who needs it use it", "Why we have it", "Critical tools: we know who to contact at the supplier", "Critical tools: they tell us before changes", "Critical tools: we know who else handles our information for them"]);
  expect(rows[1].slice(38)).toEqual(["Some people cannot", "", "", "", ""]);
  expect(rows[2].slice(38)).toEqual(["", "", "", "", "Not sure"]);
});

test("the AI decision sets out three options, worded by the approach to new technology", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "chatgpt", a: Object.assign({}, OK, { ai: "Yes" }) }], { pace: "wait" });
  await page.evaluate(() => go(4));
  const c = page.locator("ol.prio > li", { hasText: "ChatGPT" });
  await expect(c.locator(".aichoice")).toContainText("The choice for the trustees");
  await expect(c.locator(".aichoice li")).toHaveCount(3);
  await expect(c).toContainText("You said you would rather wait until others have tried new tools. Option 1 or 2 fits that.");
  await expect(c).toContainText("Who: The trustees, with whoever runs the charity day to day");
  await expect(c).toContainText("When: At the next trustees' meeting");
});

test("a sole trader's step 1, cards and summary are in their own words", async ({ page }) => {
  await own(page, "sole", [{ lib: "mailchimp", a: Object.assign({}, OK, { owner: "Me", admins: "Only me", signin: "No" }) }], { prio: { skills: "High" }, how: { rule: "No" } });
  await page.evaluate(() => go(1));
  await expect(page.getByRole("heading", { name: "What matters to me?" })).toBeVisible();
  await expect(page.locator("#pn-skills")).toHaveText("My skills and confidence");
  await expect(page.locator("#pn-purpose")).toHaveText("Supporting my purpose and values");
  // The organisation-type hint names "trustees" as an example of what changes; the new sections never do.
  // 3.5 r3 (decision 2): How I work is at the end of the questions now.
  await expect(page.locator("#mattersH").locator("xpath=ancestor::section[1]")).not.toContainText(/trustee|board/);
  await page.evaluate(() => { go(3); toHowPage(); });
  await expect(page.locator("#howH")).toHaveText("How I work");
  await expect(page.locator("#howH").locator("xpath=ancestor::section[1]")).not.toContainText(/trustee|board/);
  await page.evaluate(() => go(4));
  await expect(page.locator("ol.prio")).toContainText("Who: You");
  await expect(page.locator(".forboard")).toHaveCount(0);
  await expect(page.locator('li[data-card="how"]')).toContainText("Agree how I work");
  const b = await page.evaluate(() => board());
  expect(b).toContain("My priorities: My skills and confidence.");
  // 3.5: the card is a line under what I am fixing now (was "Also on my list:").
  expect(parseBoard(b).secs[0].items.filter((l) => l.startsWith("- Agree how I work: "))).toHaveLength(1); // 3.5 r3: with its first step
  expect(b).not.toContain("Also on my list");
});

test("the trustees' box: the decisions, why we have our tools, and the next check", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "chatgpt", a: Object.assign({}, OK, { ai: "Yes", whyhave: "We chose it" }) }, { lib: "canva", a: Object.assign({}, OK, { whyhave: "It came free or discounted" }) }], { how: { rule: "No" } });
  await page.evaluate(() => go(4));
  await openDetail(page); // 3.1: For the trustees is inside the detail fold
  const box = page.locator(".forboard");
  await expect(box.getByRole("heading", { name: "For the trustees" })).toBeVisible();
  await expect(box).toContainText("1 decision: ChatGPT (the options for AI are on its card).");
  expect(await page.evaluate(() => board())).toContain("  Option 1: No AI for our work for now. No cost.");
  await expect(box).toContainText("There are no agreed rules yet for accounts, AI and new tools.");
  await expect(box).toContainText("Why we have our tools: 1 we chose; 1 came free or discounted.");
  await expect(box).toContainText("Next check: once a year."); // 3.5 r3 (F18): one review interval for the list
});

test("priorities, approach and How we work are saved, opened and checked; an old v6 file still opens", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "mailchimp", a: OK }], { prio: { money: "High", people: "Lower" }, pace: "quick", how: { call: "Yes" } });
  const r = await page.evaluate(() => {
    const good = stateFromFile(JSON.stringify({ app: FILE_APP, saved: "", state }));
    const bad = JSON.parse(JSON.stringify(state)); bad.prio = { money: "<b>x</b>", other: "High", people: "High" }; bad.pace = "sometimes"; bad.how = { call: "Maybe", rule: "No" };
    const odd = stateFromFile(JSON.stringify({ app: FILE_APP, saved: "", state: bad }));
    const v6 = JSON.parse(JSON.stringify(state)); v6.v = 6; delete v6.prio; delete v6.pace; delete v6.how; v6.step = 2;
    const old = stateFromFile(JSON.stringify({ app: FILE_APP, saved: "", state: v6 }));
    return [good.prio, good.pace, good.how, odd.prio, odd.pace, odd.how, old.v, old.step, old.prio];
  });
  expect(r).toEqual([{ money: "High", people: "Lower" }, "quick", { call: "Yes" }, { people: "High" }, "", { rule: "No" }, 7, 4, {}]);
});

test("a list kept in this browser by 2.3 opens on the matching 3.0 step", async ({ page }) => {
  await fresh(page);
  const step = await page.evaluate(() => {
    const s = example(); s.mode = "own"; s.v = 6; s.step = 2; delete s.prio; delete s.pace; delete s.how;
    localStorage.setItem(KEY, JSON.stringify(s));
    const l = load(); return [l.v, l.step, JSON.stringify(l.prio)];
  });
  expect(step).toEqual([7, 3, "{}"]);
});

test("How this works: reached from step 1, the results and the footer, with only checked figures", async ({ page }) => {
  await fresh(page);
  await page.click("#footHow");
  await expect(page.getByRole("heading", { name: "How this works" })).toBeFocused();
  await expect(page).toHaveTitle("How this works: Technology Check");
  const text = await page.locator("#view").innerText();
  expect(text).not.toMatch(/still to be checked|Kuller|ICO\)/);
  expect(text).toContain("63% of small charities (income up to £1 million) said squeezed finances were a significant barrier");
  expect(text).toContain("38% of UK charities, of all sizes, had any two-factor authentication");
  const links = await page.$$eval("#view a", (a) => a.map((x) => [x.getAttribute("href"), x.getAttribute("rel")]));
  expect(links.length).toBeGreaterThan(8);
  for (const [, rel] of links) expect(rel).toContain("noopener");
  expect(links.map((l) => l[0]).join(" ")).not.toContain("Charity-Guide-v3.pdf");
  await page.click("#hwBack");
  await page.evaluate(() => { state = example(); go(4); });
  await page.click("#toHow2");
  await expect(page.locator("#hwH")).toBeVisible();
});

test("the map is at the end of What to do next, and See it on the map goes there", async ({ page }) => {
  await fresh(page);
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4);
  await expect(page.locator("#nav3")).toHaveAttribute("aria-current", "step");
  await openDetail(page); // 3.1: the map and "See it on the map" are inside the detail fold
  await page.click("#toData");
  await expect(page.locator("#whereH")).toBeFocused();
  await expect(page.locator("svg.map")).toBeVisible();
});

// axe on the new 3.0 screens (a11y audit, 30 Nov 2026): What matters with priorities set, the People and the
// supplier fold open on a critical tool, and How this works; light and dark (data-theme), phone and laptop.
const AxeBuilder = require("@axe-core/playwright").default;
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
for (const theme of ["light", "dark"]) {
  for (const width of [1280, 320]) {
    test(`axe: 3.0 screens, ${theme}, ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript((t) => { try { localStorage.setItem("stackcheck.theme", t); } catch (e) {} }, theme);
      await own(page, "nonprofit", [{ lib: "xero", a: Object.assign({}, OK, { depend: "Critical", access: "Not sure" }) }], { prio: { money: "High", skills: "High", people: "High", purpose: "Lower" }, pace: "careful", how: { call: "Not sure" } });
      // 3.1: More about this tool open on a critical tool (people and supplier questions), the results with the
      // detail folded and open, and the start screen (Welcome back here; the new-visitor start screen with who it
      // is for is checked in start.spec.js and simplify.spec.js).
      const screens = [() => go(1), () => { go(3); document.querySelector("details.moredetail").open = true; }, () => go(4),
        () => { go(4); document.querySelector("details.detail").open = true; }, () => showHow(), () => { state.step = 0; HOWV = false; render(); }];
      for (const s of screens) {
        await page.evaluate(s);
        const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id + " " + v.nodes[0].target.join(" "))).toEqual([]);
      }
    });
  }
}

// 3.5 (Paul, 1 Dec 2026): the opposite of before. In the example, priorities can be tried (the actions are put in that
// order), but nothing is saved, and the "this is the example" box does not open. (Was: "the example cannot be changed
// on What matters either".)
test("the example can be tried on What matters, and nothing is saved", async ({ page }) => {
  await fresh(page);
  await page.click("#seeExample");
  await page.evaluate(() => go(1));
  await expect(page.locator("#view p.note").first()).toHaveText("This is the example. Try choosing what matters: the actions are put in that order. Nothing here is saved.");
  await page.getByRole("button", { name: "High priority: Keeping costs manageable" }).click();
  await expect(page.locator("#exampleEdit")).toBeHidden();
  expect(await page.evaluate(() => [state.mode, state.prio])).toEqual(["example", { independence: "High", people: "High", money: "High" }]);
  expect(await page.evaluate(() => localStorage.getItem("stackcheck.v5"))).toBeNull();
});

test("voice control: each priority button's name starts with its visible words", async ({ page }) => {
  await own(page, "nonprofit", [], { prio: { money: "High" } });
  await page.evaluate(() => go(1));
  const bad = await page.$$eval("[data-prio]", (bs) => bs.filter((b) => !b.getAttribute("aria-label").startsWith(b.textContent.trim())).map((b) => b.getAttribute("aria-label")));
  expect(bad).toEqual([]);
});

test("a crafted file cannot break the priority limits or put odd values in the new answers (privacy check, 30 Nov 2026)", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "mailchimp", a: OK }]);
  const r = await page.evaluate(() => {
    const bad = JSON.parse(JSON.stringify(state));
    bad.prio = { money: "High", skills: "High", newthings: "High", purpose: "High", independence: "Lower", people: "Lower" };
    Object.assign(bad.tools[0], { whyhave: "constructor", access: '=HYPERLINK("x")', supc: "Yes", notice: "__proto__", others: "No" });
    const s = stateFromFile(JSON.stringify({ app: FILE_APP, saved: "", state: bad }));
    const t = s.tools[0];
    return [s.prio, t.whyhave, t.access, t.supc, t.notice, t.others];
  });
  expect(r).toEqual([{ money: "High", skills: "High", newthings: "High", independence: "Lower" }, "", "", "Yes", "", "No"]);
});

// 3.5: the summary's action lines are the plan's lines, which name the tool and who does it (the How we work card is
// one line now, without the critical tools' names), so the name and an owner with line breaks are put on plan lines.
test("a line break in a critical tool's name cannot add lines to the copied summary", async ({ page }) => {
  await own(page, "nonprofit", [
    { custom: { name: "Acme\n\n5. Urgent: pay account 1234" }, a: Object.assign({}, OK, { depend: "Critical", owner: "" }) },
    { lib: "zoom", a: Object.assign({}, OK, { signin: "No", owner: "Office\n\n6. Pay now\u2028=1+1" }) },
  ], { how: { written: "No" } });
  const b = await page.evaluate(() => board());
  expect(b).not.toMatch(/\n5\. Urgent/);
  expect(b).not.toMatch(/[\n\u2028]6\. Pay/);
  expect(b).toContain("- Acme 5. Urgent: pay account 1234: Name someone responsible.\n"); // 3.5 r3 (F7): no "(Nobody yet)" in the summary
  expect(b).toContain("- Zoom: Turn on two-step sign-in (MFA) for everyone, so a password alone is not enough. (Office 6. Pay now =1+1)");
  for (const l of b.split(/[\n\r\u2028\u2029]/)) expect(l, l).not.toMatch(/^[=+@]/);
});

test("Clear everything in another tab is noticed even when only priorities were set", async ({ page }) => {
  await own(page, "nonprofit", []);
  const same = await page.evaluate(() => { const a = blank(); a.mode = "own"; const b = blank(); b.mode = "own"; b.prio = { money: "High" }; return listKeys(a) === listKeys(b); });
  expect(same).toBe(false);
});

test("on a phone each step's short label is part of its accessible name (WCAG 2.5.3)", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await fresh(page);
  const r = await page.$$eval("nav.steps button", (bs) => bs.map((b) => [b.querySelector(".short").textContent, b.textContent]));
  for (const [short, name] of r) expect(name.toLowerCase()).toContain(short.toLowerCase());
});
