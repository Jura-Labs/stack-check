// Scenario tests: small lists of tools for different organisations, with the
// five lights and the suggested action for every tool WORKED OUT BY HAND from
// the rules (assets/scoring.js, register v2.2, and the stack-check-parity
// skill), written here as literals. Nothing in this file calls the app's own
// scoring functions to get an expected value. Each scenario is loaded into the
// real page, and every view is checked against the literals and against each
// other: step 2 "So far", step 3 tiles, "What to do", reasons, owners, the
// register table, the "Where your data lives" summary, board(), the CSV and
// registerRows(), and on step 4 the zones, the map pins and the map table.
//
// A test marked test.fail() documents a BUG in the app: it states what the rules
// say should happen, and fails because the app does something else. (None at
// present: the six found on 30 September were fixed and are now normal tests.)
const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const { fresh, step, openDetail, kindsAgree } = require("./helpers");

// ---------- Assertion counting (optional: SC_ASSERT_LOG=/path/file) ----------
let N = 0;
test.beforeEach(() => { N = 0; });
test.afterEach(({}, info) => {
  if (process.env.SC_ASSERT_LOG) fs.appendFileSync(process.env.SC_ASSERT_LOG, info.title + "\t" + N + "\t" + info.status + "\n");
});
function soft(v, msg) { N++; return expect.soft(v, msg); }

// ---------- Answer values, as the page stores them ----------
const EU = "UK, EU or EEA", ELSE = "Elsewhere", DK = "Don't know", EUR = "UK or Europe";
// Every answer healthy: Safety, Control, Exit and Value green, Mission not checked, Keep.
const GOOD = { owner: "Office manager", account: "Organisation", admins: "Two or more", depend: "Important", data: "Internal", signin: "Yes", where: EU, based: EUR, terms: "Yes", exp: "Yes", copy: "Yes", value: "Green" };
const g = (x) => Object.assign({}, GOOD, x || {});
// Devices: two plain questions (enc, upd) make the Safety answer (signin).
const DEV = { owner: "Office manager", account: "Organisation", admins: "Two or more", depend: "Important", data: "Internal", enc: "Yes", upd: "Yes", signin: "Yes", copy: "Yes", value: "Green" };
const d = (x) => Object.assign({}, DEV, x || {});

// Light codes: G green, A amber, R red, N not checked, - not answered. Order: Safety Control Exit Value Mission.
const WORD = { G: "Green", A: "Amber", R: "Red", N: "not checked", "-": "not answered" };
// Register v2.3: the badge on each "What to do" item is the action itself (the decision words follow the organisation).
const LISTED = new Proxy({}, { get: (o, a) => (!a || a === "Keep" ? null : a) });
const NOBODY = "Nobody yet: name an owner"; // the owners section's heading (ownerTasks), unchanged in 3.2
// 3.2: a "What to do" line for a tool with nobody responsible says "(Nobody yet)".
// 3.5 r3 (F18): "backup sign-in codes" (was "recovery codes"); a sole trader's codes card is labelled This year (was Plan for it).
const NOBODY_LINE = "Nobody yet";
const ORDER = ["Fix it ourselves, now", "Fix now", "A decision for the trustees", "A decision for the board", "A decision for the team", "A decision for you", "This year"];
// What the tool shows: a sole trader reads "Fix now" (Paul, 30 Nov 2026); the CSV keeps the register's words.
// 3.2: ACT("Keep") is "No action needed" (was "Working well").
const SHOW = (sc, a) => (sc.org === "sole" && a === "Fix it ourselves, now" ? "Fix now" : a === "Keep" ? "No action needed" : a);
const CONTROL_REASONS = ["Nobody is responsible for it.", "It is in one person's name.", "It is in your personal account.", "Only one person has full access.", "You are not sure who has full access.", "You are not sure where the information is kept.", "The platform does not say where it keeps information.", "No written agreement about people's information is recorded.", "Sensitive data with a supplier or storage outside", "Personal data stored outside"];
// 3.2: the plain-English reasons (why() in assets/app.js).
const SAFETY_REASONS = ["a password alone gets in", "needs more than a password to get in", "devices are not locked if lost", "A password alone gets in"];
const EXIT_REASONS = ["You can only download some of the information.", "You may not be able to get your information out.", "You have no spare copy you have tried"];
// 3.5 (flow review): the five checks have one set of names everywhere (checkName in assets/app.js): the "So far" row,
// the register's minis and the health table. A sole trader's second check is "Not just me".
// 3.5 r3 (decision 4): a sole trader reads "Fits my values".
const LABELS = (sc) => ["Safe to use", sc.org === "sole" ? "Not just me" : "Someone in charge", "Free to leave", "Worth the cost", sc.org === "sole" ? "Fits my values" : "Fits our values"];
// 3.5 r3 (F18): the register table's minis say OK, Check and Problem, as the health table does (the CSV keeps the register's words).
const MINI = { G: "OK", A: "Check", R: "Problem", N: "not checked", "-": "not answered" };
const MISSION_REASONS = ["It does not fit your mission.", "A serious human rights concern.", "A serious environmental concern.", "The supplier uses information about people that you keep in it to train its AI."];

// 3.1: device advice follows the answers (deviceStep). Worked out by hand: encryption No or Some of them asks to
// switch it on; updates No asks to upgrade or replace; both give both; otherwise a Not sure asks to check.
// 3.2: the plain-English device steps (deviceStep and nextStep in assets/app.js).
const ENC_STEP = "Turn on device locking \\(BitLocker or FileVault\\) on every laptop and phone, so a lost one cannot be read\\.", UPD_STEP = "Some no longer get security updates: move them to a system that does, or replace them\\.";
const CHECK_STEP = "Check each device is locked if lost \\(BitLocker or FileVault\\) and still gets updates\\.";
function DEVICE_STEP(a) {
  if (!a || (!a.enc && !a.upd)) return new RegExp("^(" + [ENC_STEP + "( " + UPD_STEP + ")?", UPD_STEP, CHECK_STEP].join("|") + ")");
  const want = [];
  if (a.enc === "No" || a.enc === "Some of them") want.push(ENC_STEP);
  if (a.upd === "No") want.push(UPD_STEP);
  return new RegExp("^" + (want.length ? want.join(" ") : CHECK_STEP));
}

// ---------- Loading a scenario into the page ----------
async function load(page, sc) {
  await fresh(page);
  if (sc.example) {
    await page.click("#seeExample");
    await expect.poll(() => page.evaluate(() => state.step)).toBe(4); // 3.0: the results are step 4
    return;
  }
  const plain = { org: sc.org, loc: sc.loc, home: sc.home, ccy: sc.ccy, tools: sc.tools.map((t) => ({ lib: t.lib || null, custom: t.custom || null, a: t.a || {} })) };
  await page.evaluate((sc) => {
    // The organisation is set first: some pre-fills depend on it (Microsoft 365 outside the UK).
    state = { v: 6, showLaw: true, org: sc.org, loc: sc.loc, home: sc.home, ccy: sc.ccy, mode: "own", step: 1, cur: 0, jcur: 0, tools: [], journeys: [] };
    state.tools = sc.tools.map((s) => Object.assign(s.lib ? fromLib(BYID[s.lib]) : fromLib(s.custom), s.a));
    render();
  }, plain);
}

// ---------- Reading the views ----------
async function readStep2(page, i) {
  return page.evaluate((i) => {
    state.cur = i; render();
    const tx = (e) => (e ? e.textContent.replace(/\s+/g, " ").trim() : null);
    // 3.1: the "So far" lights row and the why list are no longer on the questions page. The same rendering
    // (lightsRow, whyList) is read off the page instead, so every hand-worked light and reason is still checked.
    const off = document.createElement("div");
    off.innerHTML = '<div id="lr">' + lightsRow(state.tools[i]) + '</div><div id="wb">' + whyList(state.tools[i]) + "</div>";
    return {
      name: tx(document.querySelector("#askH")),
      onPage: !!(document.querySelector("#lightsRow") || document.querySelector("#whyBox")),
      lights: [...off.querySelectorAll("#lr .light")].map(tx),
      suggested: tx(off.querySelector("#lr b")),
      why: [...off.querySelectorAll("#wb li")].map(tx),
      // 3.5: the reasons by check, to see that every amber or red check has one.
      byCheck: why(state.tools[i]),
    };
  }, i);
}

async function readStep3(page) {
  return page.evaluate(() => {
    const tx = (e) => (e ? e.textContent.replace(/\s+/g, " ").trim() : null);
    const sec = (id) => { const h = document.getElementById(id); return h ? h.closest("section") : null; };
    return {
      banner: tx(document.querySelector("#notYet span") /* 9 Dec design review (W48-19): after the plan now */),
      tiles: [...document.querySelectorAll(".tiles .tile")].map((t) => ({ label: tx(t.querySelector(".eyebrow")), num: Number(tx(t.querySelector(".num"))), sub: tx(t.querySelector(".small")) })),
      intro: tx(sec("prioH").querySelector("p.muted")),
      // 3.0: organisation cards (li[data-card]) are read on their own; items are the tool cards.
      all: [...document.querySelectorAll("ol.prio > li")].map((li) => tx(li.querySelector(".when"))),
      cards: [...document.querySelectorAll("ol.prio > li[data-card]")].map((li) => ({ id: li.dataset.card, title: tx(li.querySelector(":is(h2,h3)")), when: tx(li.querySelector(".when")), muted: tx(li.querySelector("p.small.muted")) })),
      items: [...document.querySelectorAll("ol.prio > li:not([data-card])")].map((li) => ({ text: tx(li), when: tx(li.querySelector(".when")), whenClass: li.querySelector(".when").className, title: tx(li.querySelector(":is(h2,h3)")), muted: tx(li.querySelector("p.small.muted")), bold: tx(li.querySelector("p.small b")) })),
      owners: [...document.querySelectorAll(".owners > .panel")].map((p) => ({ head: tx(p.querySelector(":is(h2,h3)")), items: [...p.querySelectorAll("li")].map((li) => ({ tool: tx(li.querySelector("b")).replace(/:$/, ""), text: tx(li), lvl: li.className })) })),
      noOwners: !!sec("ownH") && /No actions for anyone yet/.test(sec("ownH").textContent),
      summary: tx(sec("whereSumH").querySelector("p")),
      dups: sec("dupH") ? [...sec("dupH").querySelectorAll("li")].map(tx) : [],
      // 3.3: the glance tables also have class "reg"; the register is the one in the detail fold.
      reg: [...document.querySelectorAll("details.detail table.reg tbody tr")].map((tr) => ({ name: tx(tr.querySelector("td b")), minis: [...tr.querySelectorAll(".minis .light")].map(tx), act: tx(tr.querySelector('td[data-label="Suggested action"]')), owner: tx(tr.querySelector("td .small")) })),
      board: board(),
      rows: registerRows(),
      // 3.1: the one-screen "What to do", outside the detail fold.
      todo: {
        lead: tx(document.querySelector("section.todo p.lead")),
        // 9 Dec, Paul's test of 3.8.0 (W48-19): with no action of any kind, one line instead of three empty kinds.
        planEmpty: tx(document.querySelector("section.todo #planEmpty")),
        // 3.3: the h3 reads "<label> (<count>)"; the label is in .when, and count is the muted span.
        // W48-19 review (phase 2, item 4): kinds with no lines say "None yet" (class empty), counted in "none" below.
        none: [...document.querySelectorAll("section.todo .todogroup.empty")].map((g) => tx(g.querySelector(":is(h2,h3) .when")) + ": " + tx(g.querySelector("p.nonyet"))),
        groups: [...document.querySelectorAll("section.todo .todogroup:not(.empty)")].map((g) => ({ when: tx(g.querySelector(":is(h2,h3) .when")), count: tx(g.querySelector(":is(h2,h3) .muted")), lines: [...g.querySelectorAll("li")].map(tx) })),
        // 3.3: #planProgress is also a p.small in section.todo.
        // 3.5: also the "N actions across M tools" line and, in the example, a note; "No action needed:" is found by its words.
        fine: tx([...document.querySelectorAll("section.todo p.small")].find((p) => /^No action needed:/.test(p.textContent.trim())) || null),
        // 3.5: Worth a look, beside the plan: each tool with no action needed but an amber, with its first reason.
        worth: [...document.querySelectorAll("section.todo .worthlook li")].map((li) => ({ name: tx(li.querySelector("b")).replace(/:$/, ""), text: tx(li) })),
        // 9 Dec fix round (W48-19, design item 15): the filter chips are gone; the table's rows are counted instead.
        rows: [document.querySelectorAll("section.health-s tr[data-hrow]").length, document.querySelectorAll('section.health-s tr[data-hrow="act"]').length, document.querySelectorAll('section.health-s tr[data-hrow="ok"]').length],
        inFold: !!document.querySelector("details.detail section.todo"),
      },
    };
  });
}

async function readStep4(page) {
  return page.evaluate(() => {
    const tx = (e) => (e ? e.textContent.replace(/\s+/g, " ").trim() : null);
    return {
      zones: [...document.querySelectorAll(".strip .zone")].map((z) => ({ head: tx(z.querySelector(":is(h2,h3)")), tools: [...z.querySelectorAll(".tchip")].map((c) => tx(c).replace(/ \(supplier elsewhere\)$/, "")) })),
      pins: [...document.querySelectorAll("svg.map .m-pin")].map((p) => ({ title: tx(p.querySelector("title")), cls: p.getAttribute("class"), n: Number(tx(p.querySelector("text"))), cx: Number(p.querySelector("circle").getAttribute("cx")) })),
      table: [...document.querySelectorAll("details.maptable tbody tr")].map((tr) => ({ place: tx(tr.querySelector("th")), tools: tx(tr.querySelectorAll("td")[0]), law: tx(tr.querySelectorAll("td")[1]) })),
    };
  });
}

function parseCsv(text) {
  text = text.replace(/^﻿/, "");
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\r") { /* skip */ }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

async function readCsv(page) {
  await openDetail(page); // 3.1: the downloads are inside the detail fold
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#dlCsv")]);
  return parseCsv(fs.readFileSync(await dl.path(), "utf8"));
}

// Is `name` one of the tools listed in "Place: a, b, c"?
function pinHas(title, name) { const rest = title.slice(title.indexOf(": ") + 2); return (", " + rest + ", ").includes(", " + name + ", "); }
function inList(text, name) { return (", " + text.replace(/\.$/, "") + ", ").includes(", " + name + ", ") || (", " + text + ", ").includes(", " + name + " ("); }

// 3.0 WEIGHTS: within one kind of action, cards are ordered by the weight of the priorities they touch
// (matters.js). With no priority chosen, "Keeping people's information safe" counts 3 and every other theme 2;
// ties keep the order of 2.3. The themes of a tool, from its lights: red Safety, safe (and people if it holds
// personal data); no owner, independence; one admin, independence and safe; a personal account with personal
// data, safe and independence; red Mission, purpose and people (and newthings for an AI tool). On a This year
// tool: red Exit, independence and money; red Control, safe; and independence and money unless it holds personal
// data with red Control or Exit, or is critical with red Exit. The admin card counts independence and safe (5),
// the sign-in card safe and people (5).

// ---------- The checks, the same for every scenario ----------
async function run(page, sc) {
  const ml = sc.ml, T = sc.tools;
  // Sanity of the hand-worked literals themselves.
  const zc = { in: 0, out: 0, unk: 0, dev: 0 };
  T.forEach((t) => zc[t.zone]++);
  expect([zc.in, zc.out, zc.unk, zc.dev], "scenario literals: zone counts").toEqual(sc.zones);

  await load(page, sc);

  // 1. Step 2: the "So far" lights and "Suggested:" for every tool.
  await step(page, 2);
  for (let i = 0; i < T.length; i++) {
    const t = T[i], s2 = await readStep2(page, i);
    soft(s2.name, "step 2 heading").toBe(t.name);
    soft(s2.onPage, "3.1: no So far row or why list on the questions page").toBe(false);
    const labels = LABELS(sc); // 3.5: the checks' own names (was "Safety", "Control", "Exit", "Value", and Mission or Values)
    const want = labels.map((l, k) => { const c = t.L[k]; return "GAR".includes(c) ? l + " " + WORD[c] : l + ": " + WORD[c]; });
    soft(s2.lights, `step 2 lights for ${t.name}`).toEqual(want);
    // lightsRow (read off the page since 3.1) uses the 3.2 wording too.
    soft(s2.suggested, `step 2 Suggested for ${t.name}`).toBe(t.act ? (t.act === "Keep" ? "No action needed" : "Suggested: " + SHOW(sc, t.act)) : null);
    // Reasons agree with the lights: no reason for a light that is not raised.
    const has = (list) => s2.why.filter((w) => list.some((r) => w.includes(r)));
    if (t.L[0] === "G") soft(has(SAFETY_REASONS), `step 2: no Safety reason for green Safety (${t.name})`).toEqual([]);
    if (t.L[1] === "G") soft(has(CONTROL_REASONS), `step 2: no Control reason for green Control (${t.name})`).toEqual([]);
    if (t.L[2] === "G") soft(has(EXIT_REASONS), `step 2: no Exit reason for green Exit (${t.name})`).toEqual([]);
    if (t.L[4] !== "R") soft(has(MISSION_REASONS), `step 2: no Mission reason unless Mission is red (${t.name})`).toEqual([]);
    if (t.kind === "platform" || t.kind === "app") soft(s2.why, `step 2: ${t.name} is never "not sure where the data is stored"`).not.toContain("You are not sure where the information is kept.");
    if (t.kind === "platform" && t.a && (t.a.where === DK || !t.a.where) && t.L[1] === "A") soft(s2.why, `step 2: platform reason for ${t.name}`).toContain("The platform does not say where it keeps information.");
    for (const w of t.why2 || []) soft(s2.why.join(" | "), `step 2 reason for ${t.name}`).toContain(w);
    for (const w of t.noWhy2 || []) soft(s2.why.join(" | "), `step 2: no such reason for ${t.name}`).not.toContain(w);
    // 3.5 (flow review): every amber or red check has at least one reason (Value's reasons are in the health table).
    [["safety", 0], ["control", 1], ["exit", 2], ["mission", 4]].forEach(([k, i]) => {
      if ("AR".includes(t.L[i])) soft(s2.byCheck[k].length, `3.5: a reason for ${t.name}'s ${k} (${t.L[i]})`).toBeGreaterThan(0);
      else soft(s2.byCheck[k], `3.5: no ${k} reason for ${t.name} when it is not amber or red`).toEqual([]);
    });
  }

  // 2. Step 3 tiles.
  await step(page, 3);
  const s3 = await readStep3(page);
  const tile = (i) => s3.tiles[i] || {};
  // 3.5: "People's details"; the three action tiles count actions (the plan's lines, sc.plan), not tools.
  // 3.5 r3 (F2): the first tile counts the tools that are checked (fully answered), not every tool listed.
  soft(s3.tiles.map((x) => x.label), "tile labels").toEqual(["Tools checked", "People's details", SHOW(sc, "Fix it ourselves, now"), sc.decLabel, "This year"]);
  soft(s3.tiles.map((x) => x.num), "tile numbers").toEqual([T.filter((t) => t.act).length, sc.tiles.pers, ...sc.plan]);
  soft(tile(3).sub, "decision tile sub-label").toBe(sc.decSub || (sc.plan[1] === 1 ? "decision" : "decisions"));
  soft([tile(2).sub, tile(4).sub], "3.5: action tiles say actions").toEqual([sc.plan[0] === 1 ? "action" : "actions", sc.plan[2] === 1 ? "action" : "actions"]);
  // Literals: a decision line for each decision, and for each decision waiting on a fix.
  soft(sc.plan[1], "scenario literals: decisions = decisions + decisions after a fix").toBe(sc.board.dec + sc.board.also);
  soft(sc.tiles.dec, "scenario literals: the old decision tile counted the same").toBe(sc.plan[1]);
  if (sc.costLine) soft(tile(0).sub, "tools tile cost").toBe(sc.costLine);
  const unanswered = T.filter((t) => !t.act).length;
  // 3.5: a tool counts once its essential questions are answered. As the app words it: "tool is/tools are" follows
  // the number of tools, "it is/they are" the number not answered.
  // 3.5 r3 (F2): the tools not fully answered are named once, in the banner.
  const notYet = T.filter((t) => !t.act).map((t) => t.name);
  // 9 Dec fix round (W48-19, walk-through item 9): "X and Y are still to do."
  const andList = (a) => (a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a[0]);
  // 9 Dec, Paul's test of 3.8.0 (W48-19): with nothing answered at all, the banner is What to do's one line, and says what to do.
  soft(s3.banner, "not-answered banner").toBe(unanswered ? `${andList(notYet)} ${unanswered === 1 ? "is" : "are"} still to do.${T.some((t) => t.act) ? "" : " Answer the questions for at least one tool to see what to do."}` : null);

  // 3. "What to do".
  const groupItem = s3.items.find((x) => /can only be managed by one person|You are the only person/.test(x.title));
  // Two or more tools needing two-step sign-in share one card (complexity review, 30 Nov 2026).
  const signItem = s3.items.find((x) => /tools need two-step sign-in$/.test(x.title));
  // Fix round (audience item 8): two or more tools to fix with nobody responsible share one card.
  const ownerItem = s3.items.find((x) => /^Nobody is responsible for \d+ tools$/.test(x.title));
  const single = s3.items.filter((x) => x !== groupItem && x !== signItem && x !== ownerItem);
  if (sc.ownerGroup) {
    soft(!!ownerItem, "owner card present").toBe(true);
    if (ownerItem) {
      soft(ownerItem.title, "owner card title").toBe(sc.ownerGroup.title);
      soft(ownerItem.muted, "owner card names").toBe(sc.ownerGroup.names);
      soft(ownerItem.when, "owner card label").toBe("Fix it ourselves, now");
      soft(ownerItem.bold, "owner card next step").toBe("Name someone responsible for each.");
    }
  } else soft(ownerItem, "no owner card").toBeUndefined();
  if (sc.signGroup) {
    soft(!!signItem, "sign-in card present").toBe(true);
    if (signItem) {
      soft(signItem.title, "sign-in card title").toBe(sc.signGroup.title);
      soft(signItem.muted, "sign-in card names").toContain(sc.signGroup.names);
      soft(signItem.when, "sign-in card label").toBe("Fix it ourselves, now");
      soft(signItem.bold, "sign-in card next step").toContain(sc.signGroup.bold);
    }
  } else soft(signItem, "no sign-in card").toBeUndefined();
  if (sc.group) {
    soft(!!groupItem, "grouped admin card present").toBe(true);
    if (groupItem) {
      soft(groupItem.title, "group card title").toBe(sc.group.title);
      soft(groupItem.muted, "group card names").toBe(sc.group.names);
      soft(groupItem.when, "group card label").toBe(sc.group.when);
      soft(groupItem.bold, "group card next step").toContain(sc.group.bold);
      for (const l of sc.group.lines || []) soft(groupItem.text, "group card line").toContain(l);
      for (const t of T.filter((x) => x.kind === "app")) soft(inList(groupItem.muted || "", t.name), `app ${t.name} is never in the admin card`).toBe(false);
    }
  } else soft(groupItem, "no grouped admin card").toBeUndefined();
  // 3.0: cards of one kind are ordered by priority weight, so the group card is first only when nothing outweighs it.
  if (groupItem) soft(s3.items.indexOf(groupItem), "group card position").toBe(sc.groupAt || 0);
  let wantList = [];
  ORDER.forEach((w) => T.forEach((t) => { if (!t.group && !t.signGroup && LISTED[t.act] && SHOW(sc, t.act) === w) wantList.push([t.name, w]); }));
  // 3.0: where weight moves a card within its kind, the scenario gives the order, worked out by hand (see WEIGHTS).
  if (sc.order) wantList = sc.order.map((n) => [n, SHOW(sc, T.find((t) => t.name === n).act)]);
  // 3.0: across every card, tool and organisation, the kinds stay in order: Fix, then decisions, then This year.
  const kindOf = (w) => (/^Fix/.test(w) ? 0 : /^A decision/.test(w) ? 1 : 2);
  const kinds = s3.all.map(kindOf);
  soft(kinds.every((k, i) => !i || k >= kinds[i - 1]), `kinds in order: ${s3.all.join(" / ")}`).toBe(true);
  // 3.0: organisation cards. "costs" lists every answered tool whose Value is amber or red.
  const costly = T.filter((t) => t.act && "AR".includes(t.L[3])).map((t) => t.name);
  const wantCards = sc.orgCards || (costly.length ? ["costs"] : []);
  soft(s3.cards.map((c) => c.id).sort(), "organisation cards").toEqual([...wantCards].sort());
  const costs = s3.cards.find((c) => c.id === "costs");
  if (costs) {
    soft(costs.title, "costs card title").toBe("Review the tools that are not worth what they cost");
    soft(costs.when, "costs card label").toBe("This year");
    soft(costs.muted, "costs card names").toBe(costly.join(", ") + ".");
  }
  const how = s3.cards.find((c) => c.id === "how");
  if (how) soft(how.when, "how card label").toBe(SHOW(sc, "Fix it ourselves, now"));
  soft(single.map((x) => [x.title, x.when]), "What to do: tools, labels and order").toEqual(wantList);
  // 3.5 r3 (F18): the whole list is looked at again once a year.
  // W48-19 review (phase 5b): tools waiting for answers are said to be not checked yet, so nothing implies they are fine.
  const waitLine = unanswered ? ` ${unanswered === 1 ? "1 tool is" : unanswered + " tools are"} waiting for answers, and not checked yet.` : "";
  soft(s3.intro, "What to do intro").toBe((sc.nothing ? "Nothing needs attention. Look at this list again once a year, or when " + (sc.org === "sole" ? "you start" : "someone starts") + " using a new tool." : "Everything not listed here can stay as it is. Look at this list again once a year.") + waitLine);
  for (const t of T) {
    const it = single.find((x) => x.title === t.name);
    if (!it) continue;
    const bold = it.bold || "", why = it.muted || "";
    for (const s of t.step || []) soft(bold, `next step for ${t.name}`).toContain(s);
    for (const s of t.noStep || []) soft(bold, `next step for ${t.name} must not say`).not.toContain(s);
    for (const s of t.reasons || []) soft(why, `reasons for ${t.name}`).toContain(s);
    for (const s of t.noReasons || []) soft(why, `reasons for ${t.name} must not say`).not.toContain(s);
    // Invariants by kind and action.
    // With a sign-in card, a tool's sign-in step is in that card, and the tool is named there.
    if (t.act === "Fix it ourselves, now" && t.L[0] === "R" && sc.signGroup && t.kind !== "device") soft(inList((signItem && signItem.muted) || "", t.name), `${t.name} is in the sign-in card`).toBe(true);
    else if (t.act === "Fix it ourselves, now" && t.L[0] === "R") soft(bold, `Fix it ourselves, now with red Safety (${t.name})`).toMatch(t.kind === "device" ? DEVICE_STEP(t.a) : t.a && t.a.signin === DK ? /^Check (everyone|you) uses? two-step sign-in \(MFA\)/ : /^Turn on two-step sign-in \(MFA\)/); // 3.2 wording
    if (t.act === "Fix it ourselves, now" && t.L[0] !== "R") soft(bold, `no MFA step when Safety is not red (${t.name})`).not.toContain("two-step");
    if (t.kind === "platform" || t.kind === "app") {
      soft(bold, `${t.name}: never ask the supplier`).not.toContain("Ask the supplier"); // 3.2 wording
      soft(why, `${t.name}: never "not sure where"`).not.toContain("You are not sure where the information is kept.");
    }
    if (t.kind === "app") {
      // 3.2: the plain words for export ("download") and data location ("where the information is kept") are checked too.
      soft(bold + " " + why, `${t.name}: an app never mentions export or data location`).not.toMatch(/export|download|where the data|data is kept|information is kept|data location|supplier/i);
      soft(why, `${t.name}: an app never shows a personal-account reason`).not.toMatch(/personal account|one person's name/);
    }
    if (t.kind === "platform" && t.a && (t.a.where === DK || !t.a.where) && t.L[1] === "A") soft(why, `platform reason (${t.name})`).toContain("The platform does not say where it keeps information.");
    // pendingMission: Mission red and not approved. Only a Fix-now tool can carry one outside Decide.
    const pending = t.L[4] === "R" && !(t.a && t.a.approved);
    if (it.when !== "Decide" && !pending) soft(bold, `no Mission hand-off without a pending Mission (${t.name})`).not.toMatch(/Then (take|decide)/);
    // 3.5: "the values concern" in every organisation (was "the values concern" or "the values concern").
    if (!["A decision for the trustees", "A decision for the board", "A decision for the team", "A decision for you"].includes(it.when) && pending) soft(bold, `Mission red on a ${it.when} tool (${t.name})`).toContain(sc.org === "sole" ? `Then decide whether you accept the values concern.` : `Then take the values concern to your ${sc.tr}.`);
    if (t.L[4] !== "R") soft(bold, `no Mission hand-off without a red Mission (${t.name})`).not.toContain("concern");
    if (t.L[0] !== "R") soft(why, `no Safety reason in the list (${t.name})`).not.toMatch(/a password alone gets in|needs more than a password|devices are not locked/); // 3.2 wording
  }

  // 3.1 (Paul, 1 Dec 2026, "One screen + detail"): the one-screen list says the same as the cards.
  const td = s3.todo, answeredT = T.filter((t) => t.act), needT = answeredT.filter((t) => t.act !== "Keep");
  soft(td.inFold, "3.1: What to do is outside the detail fold").toBe(false);
  // 3.2 fix: "K are fine" counts the same tools that are named under "No action needed".
  // 3.4 (a11y pass): every tool with no action needed is counted and named, as the filter chip and the table do.
  const fineN = answeredT.filter((t) => t.act === "Keep").length;
  // 9 Dec, Paul's test of 3.8.0 (W48-19): two tools are "Both"; tools with nothing to do but a Check or Problem are "fine for now", and the lead
  // names those checks (from the hand-worked lights, L) and points to Worth a look. With nothing answered there is no lead.
  const andL = (a) => (a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a[0]);
  const looks = answeredT.filter((t) => t.act === "Keep").map((t) => ({ n: t.name, c: [...t.L].map((x, k) => (x === "A" || x === "R" ? LABELS(sc)[k] : null)).filter(Boolean) })).filter((x) => x.c.length);
  const nLook = looks.reduce((a, x) => a + x.c.length, 0), lookG = [];
  for (const x of looks) { const g = lookG.find((y) => y.k === x.c.join("|")); if (g) g.t.push(x.n); else lookG.push({ k: x.c.join("|"), c: x.c, t: [x.n] }); }
  const allOf = (n) => (n === 2 ? "Both" : `All ${n}`) + (unanswered ? " tools checked so far" : " of your tools");
  const planN = td.groups.reduce((a, g) => a + g.lines.length, 0), planS = planN > 1 ? `There are ${planN} things to plan for.` : planN ? "There is one thing to plan for." : "";
  soft(td.lead, "3.1: What to do lead").toBe(!answeredT.length ? null : needT.length
    // 3.2: "N of your M tools need attention. K are fine." (K left out when no tool is fine).
    // W48-19 review (phase 5b): with tools waiting for answers, the lead speaks of "the tools checked so far".
    ? (answeredT.length === 1 ? (unanswered ? "The tool checked so far needs attention." : "Your tool needs attention.") : (fineN ? `${fineN} of ${unanswered ? `the ${answeredT.length} tools checked so far` : `your ${answeredT.length} tools`} ${fineN === 1 ? "is" : "are"} fine. ${needT.length} need${needT.length === 1 ? "s" : ""} attention.` : `${answeredT.length === 2 ? "Both" : `All ${answeredT.length}`} tools ${unanswered ? "checked so far " : ""}need something. Start with the first ${td.groups.some((g) => g.when === SHOW(sc, "Fix it ourselves, now") && g.lines.length) ? "fix" : "action"} below.`)) // 9 Dec fix round (W48-19, walk-through item 3): relief when none is fine // 9 Dec design review (W48-19, item 10): what is fine first // 3.5 r3 (text review no. 2)
    : nLook ? `${answeredT.length === 1 ? (unanswered ? "The tool checked so far is" : "Your tool is") : `${allOf(answeredT.length)} are`} fine for now. ${nLook === 1 ? "1 check is" : `${nLook} checks are`} worth a look${lookG.length > 3 ? `, on ${looks.length} tools.` : `: ${lookG.map((g) => andL(g.c) + (answeredT.length === 1 ? "" : " for " + andL(g.t))).join("; ")}.`} ${looks.every((x) => td.worth.some((w) => w.name === x.n)) ? "See why, under Worth a look." : answeredT.length <= 4 ? "Each tool's checks are below, with Why." : "Each tool's checks are below."}${planS ? " " + planS : ""}`
    : `${answeredT.length === 1 ? (unanswered ? "The tool checked so far is working well." : "Your tool is working well.") : `${allOf(answeredT.length)} are working well.`} ${planS || "Look at this list again once a year."}`); // 3.5: one tool; 3.5 r3: "Your tool", "once a year"
  const fixL = SHOW(sc, "Fix it ourselves, now"), groupKind = (w) => (w === fixL ? 0 : w === sc.decLabel ? 1 : w === "This year" ? 2 : 9);
  soft(td.groups.map((g) => groupKind(g.when)).every((k, i, a) => k < 9 && (!i || k > a[i - 1])), `3.1: groups in order, once each: ${td.groups.map((g) => g.when).join(" / ")}`).toBe(true);
  // 3.3: each group's heading counts its lines.
  for (const g of td.groups) soft(g.count, `3.3: count in the ${g.when} heading`).toBe(`(${g.lines.length})`);
  // W48-19 review (phase 2, item 4): all three kinds show once a tool is checked; the empty ones say "None yet".
  // 9 Dec, Paul's test of 3.8.0 (W48-19): with no action of any kind, one line instead (Paul, 8 Dec 2026: with one action or more, all three show).
  soft(td.groups.length + td.none.length, "W48-19: three kinds of action shown").toBe(answeredT.length && planN ? 3 : 0);
  soft(td.planEmpty, "one line when there is no action").toBe(answeredT.length && !planN ? `Nothing to fix now, nothing for ${sc.org === "sole" ? "you" : "your " + (sc.org === "nonprofit" && sc.loc === "UK" ? "trustees" : "board")} to decide, and nothing planned for this year.` : null);
  for (const n of td.none) soft(n, "W48-19: an empty kind says None yet").toMatch(/: None yet$/);
  const allLines = td.groups.flatMap((g) => g.lines.map((l) => ({ when: g.when, l })));
  const toolLine = (name) => allLines.filter((x) => x.l.startsWith(name + ": "));
  for (const t of T) {
    const card = single.find((x) => x.title === t.name), ls = toolLine(t.name);
    if (!card) { soft(ls.map((x) => x.l), `3.1: no line for ${t.name}, which has no card`).toEqual([]); continue; }
    // W48-19 review (phase 2, item 3): one action per tick box. A step with several parts is one line per part, in order,
    // all under the card's kind and with the same who; read together they are the card's step, checked as one line below.
    soft(ls.length >= 1, `3.1: a line for ${t.name}, as one card`).toBe(true);
    const whoOf = (l) => (l.match(/ \([^()]*\)$/) || [""])[0], bare = (l) => l.replace(/Linked to your priorit.*$/, ""), tag = (l) => (l.match(/Linked to your priorit.*$/) || [""])[0];
    soft([...new Set(ls.map((x) => x.when + "|" + whoOf(bare(x.l))))].length, `W48-19: ${t.name}'s lines share a kind and a who`).toBe(ls.length ? 1 : 0);
    const ln = ls.length ? { when: ls[0].when, l: `${t.name}: ${ls.map((x) => bare(x.l)).map((l) => l.slice(t.name.length + 2, l.length - whoOf(l).length)).join(" ")}${whoOf(bare(ls[0].l))}${tag(ls[0].l)}` } : { when: "", l: "" };
    soft(ln.when, `3.1: ${t.name}'s line is under its card's kind`).toBe(card.when);
    // A line has the card's step, without "Then take the concern..." (that is a line of its own); a decision line
    // has the card's reasons and who takes it.
    if (ln.when !== sc.decLabel) for (const st of (t.step || []).map((x) => x.replace(/ ?Then (take|decide) .*$/, "")).filter(Boolean)) soft(ln.l, `3.1: ${t.name}'s line has its step`).toContain(st);
    else for (const r of (t.reasons || [])) soft(ln.l, `3.1: ${t.name}'s decision line has its reason`).toContain(r);
    if (ln.when !== sc.decLabel) soft(ln.l, `3.1: ${t.name}'s line is its card's step`).toContain((card.bold || "").replace(/ Then (take|decide) .*$/, ""));
    else soft(ln.l, `3.1: ${t.name}'s decision line`).toMatch(sc.org === "sole" ? /Decide whether you accept it\. \(You\)$/ : new RegExp(`Take it to your ${sc.tr}\\. \\(`));
    // Who: the tool's owner, or "Nobody yet" (not for a sole trader); a decision is the trustees' or board's.
    if (ln.when !== sc.decLabel && t.a && "owner" in t.a && !sc.example) soft(ln.l, `3.1: who for ${t.name}`).toMatch(t.a.owner ? new RegExp(`\\(${t.a.owner}\\)$`) : sc.org === "sole" ? /[^)]$/ : new RegExp(`\\(${NOBODY_LINE}\\)$`)); // 3.2: "(Nobody yet)"
    // A Mission concern waiting on a fix is a decision line of its own.
    const pending = t.act === "Fix it ourselves, now" && t.L[4] === "R" && !(t.a && t.a.approved);
    // 3.2: ", after the fix above: " (was ", once it is fixed: ").
    soft(allLines.filter((x) => x.l.startsWith(t.name + ", after the fix above: ")).map((x) => x.when), `3.1: decision once ${t.name} is fixed`).toEqual(pending ? [sc.decLabel] : []);
  }
  // Grouped cards are one line each, naming the same tools.
  // 3.2: "Turn on two-step sign-in (MFA)" or "Check two-step sign-in (MFA) is on, and turn it on where it is not,".
  const signLines = allLines.filter((x) => /^(Check two-step sign-in \(MFA\) is on, and turn it on where it is not,|Turn on two-step sign-in \(MFA\))( for everyone)? in /.test(x.l));
  soft(signLines.map((x) => x.when), "3.1: one sign-in line when there is a sign-in card").toEqual(signItem ? [fixL] : []);
  // 3.2: the names are followed by ", so a password alone is not enough.", so the card's closing full stop is dropped.
  if (signItem && signLines[0]) soft(signLines[0].l, "3.1: sign-in line names").toContain(" in " + signItem.muted.replace(/\.$/, "") + ", so a password alone is not enough.");
  if (groupItem) {
    const gl = allLines.filter((x) => /^(Give a second person full access to|Write down the backup sign-in codes for) /.test(x.l)); // 3.2 wording; 3.5 r3: "backup sign-in codes" (F18)
    soft(gl.length, "3.1: one admin line").toBe(1);
    if (gl[0]) soft(gl[0].l, "3.1: admin line names").toContain(groupItem.muted.replace(/\.$/, ""));
  }
  // Tools working well are never a line, and are named once under "Working well" when anything needs doing.
  for (const t of answeredT.filter((t) => t.act === "Keep" && !t.group)) soft(toolLine(t.name).length, `3.1: no line for ${t.name}, working well`).toBe(0);
  // 3.2: "No action needed:" (was "Working well:"), and a tool named in an organisation card (such as the costs card)
  // is not named again here.
  const inCard = (name) => s3.cards.some((c) => c.muted && inList(c.muted, name));
  const keepNames = answeredT.filter((t) => t.act === "Keep").map((t) => t.name);
  soft(td.fine, "3.1: Working well line").toBe(keepNames.length && needT.length ? `No action needed: ${keepNames.join(", ")}.` : null);
  // 3.5: Worth a look names the tools with no action needed that have an amber (from the literals), each with a reason.
  // Fix round (audience item 16): a sole trader's tool whose only Check is "only you can get in" is already in the backup
  // sign-in codes line on the plan, so Worth a look does not say it again (Canva here; Xero has another reason).
  const onlyCodes = (t) => sc.org === "sole" && t.a && t.a.admins === "One person" && t.L.replace(/^.A/, "").indexOf("A") < 0 && !(t.a.data === "Personal" && t.a.where === ELSE) && !(t.a.data === "Sensitive");
  const worthT = answeredT.filter((t) => t.act === "Keep" && t.L.includes("A") && !onlyCodes(t));
  soft(td.worth.map((x) => x.name), "3.5: Worth a look").toEqual(worthT.map((t) => t.name));
  for (const w of td.worth) soft(w.text.length, `3.5: Worth a look gives ${w.name} a reason`).toBeGreaterThan(w.name.length + 2);
  // The health table's chips count tools, not actions.
  soft(td.rows, "3.5: the health table's rows count tools (9 Dec fix round (W48-19): was its filter chips)").toEqual(answeredT.length ? [answeredT.length, needT.length, fineN] : [0, 0, 0]);

  // 5. Owners.
  if (sc.noOwners) soft(s3.noOwners, "no owner actions").toBe(true);
  for (const t of T) {
    if (t.owner === undefined) continue;
    const heads = s3.owners.filter((o) => o.items.some((x) => x.tool === t.name)).map((o) => o.head);
    soft(heads, `owners section for ${t.name}`).toEqual(t.owner ? [].concat(t.owner) : []);
    if (t.ownerTask) {
      const grp = s3.owners.find((o) => o.head === t.ownerTask[0]);
      const item = grp && grp.items.find((x) => x.tool === t.name);
      soft(item && item.text, `owner task for ${t.name} under ${t.ownerTask[0]}`).toBe(t.name + ": " + t.ownerTask[1]);
    }
  }
  if (s3.owners.length) soft(s3.owners.findIndex((o) => o.head === NOBODY), "Nobody yet comes first").toBeLessThanOrEqual(0);

  // 6. Register table.
  // 3.5 r3 (F2): the register table lists the checked tools only; a tool not fully answered is named once, in the banner.
  soft(s3.reg.map((r) => r.name), "register rows").toEqual(T.filter((t) => t.act).map((t) => t.name));
  for (const t of T) {
    const r = s3.reg.find((x) => x.name === t.name);
    if (!r) continue;
    soft(r.minis, `register lights for ${t.name}`).toEqual(LABELS(sc).map((l, k) => l + ": " + MINI[t.L[k]])); // 3.5: the checks' names
    soft(r.act, `register action for ${t.name}`).toBe(t.act ? SHOW(sc, t.act) : "–");
  }

  // 8. board(). 3.5 (Paul, 1 Dec 2026): sections 2 to 4 are the plan's three kinds of action, one line each, so the
  // plan's columns, the tiles and the summary agree kind by kind (kindsAgree), and the counts are the hand-worked
  // sc.plan. The old "Also to decide, after the fix", "To decide after the fix", "Plan for it" and "Also on our list"
  // headings are gone: their lines are in the kinds now.
  const b = s3.board;
  const ka = await kindsAgree(page, sc.title);
  soft(ka.pb.secs.map((x) => x.n), "board: actions per kind").toEqual(sc.plan);
  soft(b, "board: section headings").toContain(`2. What ${sc.org === "sole" ? "I am" : "we are"} fixing now (${sc.plan[0]})`);
  soft(b, "board section 3 heading").toContain(`${sc.org === "sole" ? "3. What I need to decide" : "3. What we need you to decide"} (${sc.plan[1]})`);
  soft(b, "board: this year").toContain(`4. What ${sc.org === "sole" ? "I" : "we"} will look at this year (${sc.plan[2]})`);
  soft(b, "board: no separate headings").not.toMatch(/at renewal \(|Also to decide|To decide after the fix|Plan for it|Also on (our|my) list|Decisions for the|My decisions/);
  // Each decision waiting on a fix is one line in section 3 (the plan has the same line, checked above).
  for (const t of T.filter((x) => x.act === "Fix it ourselves, now" && x.L[4] === "R" && !(x.a && x.a.approved))) soft(ka.pb.secs[1].items.filter((l) => l.startsWith(`- ${t.name}, once its fix in section 2 is done: `)).length, `board: ${t.name}'s decision after the fix`).toBe(1);
  for (const l of sc.board.lines || []) soft(b, "board line").toContain(l);
  for (const l of sc.board.noLines || []) soft(b, "board must not have").not.toContain(l);
  // The tools behind the actions are still counted by tool (the literals sc.board.fix/dec/year/ren), in the register.
  const regN = (a) => s3.reg.filter((r) => r.act === SHOW(sc, a)).length;
  soft([regN("Fix it ourselves, now"), regN(sc.decLabel), regN("This year")], "tools per action (register)").toEqual([sc.board.fix, sc.board.dec, sc.board.year + (sc.board.ren || 0)]);
  if (unanswered) soft(b, "board: unanswered").toContain(`${unanswered} tool${unanswered === 1 ? " is" : "s are"} not answered yet`);
  // 3.2: "... could not work without N. M hold information about people."
  const pers = (b.match(/ (\d+) holds? information about people\./) || [])[1]; // 3.5 r3 (F8): "1 holds"
  soft(Number(pers), "board personal = tile").toBe(sc.tiles.pers);

  // 9. registerRows() and the downloaded CSV: the action column.
  soft(s3.rows[0][1], "registerRows header").toBe("Suggested action");
  soft(s3.rows.slice(1).map((r) => [r[0], r[1], r[2], r[3], r[4], r[5], r[6]]), "registerRows action and lights").toEqual(
    // 3.4: register v2.5 says "No action needed" for Keep.
    // 3.5 r3 (F2): a tool not fully answered has no action and no checks in the export either (its L is "-----").
    T.map((t) => [t.name, t.act === "Keep" ? "No action needed" : t.act || "", ...t.L.split("").map((c, k) => (c === "-" ? (k === 3 ? "" : "") : c === "N" ? (k === 4 ? "Not checked" : "") : WORD[c]))]));
  const csv = await readCsv(page);
  soft(csv.slice(1).map((r) => [r[0], r[1]]), "CSV action column").toEqual(T.map((t) => [t.name, t.act === "Keep" ? "No action needed" : t.act || ""]));

  // 7. Where your data lives: the step 3 summary against step 4.
  // 3.5 r3 (F2): the summary line and the zones count the checked tools only.
  const zs = { in: 0, out: 0, unk: 0, dev: 0 };
  T.filter((t) => t.act).forEach((t) => zs[t.zone]++);
  const [zi, zo, zu, zd] = [zs.in, zs.out, zs.unk, zs.dev];
  soft(s3.summary, "step 3 summary").toBe(`${zi} in the UK, EU or EEA, ${zo} outside, ${zu} not sure, and ${zd} on your devices.`);
  if (sc.dups) for (const dline of sc.dups) soft(s3.dups.join(" | "), "duplicates").toContain(dline);

  await step(page, 4);
  const s4 = await readStep4(page);
  soft(s4.zones.map((z) => z.head), "step 4 zone counts").toEqual([`UK, EU or EEA (${zi})`, `Outside the UK, EU or EEA (${zo})`, `Not sure (${zu})`, `On your devices (${zd})`]);
  const zoneKey = ["in", "out", "unk", "dev"];
  for (const t of T) {
    const z = s4.zones.findIndex((zz) => zz.tools.includes(t.name));
    soft(zoneKey[z], `step 4 zone of ${t.name}`).toBe(t.act ? t.zone : undefined);
    const pins = s4.pins.filter((p) => pinHas(p.title, t.name));
    if (!t.map) { soft(pins.length, `${t.name} is not on the map`).toBe(0); continue; }
    soft(pins.map((p) => p.title.slice(0, p.title.indexOf(": "))), `map pin for ${t.name}`).toEqual([t.map]);
    if (pins[0]) {
      const cls = pins[0].cls;
      const want = t.zone === "out" ? "m-out" : t.zone === "unk" ? "m-unk" : "";
      soft(cls.includes("m-out") ? "m-out" : cls.includes("m-unk") ? "m-unk" : "", `pin colour agrees with the zone for ${t.name}`).toBe(want);
    }
    const rows = s4.table.filter((r) => inList(r.tools, t.name));
    soft(rows.map((r) => r.place), `map table row for ${t.name}`).toEqual([t.row || t.map]);
    if (t.law) soft(rows[0] && rows[0].law, `whose law applies for ${t.name}`).toContain(t.law);
  }
  // Pin numbers add up to the answered tools.
  soft(s4.pins.reduce((a, p) => a + p.n, 0), "pins count every answered tool once").toBe(T.filter((t) => t.act).length);
}

// ===================================================================
// The scenarios. Every value below was worked out by hand from the rules.
// ===================================================================
const S = {};

S.ukHealthy = {
  title: "UK charity, everything healthy: all Keep, nothing to do",
  org: "nonprofit", loc: "UK", home: "GB", ccy: "GBP", ml: "Mission", decLabel: "A decision for the trustees", tr: "trustees",
  tools: [
    { lib: "brevo", name: "Brevo", a: g({ data: "Personal" }), L: "GGGGN", act: "Keep", zone: "in", map: "France", owner: null },
    { lib: "beacon-crm", name: "Beacon CRM", a: g({ data: "Sensitive" }), L: "GGGGN", act: "Keep", zone: "in", map: "United Kingdom", owner: null },
    { custom: { name: "Volunteer rota sheet", job: "Rota", k: "Software" }, name: "Volunteer rota sheet", a: g({ data: "None" }), L: "GGGGN", act: "Keep", zone: "in", map: "UK, EU or EEA, country not stated", owner: null },
  ],
  // 3.5: actions per kind, worked out by hand: nothing to do.
  plan: [0, 0, 0],
  tiles: { tools: 3, pers: 2, fix: 0, dec: 0, year: 0 }, zones: [3, 0, 0, 0], nothing: true, noOwners: true, costLine: "No costs entered",
  board: { fix: 0, dec: 0, year: 0, ren: 0, also: 0, lines: ["2. What we are fixing now (0)\n- Nothing", "3. What we need you to decide (0)\n- None", "Technology check: summary for our trustees"] },
};

S.ukFixNow = {
  title: "UK charity: Fix it ourselves, now for every reason (MFA, no owner, personal account, one admin, Windows 10)",
  org: "nonprofit", loc: "UK", home: "GB", ccy: "GBP", ml: "Mission", decLabel: "A decision for the trustees", tr: "trustees",
  tools: [
    { lib: "mailchimp", name: "Mailchimp", a: g({ data: "Personal", signin: "No", where: ELSE, based: ELSE }), L: "RAGGN", act: "Fix it ourselves, now", zone: "out", map: "United States", owner: "Office manager",
      step: ["Turn on two-step sign-in (MFA) for everyone, so a password alone is not enough."], reasons: ["It holds people's details, and a password alone gets in.", "Personal information is kept outside the UK, EU or EEA. Write down where it is kept and who agreed to it."] },
    { lib: "trello", name: "Trello", a: g({ owner: "", where: ELSE, based: ELSE }), L: "GRGGN", act: "Fix it ourselves, now", zone: "out", map: "United States", owner: NOBODY, step: ["Name someone responsible."], reasons: ["Nobody is responsible for it."] },
    { lib: "dropbox", name: "Dropbox", a: g({ account: "Personal", data: "Personal", where: ELSE, based: ELSE }), L: "GRGGN", act: "Fix it ourselves, now", zone: "out", map: "United States", owner: "Office manager",
      step: ["Move the work to an account in the organisation's name."], reasons: ["It is in one person's name."] },
    { lib: "canva", name: "Canva", a: g({ admins: "One person", data: "None", where: ELSE, based: ELSE }), L: "GRGGN", act: "Fix it ourselves, now", zone: "out", map: "United States", owner: "Office manager",
      step: ["Give a second person full access."], reasons: ["Only one person has full access."] },
    { lib: "win10", kind: "device", name: "Laptops on Windows 10", a: d({ depend: "Critical", data: "Personal", upd: "No", signin: "No", copy: "No", value: "Amber" }), L: "RGRAN", act: "Fix it ourselves, now", zone: "dev", map: "Your office and devices", owner: "Office manager",
      // 3.1: device advice follows the answers: encrypted (Yes), no security updates (No).
      step: ["Some no longer get security updates: move them to a system that does, or replace them."], reasons: ["Some devices are not locked if lost, or no longer get security updates.", "You have no spare copy you have tried, and you rely on this tool."] },
  ],
  // 3.0 (WEIGHTS): Mailchimp safe+people 5, Trello independence 2, Dropbox safe+independence 5, Canva independence+safe 5, Windows 10 safe+people 5.
  order: ["Mailchimp", "Dropbox", "Canva", "Laptops on Windows 10", "Trello"],
  // 3.5: actions per kind, worked out by hand: a line per tool (one sign-in tool and one one-admin tool are not grouped); the costs card for Windows 10 (Value amber).
  plan: [5, 0, 1],
  tiles: { tools: 5, pers: 3, fix: 5, dec: 0, year: 0 }, zones: [0, 4, 0, 1],
  board: { fix: 5, dec: 0, year: 0, ren: 0, also: 0, lines: ["- Mailchimp: Turn on two-step sign-in (MFA) for everyone, so a password alone is not enough. (Office manager)", "- Trello: Name someone responsible.", "- Canva: Give a second person full access.", "- Laptops on Windows 10: Some no longer get security updates: move them to a system that does, or replace them."] }, // 3.5 r3: the summary's own words (F7, F18)
};

S.ukGrouped = {
  title: "UK charity: three single-admin tools grouped in one card, MFA fix listed on its own",
  org: "nonprofit", loc: "UK", home: "GB", ccy: "GBP", ml: "Mission", decLabel: "A decision for the trustees", tr: "trustees",
  tools: [
    { lib: "xero", name: "Xero", group: true, a: g({ admins: "One person", data: "Personal", where: ELSE, based: ELSE, exp: "Partial" }), L: "GRAGN", act: "Fix it ourselves, now", zone: "out", map: "United States", owner: "Office manager" },
    { lib: "hubspot", name: "HubSpot", group: true, a: g({ admins: "One person", data: "Personal", based: ELSE }), L: "GRGGN", act: "Fix it ourselves, now", zone: "in", map: "Germany", owner: "Office manager", law: "HubSpot: United States" },
    { lib: "slack", name: "Slack", a: g({ admins: "One person", signin: "No", data: "Personal", where: ELSE, based: ELSE }), L: "RRGGN", act: "Fix it ourselves, now", zone: "out", map: "United States", owner: "Office manager",
      step: ["Turn on two-step sign-in (MFA) for everyone, so a password alone is not enough."], noStep: ["Give a second person full access."], reasons: ["It holds people's details, and a password alone gets in."], noReasons: ["Only one person has full access."] },
    { lib: "enthuse", name: "Enthuse", a: g({ data: "Personal" }), L: "GGGGN", act: "Keep", zone: "in", map: "United Kingdom", owner: null },
    // An app with one person: Control red, Fix it ourselves, now, but never in the admin card (change 6).
    { lib: "keepassxc", kind: "app", name: "KeePassXC", a: { owner: "Office manager", admins: "One person", depend: "Important", data: "Internal", signin: "Not offered", copy: "Yes", value: "Green" }, L: "GRGGN", act: "Fix it ourselves, now", zone: "dev", map: "Your office and devices", owner: "Office manager",
      step: ["Make sure someone else can open the files, and knows where the master password is kept."], noStep: ["Give a second person full access"], reasons: ["Only one person can open the files."] },
  ],
  // 3.0 (WEIGHTS): Slack safe+people+independence 7 comes before the admin card (independence+safe 5); KeePassXC 5 after it.
  groupAt: 1,
  group: { title: "3 tools can only be managed by one person", names: "Xero, HubSpot, Slack.", when: "Fix it ourselves, now", bold: "Add a second admin to each. If that is not possible, write down the backup sign-in codes and keep them with the chair." },
  // 3.5: actions per kind, worked out by hand: the admin line (Xero, HubSpot, Slack), Slack's sign-in, KeePassXC.
  plan: [3, 0, 0],
  tiles: { tools: 5, pers: 4, fix: 4, dec: 0, year: 0 }, zones: [2, 2, 0, 1],
  board: { fix: 4, dec: 0, year: 0, ren: 0, also: 0, lines: ["- Slack: Turn on two-step sign-in (MFA) for everyone, so a password alone is not enough. (Office manager)\n", "- KeePassXC: Make sure someone else can open the files, and knows where the master password is kept.", "- Give a second person full access to Xero, HubSpot, Slack. (Whoever is responsible for each tool)"], noLines: ["- Xero:", "- HubSpot:"] },
};

S.soleCodes = {
  title: "Sole trader: 'Only me' is not a fix; one recovery-codes card",
  org: "sole", loc: "UK", home: "GB", ccy: "GBP", ml: "Values", decLabel: "A decision for you", tr: "records",
  tools: [
    { lib: "xero", name: "Xero", a: g({ owner: "", admins: "One person", data: "Personal", where: ELSE, based: ELSE }), L: "GAGGN", act: "Keep", zone: "out", map: "United States", owner: null,
      why2: ["Personal information is kept outside the UK, EU or EEA. Write down where it is kept and who agreed to it."], noWhy2: ["Only one person has full access.", "Nobody is responsible for it."] },
    { lib: "canva", name: "Canva", a: g({ owner: "", admins: "One person", data: "None", where: ELSE, based: ELSE }), L: "GAGGN", act: "Keep", zone: "out", map: "United States", owner: null },
    { lib: "freeagent", name: "FreeAgent", a: g({ owner: "Me", data: "Personal" }), L: "GGGGN", act: "Keep", zone: "in", map: "Ireland", owner: null },
  ],
  group: { title: "You are the only person who can get into 2 tools", names: "Xero, Canva.", when: "This year", bold: "For each one, write down the backup sign-in codes and keep them somewhere a person you trust can reach if you cannot. Tell them where." },
  // 3.5: actions per kind, worked out by hand: "Only me" is not a fix: the recovery codes for Xero and Canva are one line under this year.
  plan: [0, 0, 1],
  tiles: { tools: 3, pers: 2, fix: 0, dec: 0, year: 0 }, zones: [1, 2, 0, 0], noOwners: true, costLine: "No costs entered",
  board: { fix: 0, dec: 0, year: 0, ren: 0, also: 0, lines: ["Technology check: summary, ", "3. What I need to decide (0)\n- None", "2. What I am fixing now (0)\n- Nothing\n\n3. What I need to decide (0)\n- None\n\n4. What I will look at this year (1)\n- Write down the backup sign-in codes for Xero, Canva, and tell someone I trust where they are.", "1. What I depend on\nI use 3 tools.", "I look at this list again once a year"], noLines: ["Add a second admin", "(0)\n- Write down", "What we", "We use", "Your decisions", "We review"] }, // 3.5 r3: the summary's own words (F7, F18)
};

S.soleValues = {
  title: "Sole trader: Your decision, and a Values red on a tool that also needs a fix",
  org: "sole", loc: "UK", home: "GB", ccy: "GBP", ml: "Values", decLabel: "A decision for you", tr: "records",
  tools: [
    { lib: "chatgpt", name: "ChatGPT", a: g({ owner: "Me", data: "Personal", where: ELSE, based: ELSE, exp: "Partial", copy: "No", ai: "Yes", fits: "Yes", value: "Amber" }), L: "GAAAR", act: "A decision for you", zone: "out", map: "United States", owner: "You",
      step: ["Decide whether you accept this values concern, and write down your decision."], reasons: ["The supplier uses information about people that you keep in it to train its AI."] },
    { lib: "canva", name: "Canva", a: g({ owner: "Me", data: "Personal", signin: "No", where: ELSE, based: ELSE, fits: "No" }), L: "RAGGR", act: "Fix it ourselves, now", zone: "out", map: "United States", owner: ["Me", "You"],
      ownerTask: ["You", "After the fix, decide whether you accept the values concern. It does not fit your values."],
      step: ["Turn on two-step sign-in (MFA). Then decide whether you accept the values concern."], noStep: ["for everyone"], reasons: ["It does not fit your values."] },
    { lib: "dropbox", name: "Dropbox", a: g({ owner: "Me", account: "Personal", data: "Personal", where: ELSE, based: ELSE }), L: "GRGGN", act: "Fix it ourselves, now", zone: "out", map: "United States", owner: "Me",
      step: ["Move it to a work account in your trading name."], reasons: ["It is in your personal account."], noReasons: ["someone's"] },
  ],
  // 3.5: actions per kind, worked out by hand: Canva and Dropbox; ChatGPT, and Canva after the fix; the costs card for ChatGPT.
  plan: [2, 2, 1],
  tiles: { tools: 3, pers: 3, fix: 2, dec: 2, year: 0 }, zones: [0, 3, 0, 0], decSub: "including 1 once Canva is fixed",
  board: { fix: 2, dec: 1, year: 0, ren: 0, also: 1, lines: ["- Canva: Turn on two-step sign-in (MFA). (Me)\n", "- Dropbox: Move it to a work account in my trading name.", "3. What I need to decide (2)\n", "- ChatGPT: The supplier uses information about people that I keep in it to train its AI. I need to decide whether I accept it.", "- Canva, once its fix in section 2 is done: It does not fit my values. I need to decide whether I accept that."], noLines: ["- Nothing", "What we", "Your decisions", "your values"] }, // 3.5 r3: the summary's own words (F7, F18)
};

S.ukTrustee = {
  title: "UK charity: two Decisions for the trustees (human rights, does not fit)",
  org: "nonprofit", loc: "UK", home: "GB", ccy: "GBP", ml: "Mission", decLabel: "A decision for the trustees", tr: "trustees",
  tools: [
    { lib: "google-workspace", name: "Google Workspace", a: g({ data: "Personal", where: ELSE, based: ELSE, rights: "Serious concern", ai: "No", env: "None known", fits: "Yes" }), L: "GAGGR", act: "A decision for the trustees", zone: "out", map: "Elsewhere", row: "Outside Europe, country not stated", owner: "Your trustees",
      step: ["Take the values concern to your trustees. Record who approved the trade-off, or plan a change."], reasons: ["A serious human rights concern."] },
    { lib: "mailchimp", name: "Mailchimp", a: g({ data: "Personal", where: ELSE, based: ELSE, fits: "No" }), L: "GAGGR", act: "A decision for the trustees", zone: "out", map: "United States", owner: "Your trustees",
      reasons: ["It does not fit your mission."] },
  ],
  // 3.5: actions per kind, worked out by hand: two decisions.
  plan: [0, 2, 0],
  tiles: { tools: 2, pers: 2, fix: 0, dec: 2, year: 0 }, zones: [0, 2, 0, 0],
  board: { fix: 0, dec: 2, year: 0, ren: 0, also: 0, lines: ["3. What we need you to decide (2)\n", "- Google Workspace: A serious human rights concern. Please decide whether we accept it. (", "- Mailchimp: It does not fit our mission. Please decide whether we accept it. ("] }, // 3.5 r3: the summary's own words (F7, F18)
};

S.ukApproved = {
  title: "UK charity: a red Mission already approved is not a decision (views that are right)",
  org: "nonprofit", loc: "UK", home: "GB", ccy: "GBP", ml: "Mission", decLabel: "A decision for the trustees", tr: "trustees",
  tools: [
    { lib: "zoom", name: "Zoom", a: g({ where: ELSE, based: ELSE, env: "Serious concern", approved: "Chair, June 2026" }), L: "GGGGR", act: "Keep", zone: "out", map: "United States", owner: null },
    { lib: "beacon-crm", name: "Beacon CRM", a: g({ data: "Personal" }), L: "GGGGN", act: "Keep", zone: "in", map: "United Kingdom", owner: null },
    { lib: "microsoft-365", name: "Microsoft 365", a: g({ data: "Personal", depend: "Critical", based: ELSE, exp: "Partial", copy: "No", ai: "Yes", approved: "Board, May 2026" }), L: "GGRGR", act: "This year", zone: "in",
      map: "London and Cardiff", row: "London and Cardiff, United Kingdom", owner: "Office manager", law: "Microsoft 365: United States",
      step: ["Keep your own copy of everything in it, and check you can open it."], noStep: ["Then take"], reasons: ["You can only download some of the information.", "You have no spare copy you have tried, and you rely on this tool."] },
  ],
  // 3.5: actions per kind, worked out by hand: Microsoft 365.
  plan: [0, 0, 1],
  tiles: { tools: 3, pers: 2, fix: 0, dec: 0, year: 1 }, zones: [2, 1, 0, 0],
  board: { fix: 0, dec: 0, year: 1, ren: 0, also: 0, lines: ["3. What we need you to decide (0)\n- None", "- Microsoft 365: Keep your own copy of everything in it, and check you can open it. (Office manager)"] },
};

S.ukThisYear = {
  title: "UK charity: This year for each trigger (unknown location, no export, critical, an app with no copy)",
  org: "nonprofit", loc: "UK", home: "GB", ccy: "GBP", ml: "Mission", decLabel: "A decision for the trustees", tr: "trustees",
  tools: [
    { lib: "justgiving", name: "JustGiving", a: g({ data: "Personal", where: DK }), L: "GRGGN", act: "This year", zone: "unk", map: "Not sure where", owner: "Office manager",
      step: ["Find out where the information is kept. Ask the supplier (there is an email to copy on its page)."], reasons: ["You are not sure where the information is kept."] },
    { lib: "sage-accounting", name: "Sage Accounting", a: g({ data: "Personal", exp: "No", copy: "No" }), L: "GGRGN", act: "This year", zone: "in", map: "Dublin", row: "Dublin, Ireland", owner: "Office manager",
      step: ["Keep your own copy of everything in it, and check you can open it."], reasons: ["You may not be able to get your information out.", "You have no spare copy you have tried."] },
    { lib: "trello", name: "Trello", a: g({ depend: "Critical", where: ELSE, based: ELSE, exp: "Partial", copy: "No" }), L: "GGRGN", act: "This year", zone: "out", map: "United States", owner: "Office manager",
      reasons: ["You can only download some of the information.", "You have no spare copy you have tried, and you rely on this tool."] },
    { lib: "keepassxc", kind: "app", name: "KeePassXC", a: { owner: "Office manager", admins: "Two or more", depend: "Important", data: "Personal", signin: "Not offered", copy: "No", value: "Green" }, L: "GGRGN", act: "This year", zone: "dev", map: "Your office and devices", owner: "Office manager",
      step: ["Copy the files somewhere else, and check you can open the copy."], reasons: ["You have no spare copy you have tried."] },
  ],
  // 3.0 (WEIGHTS): JustGiving safe 3; Sage, Trello and KeePassXC independence+money 4.
  order: ["Sage Accounting", "Trello", "KeePassXC", "JustGiving"],
  // 3.5: actions per kind, worked out by hand: four This year tools.
  plan: [0, 0, 4],
  tiles: { tools: 4, pers: 3, fix: 0, dec: 0, year: 4 }, zones: [1, 1, 1, 1],
  board: { fix: 0, dec: 0, year: 4, ren: 0, also: 0, lines: ["- JustGiving: Find out where the information is kept. Ask the supplier (there is an email to copy on its page).", "- KeePassXC: Copy the files somewhere else, and check you can open the copy."] },
};

S.ukRenewal = {
  title: "UK charity: This year (two reds) and a single red that stays Keep",
  org: "nonprofit", loc: "UK", home: "GB", ccy: "GBP", ml: "Mission", decLabel: "A decision for the trustees", tr: "trustees",
  tools: [
    { lib: "squarespace", name: "Squarespace", a: g({ value: "Red", exp: "No", copy: "No", where: ELSE, based: ELSE }), L: "GGRRN", act: "This year", zone: "out", map: "United States", owner: "Office manager",
      step: ["Check whether you still need it, before it next renews."] },
    { lib: "calendly", name: "Calendly", a: g({ data: "None", signin: "No", value: "Red", where: ELSE, based: ELSE }), L: "AGGRN", act: "Keep", zone: "out", map: "United States", owner: null,
      why2: ["A password alone gets in, but it holds nothing about people."] },
    { lib: "surveymonkey", name: "SurveyMonkey", a: g({ signin: "No", exp: DK, copy: DK, value: "Red", where: ELSE, based: ELSE }), L: "AGRRN", act: "This year", zone: "out", map: "United States", owner: "Office manager",
      step: ["Check whether you still need it, before it next renews."] },
  ],
  // 3.5: actions per kind, worked out by hand: Squarespace, SurveyMonkey, and the costs card (all three Value red).
  plan: [0, 0, 3],
  tiles: { tools: 3, pers: 0, fix: 0, dec: 0, year: 0 }, zones: [0, 3, 0, 0],
  board: { fix: 0, dec: 0, year: 0, ren: 2, also: 0, lines: ["4. What we will look at this year (3)\n", "- Squarespace: Check whether you still need it, before it next renews. (Office manager)", "- SurveyMonkey: Check whether you still need it, before it next renews. (Office manager)", "- Review the tools that are not worth what they cost: Squarespace, Calendly, SurveyMonkey. ("] },
};

S.ukPlatforms = {
  title: "UK charity: accounts on a platform (Facebook, X, Bluesky, LinkedIn) against Software with an unknown location",
  org: "nonprofit", loc: "UK", home: "GB", ccy: "GBP", ml: "Mission", decLabel: "A decision for the trustees", tr: "trustees",
  // Since W44-15 (28 Oct 2026) Facebook, Instagram and Meta Business Suite are one library entry,
  // "Facebook and Instagram"; the old ids open as it. Each account here keeps its own name, as a person
  // listing two accounts would name them, so the lights are read for the same tools as before.
  tools: [
    { lib: "facebook-page", kind: "platform", name: "Facebook Page", a: { name: "Facebook Page", owner: "Comms lead", account: "Organisation", admins: "Two or more", depend: "Important", data: "Personal", signin: "Yes", where: DK, based: ELSE, copy: "No", value: "Green" }, L: "GAAGN", act: "Keep", zone: "unk", map: "Not sure where", owner: null,
      why2: ["The platform does not say where it keeps information.", "You can only download some of the information.", "You have no spare copy you have tried."], noWhy2: ["You are not sure where the information is kept.", "No written agreement about people's information is recorded."] },
    { lib: "x-twitter", kind: "platform", name: "X (formerly Twitter)", a: { owner: "", account: "Organisation", admins: "Two or more", depend: "Important", data: "Internal", signin: "No", where: DK, based: ELSE, copy: "No", value: "Amber" }, L: "ARAAN", act: "Fix it ourselves, now", zone: "unk", map: "Not sure where", owner: NOBODY,
      step: ["Name someone responsible."], reasons: ["Nobody is responsible for it."], noReasons: ["You are not sure where the information is kept."] },
    { lib: "bluesky", kind: "platform", name: "Bluesky", a: { owner: "Comms lead", account: "Personal", admins: "Two or more", depend: "Important", data: "Personal", signin: "Yes", where: DK, based: ELSE, copy: "Yes", value: "Green" }, L: "GRAGN", act: "Fix it ourselves, now", zone: "unk", map: "Not sure where", owner: "Comms lead",
      step: ["Move the work to an account in the organisation's name."], reasons: ["It is in one person's name."] },
    { lib: "salesforce-nonprofit-cloud", name: "Salesforce Nonprofit", a: g({ data: "Personal", where: DK, based: ELSE }), L: "GRGGN", act: "This year", zone: "unk", map: "Not sure where", owner: "Office manager",
      step: ["Find out where the information is kept. Ask the supplier (there is an email to copy on its page)."], reasons: ["You are not sure where the information is kept."] },
    { lib: "linkedin-company-page", kind: "platform", name: "LinkedIn Company Page", a: { owner: "Comms lead", account: "Organisation", admins: "Two or more", depend: "Critical", data: "Personal", signin: "Yes", where: DK, based: ELSE, exp: "No", copy: "No", value: "Green" }, L: "GARGN", act: "This year", zone: "unk", map: "Not sure where", owner: "Comms lead",
      step: ["Keep your own copy of everything in it, and check you can open it."], reasons: ["The platform does not say where it keeps information.", "You may not be able to get your information out.", "You have no spare copy you have tried, and you rely on this tool."] },
    // "Where" left blank on a platform counts like Don't know: Control capped at amber (change 2).
    { lib: "instagram-professional", kind: "platform", name: "Instagram (professional account)", a: { name: "Instagram (professional account)", owner: "Comms lead", account: "Organisation", admins: "Two or more", depend: "Minor", data: "Internal", signin: "Yes", based: ELSE, copy: "Yes", value: "Green" }, L: "GAAGN", act: "Keep", zone: "unk", map: "Not sure where", owner: null,
      why2: ["The platform does not say where it keeps information."], noWhy2: ["You are not sure where the information is kept."] },
  ],
  // 3.0 (WEIGHTS): X independence 2, Bluesky safe+independence 5; Salesforce safe 3, LinkedIn independence+money 4.
  order: ["Bluesky", "X (formerly Twitter)", "LinkedIn Company Page", "Salesforce Nonprofit"],
  // 3.5: actions per kind, worked out by hand: X and Bluesky; Salesforce, LinkedIn, and the costs card for X.
  plan: [2, 0, 3],
  tiles: { tools: 6, pers: 4, fix: 2, dec: 0, year: 2 }, zones: [0, 0, 6, 0],
  board: { fix: 2, dec: 0, year: 2, ren: 0, also: 0, lines: ["- Salesforce Nonprofit: Find out where the information is kept. Ask the supplier (there is an email to copy on its page).", "- LinkedIn Company Page: Keep your own copy of everything in it, and check you can open it."] },
};

S.cciApps = {
  title: "Cultural organisation: apps on our computers (KeePassXC, GIMP, Inkscape)",
  org: "cci", loc: "UK", home: "GB", ccy: "GBP", ml: "Values", decLabel: "A decision for the board", tr: "board",
  tools: [
    { lib: "keepassxc", kind: "app", name: "KeePassXC", a: { owner: "Office manager", admins: "Two or more", depend: "Critical", data: "Sensitive", signin: "Not offered", copy: "Yes", value: "Green" }, L: "GGGGN", act: "Keep", zone: "dev", map: "Your office and devices", owner: null },
    { lib: "gimp", kind: "app", name: "GIMP", a: { owner: "Designer", admins: "One person", depend: "Minor", data: "Internal", signin: "Not offered", copy: "No", value: "Green" }, L: "GRAGN", act: "Fix it ourselves, now", zone: "dev", map: "Your office and devices", owner: "Designer",
      step: ["Make sure someone else can open the files."], noStep: ["admin"], reasons: ["Only one person can open the files."] },
    { lib: "inkscape", kind: "app", name: "Inkscape", a: { owner: "", admins: "Two or more", depend: "Minor", data: "Internal", signin: "Not offered", copy: "Yes", value: "Green" }, L: "GRGGN", act: "Fix it ourselves, now", zone: "dev", map: "Your office and devices", owner: NOBODY,
      step: ["Name someone responsible."], reasons: ["Nobody is responsible for it."] },
  ],
  // 3.5: actions per kind, worked out by hand: GIMP and Inkscape (apps are never in the admin line).
  plan: [2, 0, 0],
  tiles: { tools: 3, pers: 1, fix: 2, dec: 0, year: 0 }, zones: [0, 0, 0, 3],
  board: { fix: 2, dec: 0, year: 0, ren: 0, also: 0, lines: ["Technology check: summary for our board", "3. What we need you to decide (0)\n- None", "- GIMP: Make sure someone else can open the files. (Designer)", "- Inkscape: Name someone responsible."] }, // 3.5 r3: the summary's own words (F7, F18)
};

S.dkNonprofit = {
  title: "Danish non-profit (EU): A decision for the board, Danish tools, Windows 11",
  org: "nonprofit", loc: "EU", home: "DK", ccy: "DKK", ml: "Mission", decLabel: "A decision for the board", tr: "board",
  tools: [
    { lib: "e-conomic", name: "e-conomic", a: g({ data: "Personal" }), L: "GGGGN", act: "Keep", zone: "in", map: "EU or EEA, country not stated", owner: null },
    { lib: "foreninglet", name: "ForeningLet", a: g({ data: "Personal", ai: "No", rights: "Some concerns", env: "None known", fits: "Yes" }), L: "GGGGA", act: "Keep", zone: "in", map: "EU or EEA, country not stated", owner: null },
    // Outside the UK, Microsoft 365 pre-fills its EU region, not the London and Cardiff site (change 9).
    { lib: "microsoft-365", name: "Microsoft 365", a: g({ data: "Personal", based: ELSE }), L: "GGGGN", act: "Keep", zone: "in", map: "EU or EEA, country not stated", owner: null, law: "Microsoft 365: United States" },
    { lib: "mobilepay", name: "MobilePay (MyShop, Donations)", a: g({ data: "Personal", loc: "DK", ai: "Yes", fits: "Needs discussion" }), L: "GGGGR", act: "A decision for the board", zone: "in", map: "Denmark", owner: "Your board",
      step: ["Take the values concern to your board. Record who approved the trade-off, or plan a change."], reasons: ["The supplier uses information about people that you keep in it to train its AI."] },
    { custom: { name: "Official post mailbox", job: "Official post", k: "Software" }, name: "Official post mailbox", a: g({ data: "Sensitive", signin: "No", loc: "DK" }), L: "RGGGN", act: "Fix it ourselves, now", zone: "in", map: "Denmark", owner: "Office manager",
      step: ["Turn on two-step sign-in (MFA) for everyone, so a password alone is not enough."], reasons: ["It holds sensitive details, and a password alone gets in."] },
    { lib: "win11", kind: "device", name: "Laptops on Windows 11", a: d(), L: "GGGGN", act: "Keep", zone: "dev", map: "Your office and devices", owner: null },
  ],
  // 3.5: actions per kind, worked out by hand: the post mailbox; MobilePay.
  plan: [1, 1, 0],
  tiles: { tools: 6, pers: 5, fix: 1, dec: 1, year: 0 }, zones: [5, 0, 0, 1], costLine: "No costs entered",
  board: { fix: 1, dec: 1, year: 0, ren: 0, also: 0, lines: ["Technology check: summary for our board", "3. What we need you to decide (1)\n- MobilePay (MyShop, Donations): The supplier uses information about people that we keep in it to train its AI. Please decide whether we accept it. ("] }, // 3.5 r3: the summary's own words (F7, F18)
};

S.eea = {
  title: "EEA rule: data in Norway and Iceland counts as inside; Switzerland and the US are outside",
  org: "nonprofit", loc: "EU", home: "DK", ccy: "EUR", ml: "Mission", decLabel: "A decision for the board", tr: "board",
  tools: [
    { custom: { name: "Norway member system", job: "Members", k: "Software" }, name: "Norway member system", a: g({ data: "Personal", loc: "NO", hq: "NO" }), L: "GGGGN", act: "Keep", zone: "in", map: "Norway", owner: null },
    { custom: { name: "Iceland backup service", job: "Backups", k: "Software" }, name: "Iceland backup service", a: g({ data: "Sensitive", loc: "IS" }), L: "GGGGN", act: "Keep", zone: "in", map: "Iceland", owner: null },
    { lib: "proton", name: "Proton", a: g({ data: "Sensitive", where: ELSE }), L: "GAGGN", act: "Keep", zone: "out", map: "Switzerland", owner: null,
      why2: ["Sensitive information is kept outside the UK, EU or EEA. Write down where it is kept and who agreed to it."] },
    { custom: { name: "US survey tool", job: "Surveys", k: "Software" }, name: "US survey tool", a: g({ data: "Personal", where: ELSE, based: ELSE, loc: "US", hq: "US" }), L: "GAGGN", act: "Keep", zone: "out", map: "United States", owner: null,
      why2: ["Personal information is kept outside the UK, EU or EEA. Write down where it is kept and who agreed to it."] },
  ],
  // 3.5: actions per kind, worked out by hand: nothing to do.
  plan: [0, 0, 0],
  tiles: { tools: 4, pers: 4, fix: 0, dec: 0, year: 0 }, zones: [2, 2, 0, 0], nothing: true, noOwners: true, costLine: "No costs entered",
  board: { fix: 0, dec: 0, year: 0, ren: 0, also: 0 },
};

S.canada = {
  title: "Canadian non-profit: outside the UK and EU, board wording, grouped admins, Mission red on a fix",
  org: "nonprofit", loc: "CA", home: "CA", ccy: "CAD", ml: "Mission", decLabel: "A decision for the board", tr: "board",
  tools: [
    { custom: { name: "Canadian donor database", job: "Donor records", k: "Software" }, name: "Canadian donor database", a: g({ data: "Personal", where: ELSE, based: ELSE, loc: "OTHER" }), L: "GAGGN", act: "Keep", zone: "out", map: "Elsewhere", row: "Outside Europe, country not stated", owner: null },
    { lib: "google-workspace", name: "Google Workspace", group: true, a: g({ data: "Personal", admins: "One person", where: ELSE, based: ELSE }), L: "GRGGN", act: "Fix it ourselves, now", zone: "out", map: "Elsewhere", row: "Outside Europe, country not stated", owner: "Office manager", law: "Google Workspace: United States" },
    // Shown only in the admin card, with a pending Mission concern: the card says so (change 5).
    { lib: "zoom", name: "Zoom", group: true, a: g({ data: "Personal", admins: "One person", where: ELSE, based: ELSE, fits: "No" }), L: "GRGGR", act: "Fix it ourselves, now", zone: "out", map: "United States", owner: ["Office manager", "Your board"],
      ownerTask: ["Your board", "After the fix, decide on the values concern. It does not fit your mission."] },
    { lib: "chatgpt", name: "ChatGPT", a: g({ data: "Personal", signin: DK, where: ELSE, based: ELSE, terms: "No", exp: "Partial", copy: "No", ai: "Yes", value: "Amber" }), L: "RAAAR", act: "Fix it ourselves, now", zone: "out", map: "United States", owner: ["Office manager", "Your board"],
      ownerTask: ["Your board", "After the fix, decide on the values concern. The supplier uses information about people that you keep in it to train its AI."],
      step: ["Check everyone uses two-step sign-in (MFA), and turn it on where they do not.", "Then take the values concern to your board."], reasons: ["It holds people's details, and you are not sure it needs more than a password to get in.", "The supplier uses information about people that you keep in it to train its AI."] },
  ],
  // 3.0 (WEIGHTS): ChatGPT safe+people+purpose+newthings 9 comes before the admin card (5).
  groupAt: 1,
  group: { title: "2 tools can only be managed by one person", names: "Google Workspace, Zoom.", when: "Fix it ourselves, now", bold: "Add a second admin to each. If that is not possible, write down the backup sign-in codes and keep them with the chair of the board.",
    lines: ["Zoom also has a values concern. It does not fit your mission. After the fix, take it to your board."] },
  // 3.5: actions per kind, worked out by hand: the admin line (Google Workspace, Zoom) and ChatGPT; Zoom and ChatGPT after the fix; the costs card for ChatGPT.
  plan: [2, 2, 1],
  tiles: { tools: 4, pers: 4, fix: 3, dec: 2, year: 0 }, zones: [0, 4, 0, 0], costLine: "No costs entered", decSub: "including 2 once Zoom, ChatGPT are fixed",
  board: { fix: 3, dec: 0, year: 0, ren: 0, also: 2, lines: ["- ChatGPT: Check everyone uses two-step sign-in (MFA), and turn it on where they do not. (Office manager)", "- Give a second person full access to Google Workspace, Zoom. (Whoever is responsible for each tool)", "3. What we need you to decide (2)\n", "- Zoom, once its fix in section 2 is done: It does not fit our mission. Please decide whether we accept that. (", "- ChatGPT, once its fix in section 2 is done: The supplier uses information about people that we keep in it to train its AI. Please decide whether we accept that. ("], noLines: ["- Zoom: Add", "- Google Workspace:"] }, // 3.5 r3: the summary's own words (F7, F18)
};

S.payments = {
  title: "Stripe and PayPal: flagged as doing a similar job, a critical tool with no copy",
  org: "nonprofit", loc: "UK", home: "GB", ccy: "GBP", ml: "Mission", decLabel: "A decision for the trustees", tr: "trustees",
  tools: [
    { lib: "stripe", name: "Stripe", a: g({ data: "Personal", where: ELSE, depend: "Critical", copy: "No", cost: 120 }), L: "GARGN", act: "This year", zone: "out", map: "United States", owner: "Office manager",
      step: ["Keep your own copy of everything in it, and check you can open it."], reasons: ["Personal information is kept outside the UK, EU or EEA. Write down where it is kept and who agreed to it.", "You have no spare copy you have tried, and you rely on this tool."], noReasons: ["export"] },
    { lib: "paypal", name: "PayPal", a: g({ data: "Personal", where: ELSE, exp: "Partial", value: "Amber", cost: 120 }), L: "GAAAN", act: "Keep", zone: "out", map: "United States", owner: null },
  ],
  // 3.5: actions per kind, worked out by hand: Stripe, and the costs card for PayPal.
  plan: [0, 0, 2],
  tiles: { tools: 2, pers: 2, fix: 0, dec: 0, year: 1 }, zones: [0, 2, 0, 0], costLine: "£240 a year listed",
  dups: ["Donations, payments and tickets: Stripe, PayPal. Together: £240 a year. (Offering donors a choice of how to pay is fine.)"],
  board: { fix: 0, dec: 0, year: 1, ren: 0, also: 0, lines: ["Together they cost £240 a year."] },
};

S.unanswered = {
  title: "Unanswered tools: named once, not counted in Tools or the zones, not scored, not on the map", // 3.5 r3 (F2): was "counted in Tools and the zones"
  org: "nonprofit", loc: "UK", home: "GB", ccy: "GBP", ml: "Mission", decLabel: "A decision for the trustees", tr: "trustees",
  tools: [
    { lib: "asana", name: "Asana", a: {}, L: "-----", act: "", zone: "out", map: null, owner: null },
    { lib: "notion", name: "Notion", a: {}, L: "-----", act: "", zone: "out", map: null, owner: null },
    { lib: "quickbooks-online", name: "QuickBooks Online", a: {}, L: "-----", act: "", zone: "unk", map: null, owner: null },
    { lib: "canva", name: "Canva", a: g({ data: "None", where: ELSE, based: ELSE }), L: "GGGGN", act: "Keep", zone: "out", map: "United States", owner: null },
  ],
  // 3.5: actions per kind, worked out by hand: nothing to do.
  plan: [0, 0, 0],
  tiles: { tools: 4, pers: 0, fix: 0, dec: 0, year: 0 }, zones: [0, 3, 1, 0], nothing: true, noOwners: true,
  board: { fix: 0, dec: 0, year: 0, ren: 0, also: 0, lines: ["We use 4 tools. So far we have answered for 1 of them. Of those, we could not work without 0, and 0 hold information about people."] }, // fix round (audience item 9): counts said of the tools answered so far
};

S.personalSensitive = {
  title: "Personal against sensitive data: the geography cap and a US supplier",
  org: "nonprofit", loc: "UK", home: "GB", ccy: "GBP", ml: "Mission", decLabel: "A decision for the trustees", tr: "trustees",
  tools: [
    { custom: { name: "Casework system", job: "Casework", k: "Software" }, name: "Casework system", a: g({ data: "Sensitive", based: ELSE, loc: "DE", hq: "US" }), L: "GAGGN", act: "Keep", zone: "in", map: "Germany", owner: null, law: "Casework system: United States",
      why2: ["The supplier is based outside the UK, EU or EEA. Write down where your information is kept and who agreed to it."] },
    { custom: { name: "Mailing list tool", job: "Mailing list", k: "Software" }, name: "Mailing list tool", a: g({ data: "Personal", based: ELSE, loc: "DE", hq: "US" }), L: "GGGGN", act: "Keep", zone: "in", map: "Germany", owner: null, law: "Mailing list tool: United States",
      noWhy2: ["Personal data stored outside"] },
    { custom: { name: "Volunteer app", job: "Volunteer rota", k: "Software" }, name: "Volunteer app", a: g({ data: "Personal", where: ELSE, loc: "US", terms: "No" }), L: "GAGGN", act: "Keep", zone: "out", map: "United States", owner: null,
      why2: ["No written agreement about people's information is recorded.", "Personal information is kept outside the UK, EU or EEA. Write down where it is kept and who agreed to it."] },
    { custom: { name: "Safeguarding log", job: "Safeguarding records", k: "Software" }, name: "Safeguarding log", a: g({ owner: "Safeguarding lead", data: "Sensitive", signin: "No", loc: "GB" }), L: "RGGGN", act: "Fix it ourselves, now", zone: "in", map: "United Kingdom", owner: "Safeguarding lead",
      step: ["Turn on two-step sign-in (MFA) for everyone, so a password alone is not enough."], reasons: ["It holds sensitive details, and a password alone gets in."] },
  ],
  // 3.5: actions per kind, worked out by hand: the safeguarding log.
  plan: [1, 0, 0],
  tiles: { tools: 4, pers: 4, fix: 1, dec: 0, year: 0 }, zones: [3, 1, 0, 0],
  board: { fix: 1, dec: 0, year: 0, ren: 0, also: 0, lines: ["- Safeguarding log: Turn on two-step sign-in (MFA) for everyone, so a password alone is not enough."] },
};

S.devices = {
  title: "Devices: Windows 10, Macs, and staff's own laptops with no owner",
  org: "nonprofit", loc: "UK", home: "GB", ccy: "GBP", ml: "Mission", decLabel: "A decision for the trustees", tr: "trustees",
  tools: [
    { lib: "win10", kind: "device", name: "Laptops on Windows 10", a: d({ depend: "Critical", data: "Sensitive", upd: "No", signin: "No", copy: "No", value: "Red" }), L: "RGRRN", act: "Fix it ourselves, now", zone: "dev", map: "Your office and devices", owner: "Office manager",
      // 3.1: device advice follows the answers: encrypted (Yes), no security updates (No).
      step: ["Some no longer get security updates: move them to a system that does, or replace them."], reasons: ["Some devices are not locked if lost, or no longer get security updates.", "You have no spare copy you have tried, and you rely on this tool."] },
    { lib: "mac", kind: "device", name: "Macs", a: d({ data: "Personal" }), L: "GGGGN", act: "Keep", zone: "dev", map: "Your office and devices", owner: null },
    { lib: "byod", kind: "device", name: "Staff's own laptops or phones", a: d({ owner: "", account: "Personal", data: "Personal", enc: DK, upd: "Yes", signin: DK, copy: DK, value: "Amber" }), L: "RRRAN", act: "Fix it ourselves, now", zone: "dev", map: "Your office and devices", owner: NOBODY,
      step: ["Check each device is locked if lost (BitLocker or FileVault) and still gets updates. Name someone responsible. Agree rules for using personal devices for work, or provide work devices."],
      reasons: ["You are not sure the devices are locked if lost, and still get security updates.", "Nobody is responsible for it.", "They are staff's own devices."], noReasons: ["someone's personal account"] },
  ],
  // 3.0 (WEIGHTS): Windows 10 safe+people 5; staff's own laptops safe+people+independence 7.
  order: ["Staff's own laptops or phones", "Laptops on Windows 10"],
  // 3.5: actions per kind, worked out by hand: Windows 10 and staff's own laptops (devices are never in the sign-in line); the costs card.
  // W48-19 review (phase 2, item 3): one action per tick box: staff's own laptops' step is three lines (check, name someone, rules).
  plan: [4, 0, 1],
  tiles: { tools: 3, pers: 3, fix: 2, dec: 0, year: 0 }, zones: [0, 0, 0, 3],
  board: { fix: 2, dec: 0, year: 0, ren: 0, also: 0, lines: ["- Staff's own laptops or phones: Check each device is locked if lost (BitLocker or FileVault) and still gets updates.\n- Staff's own laptops or phones: Name someone responsible.\n- Staff's own laptops or phones: Agree rules for using personal devices for work, or provide work devices."] },
};

S.cciValues = {
  title: "Cultural organisation: Values red on a platform that needs a fix, and a A decision for the board",
  org: "cci", loc: "UK", home: "GB", ccy: "GBP", ml: "Values", decLabel: "A decision for the board", tr: "board",
  tools: [
    { lib: "meta-business-suite", kind: "platform", name: "Meta Business Suite (Business Portfolio)", a: { name: "Meta Business Suite (Business Portfolio)", owner: "Comms lead", account: "Organisation", admins: "Two or more", depend: "Important", data: "Personal", signin: "No", where: DK, based: ELSE, copy: "No", env: "Serious concern", value: "Green" }, L: "RAAGR", act: "Fix it ourselves, now", zone: "unk", map: "Not sure where", owner: ["Comms lead", "Your board"],
      ownerTask: ["Your board", "After the fix, decide on the values concern. A serious environmental concern."],
      step: ["Turn on two-step sign-in (MFA) for everyone, so a password alone is not enough.", "Then take the values concern to your board."], reasons: ["It holds people's details, and a password alone gets in.", "The platform does not say where it keeps information.", "A serious environmental concern."] },
    { lib: "instagram-professional", kind: "platform", name: "Instagram (professional account)", a: { name: "Instagram (professional account)", owner: "Comms lead", account: "Organisation", admins: "Two or more", depend: "Important", data: "Internal", signin: "Yes", where: DK, based: ELSE, copy: "Yes", fits: "No", value: "Amber" }, L: "GAAAR", act: "A decision for the board", zone: "unk", map: "Not sure where", owner: "Your board",
      step: ["Take the values concern to your board. Record who approved the trade-off, or plan a change."], reasons: ["It does not fit your values."] },
    { lib: "eventbrite", name: "Eventbrite", a: g({ data: "Personal", where: ELSE, based: ELSE }), L: "GAGGN", act: "Keep", zone: "out", map: "United States", owner: null },
    { lib: "ticket-tailor", name: "Ticket Tailor", a: g({ data: "Personal" }), L: "GGGGN", act: "Keep", zone: "in", map: "Dublin", row: "Dublin, Ireland", owner: null },
  ],
  // 3.5: actions per kind, worked out by hand: Meta; Instagram, and Meta after the fix; the costs card for Instagram.
  plan: [1, 2, 1],
  tiles: { tools: 4, pers: 3, fix: 1, dec: 2, year: 0 }, zones: [1, 1, 2, 0], decSub: "including 1 once Meta Business Suite (Business Portfolio) is fixed",
  board: { fix: 1, dec: 1, year: 0, ren: 0, also: 1, lines: ["3. What we need you to decide (2)\n", "- Instagram (professional account): It does not fit our values. Please decide whether we accept it. (", "- Meta Business Suite (Business Portfolio), once its fix in section 2 is done: A serious environmental concern. Please decide whether we accept that. ("] }, // 3.5 r3: the summary's own words (F7, F18)
};

// The worked example: lights and actions from the parity table (register v2.1, rows 1 to 9).
S.example = {
  title: "The worked example (nine tools) matches the register table in every view",
  example: true, org: "nonprofit", ml: "Mission", decLabel: "A decision for the trustees", tr: "trustees",
  tools: [
    { name: "Microsoft 365 Business Basic", L: "GGRGA", act: "This year", zone: "in", map: "London and Cardiff", row: "London and Cardiff, United Kingdom", owner: "Office manager", a: {} },
    { name: "Mailchimp", L: "GRAAA", act: "Fix it ourselves, now", zone: "out", map: "United States", owner: "Comms lead", step: ["Give a second person full access."], a: {} },
    { name: "Zoom Pro", L: "AGAAA", act: "Keep", zone: "out", map: "United States", owner: "Office manager", a: {} },
    { name: "Dropbox", L: "RRARN", act: "Fix it ourselves, now", zone: "out", map: "United States", owner: NOBODY, step: ["Move the work to an account in the organisation's name."], noStep: ["two-step", "Name someone"], a: { signin: DK } }, // fix round (item 8): naming someone is in the owner card // the example answers "Not sure" to two-step sign-in
    { name: "Canva", L: "GGAGN", act: "Keep", zone: "out", map: "United States", owner: null, a: {} },
    { name: "Donor CRM (UK-hosted)", L: "GGGGN", act: "Keep", zone: "in", map: "United Kingdom", owner: null, a: {} },
    { name: "Plausible Analytics", L: "GGGGN", act: "Keep", zone: "in", map: "Falkenstein", row: "Falkenstein, Germany", owner: null, a: {} },
    { name: "Laptops on Windows 10 (5)", kind: "device", L: "RGRRN", act: "Fix it ourselves, now", zone: "dev", map: "Your office and devices", owner: "Office manager", step: ["Some no longer get security updates: move them to a system that does, or replace them."], a: { upd: "No" } }, // 3.1: the example answers updates No (a is not loaded for the example)
    { name: "ChatGPT (staff personal accounts)", L: "RRAGR", act: "Fix it ourselves, now", zone: "out", map: "United States", owner: [NOBODY, "Your trustees"],
      ownerTask: ["Your trustees", "After the fix, decide on the values concern. The supplier uses information about people that you keep in it to train its AI."],
      step: ["Move the work to an account in the organisation's name.", "Then take the values concern to your trustees."], noStep: ["two-step", "Name someone"], reasons: ["The supplier uses information about people that you keep in it to train its AI."], a: { signin: DK } },
  ],
  // 3.0: the example answers How we work (not all Yes), so it has the "Agree how we work" card too.
  orgCards: ["how", "costs"],
  // 3.0 (WEIGHTS, with the example's high priorities independence and people counting 3): ChatGPT 13
  // (safe, people, independence, purpose, newthings), Dropbox 9 (safe, people, independence), Mailchimp 6, Windows 10 6.
  order: ["ChatGPT (staff personal accounts)", "Dropbox", "Mailchimp", "Laptops on Windows 10 (5)", "Microsoft 365 Business Basic"],
  signGroup: { title: "2 tools need two-step sign-in", names: "Dropbox, ChatGPT (staff personal accounts).", bold: "Check whether two-step sign-in (MFA) is on for everyone in each, and switch it on where it is not." },
  ownerGroup: { title: "Nobody is responsible for 2 tools", names: "Dropbox, ChatGPT (staff personal accounts)." },
  // Fix round (audience item 8): naming someone for Dropbox and ChatGPT is one line, so 7 to fix (was 8).
  // 3.5: actions per kind, worked out by hand: the sign-in line (Dropbox, ChatGPT), Mailchimp, Dropbox, Windows 10, ChatGPT and Agree how we work; ChatGPT after the fix; Microsoft 365 and the costs card.
  // W48-19 review (phase 2, item 3): one action per tick box: Dropbox's and ChatGPT's steps are two lines each (name someone, move the account).
  plan: [7, 1, 2],
  tiles: { tools: 9, pers: 6, fix: 4, dec: 1, year: 1 }, zones: [3, 5, 0, 1], decSub: "including 1 once ChatGPT (staff personal accounts) is fixed",
  board: { fix: 4, dec: 0, year: 1, ren: 0, also: 1, lines: ["- Mailchimp: Give a second person full access. (Comms lead)", "3. What we need you to decide (1)\n- ChatGPT (staff personal accounts), once its fix in section 2 is done: The supplier uses information about people that we keep in it to train its AI. Please decide whether we accept that. (", "- Agree how we work: write down who to call if an account is taken over. (", "Together they cost £2,106 a year."] }, // 3.5 r3: the summary's own words (F7, F18)
};

for (const key of Object.keys(S)) {
  test(`scenario: ${S[key].title}`, async ({ page }) => { await run(page, S[key]); });
}

// ===================================================================
// Focused checks. The last six were BUG tests (test.fail) until the fixes of 30 September;
// they now check the fixed behaviour.
// ===================================================================

// Build a list from literals, go to step 3, return the page.
async function loadAt3(page, sc) { await load(page, sc); await step(page, 3); }

test("platform with location 'Don't know' or blank is amber; Software with 'Don't know' is red, blank is neutral", async ({ page }) => {
  const same = { owner: "Comms lead", account: "Organisation", admins: "Two or more", depend: "Important", data: "Internal", signin: "Yes", where: DK, based: ELSE, terms: "", exp: "Yes", copy: "Yes", value: "Green" };
  const blank = Object.assign({}, same, { where: "" });
  await loadAt3(page, { org: "nonprofit", loc: "UK", home: "GB", ccy: "GBP", tools: [
    { lib: "facebook-page", a: same },
    { custom: { name: "Supporter forum", job: "Forum", k: "Software" }, a: same },
    { lib: "x-twitter", a: blank },
    { custom: { name: "Rota app", job: "Rota", k: "Software" }, a: blank },
  ] });
  const s3 = await readStep3(page);
  const reg = s3.reg;
  // Facebook Page: platform, Don't know: amber. Forum: Software, Don't know: red.
  // X: platform, blank: counts like Don't know, amber (change 2). Rota app: Software, blank: neutral, green.
  soft(reg.map((r) => r.minis[1])).toEqual(["Someone in charge: Check", "Someone in charge: Problem", "Someone in charge: Check", "Someone in charge: OK"]); // 3.5: the check's name; 3.5 r3: OK, Check, Problem
  soft(reg.map((r) => r.act)).toEqual(["No action needed", "No action needed", "No action needed", "No action needed"]); // 3.2: ACT("Keep") // internal data, not critical, at most one red
  await step(page, 2);
  soft((await readStep2(page, 2)).why, "X with a blank location").toContain("The platform does not say where it keeps information.");
  soft((await readStep2(page, 3)).why, "Software with a blank location").toEqual([]);
});

test("Mission red on a Review-this-year tool also sends it to the trustees", async ({ page }) => {
  await loadAt3(page, { org: "nonprofit", loc: "UK", home: "GB", ccy: "GBP", tools: [
    // Personal data, no export and no copy: Exit red, so This year would apply... but Mission red (not approved) comes first: A decision for the trustees.
    { lib: "typeform", a: g({ data: "Personal", where: ELSE, based: EUR, exp: "No", copy: "No", rights: "Serious concern" }) },
  ] });
  const s3 = await readStep3(page);
  soft(s3.items.map((x) => x.when)).toEqual(["A decision for the trustees"]);
  soft(s3.reg[0].act).toBe("A decision for the trustees");
  soft(s3.board).toContain("3. What we need you to decide (1)\n- Typeform: A serious human rights concern. Please decide whether we accept it. ("); // 3.5: the plan's line // 3.5 r3: the summary's own words (F7, F18)
  // 3.5: a decision is not a decision waiting on a fix (was: no "Also to decide" heading).
  soft(s3.board).not.toContain(", once its fix in section 2 is done:");
});

test("removed from the library: HMRC online services, e-Boks, Digital Post, Online banking", async ({ page }) => {
  await fresh(page);
  soft(await page.evaluate(() => ["hmrc-online", "e-boks", "digital-post", "online-banking"].map((id) => !!BYID[id]))).toEqual([false, false, false, false]);
});

test("admins answers read Two or more, One person, Not sure (non-sole); changing 'where' to Not sure clears the country", async ({ page }) => {
  await load(page, { org: "nonprofit", loc: "UK", home: "GB", ccy: "GBP", tools: [
    { custom: { name: "Files box", job: "Storage", k: "Software" }, a: g({ loc: "DE" }) },
  ] });
  await step(page, 2);
  const key = await page.evaluate(() => state.tools[0].key);
  // 3.2: big answers say "Only one" for one person; the stored values are unchanged.
  soft(await page.locator(`input[name="admins-${key}"] + span`).allTextContents()).toEqual(["Two or more", "Only one", "Not sure"]);
  soft(await page.locator(`input[name="admins-${key}"]`).evaluateAll((es) => es.map((e) => e.value))).toEqual(["Two or more", "One person", DK]);
  soft(await page.locator(`#loc-${key}`).inputValue()).toBe("DE");
  // 3.1: for a tool added by hand, "Where is the data kept?" is on screen; the country (for the map) is in
  // More about this tool, which stays closed.
  await expect(page.locator("details.moredetail")).not.toHaveAttribute("open", "");
  await page.locator(`label[for="where-${key}-2"]`).click(); // "Not sure"
  await expect.poll(() => page.evaluate(() => state.tools[0].where)).toBe(DK);
  soft(await page.evaluate(() => state.tools[0].loc), "country cleared").toBe("");
  soft(await page.locator(`#loc-${key}`).inputValue()).toBe("");
});

// Fixed (was BUG): an approved Mission red is not a decision. No "Also to decide" and no
// "Then take the values concern" for a tool whose trade-off is approved.
test("an approved Mission red is not sent to the trustees again (board summary and What to do)", async ({ page }) => {
  await loadAt3(page, S.ukApproved);
  const s3 = await readStep3(page);
  const m365 = s3.items.find((x) => x.title === "Microsoft 365");
  soft(m365 && m365.bold, "Microsoft 365 next step").not.toContain("Then take the values concern");
  // 3.5: no decision line at all, after a fix or otherwise (was: no "Also to decide" heading).
  soft(s3.board, "board summary").toContain("3. What we need you to decide (0)\n- None");
  soft(s3.board, "board summary").not.toContain(", once its fix in section 2 is done:");
  soft(s3.tiles[3] && s3.tiles[3].sub, "decision tile").toBe("decisions"); // 3.5: the tile counts decisions (none here)
  soft(s3.tiles[3] && s3.tiles[3].num, "decision tile count").toBe(0);
  soft(s3.owners.map((o) => o.head), "no trustees group").not.toContain("Your trustees");
});

// Fixed (was BUG): Jotform's library "where" is now Elsewhere (US by default), so Control,
// the step 3 summary and the map agree.
test("Jotform: pre-filled as Elsewhere, and the summary, Control and map agree", async ({ page }) => {
  const a = Object.assign({}, GOOD, { data: "Personal" }); delete a.where; delete a.based;
  await loadAt3(page, { org: "nonprofit", loc: "UK", home: "GB", ccy: "GBP", tools: [{ lib: "jotform", a }] });
  const s3 = await readStep3(page);
  soft(await page.evaluate(() => state.tools[0].where), "pre-filled where").toBe(ELSE);
  await step(page, 4);
  const s4 = await readStep4(page);
  soft(s4.pins.map((p) => p.title), "map").toEqual(["United States: Jotform"]);
  soft(s4.pins[0] && s4.pins[0].cls, "outside pin").toContain("m-out");
  soft(s3.summary, "summary agrees with the map").toBe("0 in the UK, EU or EEA, 1 outside, 0 not sure, and 0 on your devices.");
  soft(s3.reg[0].minis[1], "Control for personal data stored in the US").toBe("Someone in charge: Check"); // 3.5: the check's name; 3.5 r3: Check
});

// Fixed (was BUG): Liechtenstein has a name, is offered, and sits on the Austria point.
test("data kept in Liechtenstein: named, offered in the list, and pinned inside Europe on the Austria point", async ({ page }) => {
  await load(page, { org: "nonprofit", loc: "EU", home: "DK", ccy: "EUR", tools: [
    { custom: { name: "Liechtenstein archive", job: "Archive", k: "Software" }, a: g({ data: "Personal", loc: "LI" }) },
    { custom: { name: "Vienna backup", job: "Backups", k: "Software" }, a: g({ data: "Internal", loc: "AT" }) },
  ] });
  await step(page, 2);
  soft(await page.locator('select[id^="loc-"]').first().locator('option[value="LI"]').count(), "Liechtenstein offered").toBe(1);
  await step(page, 3);
  soft((await readStep3(page)).summary).toBe("2 in the UK, EU or EEA, 0 outside, 0 not sure, and 0 on your devices.");
  await step(page, 4);
  const s4 = await readStep4(page);
  soft(s4.pins.map((p) => p.title).sort(), "pin titles").toEqual(["Austria: Vienna backup", "Liechtenstein: Liechtenstein archive"]);
  soft(s4.table.map((r) => r.place).sort(), "table rows").toEqual(["Austria", "Liechtenstein"]);
  const li = s4.pins.find((p) => p.title.startsWith("Liechtenstein")), at = s4.pins.find((p) => p.title.startsWith("Austria"));
  soft(li && li.cls, "not an outside pin").not.toContain("m-out");
  soft(li && li.cx, "on the Europe map, not in the outside-Europe box").toBeGreaterThan(-10);
  soft(li && li.cx, "on the Austria point").toBe(at && at.cx);
});

// Fixed (was BUG): an app on our computers never shows a personal-account reason. Reproduced
// through the real form: Account "Personal" answered, then the kind changed to an app.
test("an app on our computers with a left-over 'Personal' account shows no personal-account reason", async ({ page }) => {
  await load(page, { org: "nonprofit", loc: "UK", home: "GB", ccy: "GBP", tools: [
    { custom: { name: "Photo archive", job: "Photos", k: "Software" }, a: { owner: "Office manager", account: "Personal", admins: "Two or more", depend: "Important", data: "Personal", signin: "Not offered", copy: "No", value: "Green" } },
  ] });
  await step(page, 2);
  await page.locator('label.bopt:has-text("A program on our computers")').click(); // 3.2: the big answer's label
  await expect.poll(() => page.evaluate(() => state.tools[0].kind)).toBe("App on our computers");
  const s2 = await readStep2(page, 0);
  soft(s2.lights[1], "Control").toBe("Someone in charge Green"); // 3.5: the check's name
  soft(s2.why, "reasons").toEqual(["You have no spare copy you have tried."]);
  await step(page, 3);
  const it = (await readStep3(page)).items.find((x) => x.title === "Photo archive");
  soft(it && it.when).toBe("This year");
  soft(it && it.muted, "What to do reasons").toBe("You have no spare copy you have tried.");
  soft(it && it.bold).toBe("Copy the files somewhere else, and check you can open the copy.");
});

// Fixed (was BUG): a pending Mission concern on a Fix-now tool is also on the trustees' list.
test("the trustees' owner list includes a Mission concern on a tool that needs a fix (example ChatGPT)", async ({ page }) => {
  await load(page, S.example);
  const s3 = await readStep3(page);
  const trustees = s3.owners.find((o) => o.head === "Your trustees");
  soft(trustees && trustees.items.map((x) => x.text), "Your trustees").toEqual(["ChatGPT (staff personal accounts): After the fix, decide on the values concern. The supplier uses information about people that you keep in it to train its AI."]);
  soft(s3.owners[s3.owners.length - 1].head, "trustees come last").toBe("Your trustees");
});

// Fixed (was BUG): the reason follows the organisation's word, Values or Mission.
test("'It does not fit your values.' for a cultural organisation, 'mission' for a charity", async ({ page }) => {
  await loadAt3(page, S.cciValues);
  let s3 = await readStep3(page);
  const it = s3.items.find((x) => x.title === "Instagram (professional account)");
  soft(it && it.muted).toContain("It does not fit your values.");
  // 3.5 r3 (F7): the summary is written to the board, in "our".
  soft(s3.board).toContain("- Instagram (professional account): It does not fit our values.");
  await loadAt3(page, S.ukTrustee);
  s3 = await readStep3(page);
  soft(s3.board).toContain("- Mailchimp: It does not fit our mission.");
});
