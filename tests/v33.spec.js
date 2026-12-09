// Technology Check 3.3 (Paul, 1 Dec 2026): What to do is a tickable plan (state.done, kept in this browser and in a
// saved file), and a new section, "Your technology at a glance", with two tabs: What sits on what (devices, the
// main account, everyday tools, AI tools) and Who holds our information (where it is kept, then the company).
const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const AxeBuilder = require("@axe-core/playwright").default;
const { watchErrors, fresh, step, openDetail, useTheme } = require("./helpers");

const KEY = "stackcheck.v5";
// The worked example as the person's own list, so ticks and tabs are saved (the example itself is never saved).
async function ownExample(page) {
  await fresh(page);
  await page.evaluate(() => {
    // 3.5 r3 (decision 1): the glance is in the fold "See how it fits together", opened here.
    state = example(); state.mode = "own"; state.step = 4; state.foldFits = true;
    render(); save();
  });
  await page.waitForFunction(() => state.step === 4);
}
async function own(page, org, tools) {
  await fresh(page);
  await page.evaluate(([org, tools]) => {
    state = blank(); state.mode = "own"; state.org = org; state.loc = "UK"; state.home = "GB"; state.ccy = "GBP";
    state.tools = tools.map((x) => Object.assign(x.lib ? fromLib(BYID[x.lib]) : fromLib(x.custom), x.a || {}));
    state.cur = 0; render();
  }, [org, tools]);
  await step(page, 3);
}
const OK = { owner: "Office manager", account: "Organisation", admins: "Two or more", data: "Personal", signin: "Yes", recovery: "Yes", depend: "Important", terms: "Yes", where: "UK, EU or EEA", copy: "Yes", exp: "Yes", value: "Green" };
const ok = (a) => Object.assign({}, OK, a || {});
// Fix, Fix, a decision, This year, no action needed: one of each action class.
const MIX = [
  { lib: "zoom", a: ok({ signin: "No" }) },
  { lib: "trello", a: ok({ owner: "", where: "Elsewhere", based: "Elsewhere" }) },
  { lib: "chatgpt", a: ok({ ai: "Yes", data: "Personal" }) },
  { lib: "sage-accounting", a: ok({ exp: "No", copy: "No" }) },
  { lib: "canva", a: OK },
];
// The same hash as the app's lineKey, written out again here: "a" + base 36 of djb2 with XOR.
// 3.5 (Paul, 1 Dec 2026): over the line's stable id ("signin", "admins", "t<kind>|<tool key>", "later|<tool key>",
// "org|<card id>"), not over "k|text", so a tick follows the tool and the kind of action, not the wording.
function djb2x(x) {
  let h = 5381;
  for (let i = 0; i < x.length; i++) h = ((h * 33) ^ x.charCodeAt(i)) >>> 0;
  return "a" + h.toString(36);
}
const plan = (page) => page.$$eval("section.todo li.pcard", (ls) => ls.map((l) => {
  const c = l.querySelector("input[type=checkbox][data-done]");
  return { key: c.dataset.done, checked: c.checked, done: l.classList.contains("done"), text: l.querySelector("label > span").childNodes[0].textContent.trim(), k: +l.closest(".pcol").className.match(/\bk(\d)\b/)[1] };
}));
const box = (page, key) => page.locator(`section.todo input[data-done="${key}"]`);
const expectClass = (a) => (a === "Fix it ourselves, now" ? "now" : /^A decision/.test(a) ? "dec" : a === "This year" ? "year" : a === "Keep" ? "ok" : "none");

// ---------- What to do: a plan with boxes to tick ----------
test("plan: the three columns, a heading count, a box per line, and the progress line", async ({ page }) => {
  await ownExample(page);
  await expect(page.locator("section.todo > .plan")).toHaveCount(1);
  const cols = await page.$$eval("section.todo .plan > div.todogroup.pcol", (gs) => gs.map((g) => [g.className, g.querySelector(":is(h2,h3) .when").textContent, g.querySelector(":is(h2,h3) .muted").textContent, g.querySelectorAll("li.pcard").length]));
  expect(cols.map((c) => c[0])).toEqual(["todogroup pcol k0", "todogroup pcol k1", "todogroup pcol k2"]);
  for (const [, when, count, n] of cols) expect(count, when).toBe(`(${n})`);
  const p = await plan(page);
  expect(p.length).toBe(cols.reduce((a, c) => a + c[3], 0));
  // #planProgress comes after the lead and before the plan, and is a polite status.
  // 3.5 r3: the lead, then "Start with this" (F4), then the line "<N> actions. Ticking marks the job as done. ..." (text review no. 1; W48-19 review wording).
  // W48-19 review (phase 2): the verdict and the picture (each tool's checks, the small map) now come between the lead and "Start with this".
  // 9 Dec design review (W48-19, item 10): the lead (what is fine), the verdict, "Start with this", then one line (how many
  // actions, what a tick does, how many are done), then the plan; the picture of each tool's checks comes after the plan.
  expect(await page.evaluate(() => { const pp = document.getElementById("planProgress"), h = pp.closest("p.planmeta"), fs = h.previousElementSibling, v = fs.previousElementSibling; let nx = h.nextElementSibling; if (nx && nx.id === "prioOnce") nx = nx.nextElementSibling;
    return [fs.id, v.id === "verdict" && v.previousElementSibling.classList.contains("lead"), h.firstChild.textContent + h.childNodes[1].textContent, nx.classList.contains("plan"), !!(nx.compareDocumentPosition(document.querySelector("section.todo .picture")) & Node.DOCUMENT_POSITION_FOLLOWING), pp.getAttribute("role"), pp.getAttribute("aria-live")]; }))
    .toEqual(["firstStep", true, `${p.length} actions. Ticking marks the job as done. To update the checks, change your answer in step 2. `, true, true, "status", "polite"]);
  await expect(page.locator("#planProgress")).toHaveText(`0 of ${p.length} actions done.`);
  // Each box is labelled by the line's words; who follows outside the label.
  for (const l of await page.locator("section.todo li.pcard").all()) {
    await expect(l.locator("label > input[type=checkbox] + span")).toHaveCount(1);
    const who = l.locator(":scope > span.small.muted");
    if (await who.count()) await expect(who).toHaveText(/^\(.+\)$/);
  }
  const first = page.locator("section.todo li.pcard input").first();
  // 3.3 a11y: the name is the action and who does it.
  await expect(first).toHaveAccessibleName(new RegExp("^" + p[0].text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  // With nothing to do there is no progress line. W48-19 review (phase 2, item 4): the three kinds still show, each "None yet".
  await own(page, "nonprofit", [{ lib: "canva", a: OK }]);
  await expect(page.locator("#planProgress")).toHaveCount(0);
  // 9 Dec, Paul's test of 3.8.0 (W48-19): with no action of any kind, one line, not three kinds saying "None yet".
  await expect(page.locator("section.todo .plan")).toHaveCount(0);
  await expect(page.locator("section.todo #planEmpty")).toHaveText("Nothing to fix now, nothing for your trustees to decide, and nothing planned for this year.");
  await expect(page.locator("section.todo input[data-done]")).toHaveCount(0);
});

test("plan: a tick marks the line done, counts it, and survives a redraw, a reload and save and open", async ({ page }) => {
  const errors = watchErrors(page);
  await ownExample(page);
  const p = await plan(page), n = p.length, key = p[1].key;
  expect(n).toBeGreaterThan(2);
  await box(page, key).check();
  await expect(page.locator("section.todo li.pcard").nth(1)).toHaveClass(/\bdone\b/);
  await expect(page.locator("section.todo li.pcard.done")).toHaveCount(1);
  await expect(page.locator("#planProgress")).toHaveText(`1 of ${n} actions done.`);
  expect(await page.evaluate(() => state.done)).toEqual({ [key]: true });
  expect(JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY)).done).toEqual({ [key]: true });

  // A redraw, and a visit to the questions and back.
  await page.evaluate(() => render());
  await expect(box(page, key)).toBeChecked();
  await expect(page.locator("section.todo li.pcard.done")).toHaveCount(1);
  await expect(page.locator("#planProgress")).toHaveText(`1 of ${n} actions done.`);
  await step(page, 2);
  await step(page, 3);
  await expect(box(page, key)).toBeChecked();

  // A reload: the start screen offers to carry on, and the tick is still there.
  await page.reload();
  await page.click("#carryOn");
  await expect.poll(() => page.evaluate(() => state.step)).toBe(4);
  await expect(box(page, key)).toBeChecked();
  await expect(page.locator("#planProgress")).toHaveText(`1 of ${n} actions done.`);
  expect((await plan(page)).filter((l) => l.checked).map((l) => l.key)).toEqual([key]);

  // Save to a file, clear everything, open the file.
  await openDetail(page);
  const [d] = await Promise.all([page.waitForEvent("download"), page.click("#saveFile")]);
  const saved = fs.readFileSync(await d.path(), "utf8");
  expect(JSON.parse(saved).state.done).toEqual({ [key]: true });
  await page.click("#clearAll");
  await page.click("#clearYes");
  await expect.poll(() => page.evaluate(() => state.tools.length)).toBe(0);
  expect(await page.evaluate(() => state.done)).toBeUndefined();
  await page.reload();
  await page.setInputFiles("#openFile0", { name: "saved.json", mimeType: "application/json", buffer: Buffer.from(saved) });
  await expect.poll(() => page.evaluate(() => state.step)).toBe(4);
  await expect(box(page, key)).toBeChecked();
  await expect(page.locator("section.todo li.pcard.done")).toHaveCount(1);
  await expect(page.locator("#planProgress")).toHaveText(`1 of ${n} actions done.`);

  // Untick: gone from the state and storage.
  await box(page, key).uncheck();
  await expect(page.locator("section.todo li.pcard.done")).toHaveCount(0);
  await expect(page.locator("#planProgress")).toHaveText(`0 of ${n} actions done.`);
  expect(await page.evaluate(() => state.done)).toEqual({});
  expect(JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY)).done).toEqual({});

  // Every line ticked.
  for (const l of await page.locator("section.todo li.pcard input").all()) await l.check();
  await expect(page.locator("#planProgress")).toHaveText(`${n} of ${n} actions done. Everything on the plan is done.`);
  await expect(page.locator("section.todo li.pcard.done")).toHaveCount(n);
  expect(errors).toEqual([]);
});

test("plan: a crafted done object is cleaned when a file is opened and when the browser's copy is read", async ({ page }) => {
  await fresh(page);
  const good = Object.fromEntries(Array.from({ length: 250 }, (_, i) => ["a" + i.toString(36), true]));
  const crafted = Object.assign({
    aok1: true, Abad: true, "a-bad": true, ["a" + "1".repeat(14)]: true, a: true, astr: "true", anum: 1, afalse: false, aobj: { y: 1 },
    "<img src=x>": true, constructor: true,
  }, good);
  const r = await page.evaluate((crafted) => {
    const raw = '{"app":"' + FILE_APP + '","state":{"v":7,"stackTab":"<b>","done":' + JSON.stringify(crafted).replace(/^\{/, '{"__proto__":{"polluted":true},') + ',"tools":[{"name":"A"}]}}';
    const s = stateFromFile(raw);
    return { keys: Object.keys(s.done), values: [...new Set(Object.values(s.done))], tab: s.stackTab, proto: Object.getPrototypeOf(s.done) === Object.prototype, polluted: ({}).polluted, ownProto: Object.prototype.hasOwnProperty.call(s.done, "__proto__") };
  }, crafted);
  expect(r.keys.length).toBe(200);
  expect(r.values).toEqual([true]);
  for (const k of r.keys) expect(k).toMatch(/^a[0-9a-z]{1,13}$/);
  expect(r.keys).toContain("aok1");
  for (const k of ["Abad", "a-bad", "a" + "1".repeat(14), "a", "astr", "anum", "afalse", "aobj", "<img src=x>", "constructor"]) expect(r.keys).not.toContain(k);
  expect(r.tab).toBe("layers");
  expect(r.polluted).toBeUndefined();
  expect(r.ownProto).toBe(false);
  // The copy in this browser goes through load(), which cleans it the same way.
  const l = await page.evaluate(([KEY, crafted]) => {
    localStorage.setItem(KEY, JSON.stringify({ v: 7, mode: "own", step: 4, tools: [{ name: "A", key: "A-1" }], stackTab: "holders", done: crafted }));
    const s = load();
    return { keys: Object.keys(s.done), values: [...new Set(Object.values(s.done))], tab: s.stackTab };
  }, [KEY, crafted]);
  expect(l.keys.length).toBe(200);
  expect(l.values).toEqual([true]);
  for (const k of l.keys) expect(k).toMatch(/^a[0-9a-z]{1,13}$/);
  expect(l.tab).toBe("holders");
  // Not an object at all.
  expect(await page.evaluate(() => [cleanDone(null), cleanDone("aok"), cleanDone([true]), cleanDone(7)])).toEqual([{}, {}, {}, {}]);
});

// The id each line should have, worked out from the line's words and the tools (not read from the app's lines).
// 3.5 r3 (F1): a tool's line also names the fix it asks for, as a short code worked out here from the words (s sign-in,
// o name someone, a second person, p move the account; m and the reasons for a decision; r, e, c, w for this year), and
// the organisation card names the steps it holds.
const lineIds = (page, p) => page.evaluate((p) => p.map((l) => {
  const t = state.tools.find((x) => l.text.startsWith(x.name + ": ") || l.text.startsWith(x.name + ", after the fix above: "));
  const has = (re) => re.test(l.text);
  const m = () => (has(/does not fit/) ? "f" : "") + (has(/human rights/) ? "h" : "") + (has(/environmental/) ? "v" : "") + (has(/to train its AI/) ? "i" : "");
  if (t) {
    if (l.text.startsWith(t.name + ", after the fix above: ")) return "later|" + t.key + "|" + m();
    let code;
    if (l.k === 1) code = "m" + m();
    else if (l.k === 2) code = has(/Check whether you still need it/) ? "r" : (has(/Keep your own copy|Keep a spare copy|Copy the files/) ? "e" : "") + (has(/Find out where/) ? "w" : has(/Sort out who/) ? "c" : "");
    else code = (has(/two-step sign-in/) ? "s" : has(/device locking|security updates/) ? "d" + (has(/device locking/) ? "e" : "") + (has(/security updates/) ? "u" : "") : has(/locked if lost/) ? "q" : "") + (has(/Name someone responsible/) ? "o" : "") + (has(/Give a second person full access|second person can get into/) ? "a" : "") + (has(/Move the work to an account|business account|work account in your trading name|personal devices for work/) ? "p" : "");
    return "t" + l.k + "|" + t.key + "|" + code;
  }
  if (/^(Turn on two-step sign-in|Check two-step sign-in)/.test(l.text)) return "signin";
  if (/^(Give a second person full access to|Write down the backup sign-in codes for) /.test(l.text)) return "admins";
  if (/^Name someone responsible for /.test(l.text)) return "owners"; // fix round (item 8)
  if (/^Agree how (we|I) work: /.test(l.text)) return "org|how|" + (state.how.call && state.how.call !== "Yes" ? "c" : "") + (state.how.rule && state.how.rule !== "Yes" ? "r" : "") + (state.how.written && state.how.written !== "Yes" ? "w" : "");
  if (/^Review the tools that are not worth what they cost: /.test(l.text)) return "org|costs";
  return "?" + l.text;
}), p);
// 3.5 (Paul, 1 Dec 2026): ticks follow the tool and the kind of action, not the wording (was: "changes when the
// line's words change").
test("plan: a line's key follows its tool and kind: the same when who or the words change, new for a new tool", async ({ page }) => {
  await ownExample(page);
  const p1 = await plan(page);
  const ids = await lineIds(page, p1);
  expect(ids.filter((x) => x.startsWith("?"))).toEqual([]);
  for (let i = 0; i < p1.length; i++) expect(p1[i].key, p1[i].text).toBe(djb2x(ids[i]));
  expect(new Set(p1.map((l) => l.key)).size).toBe(p1.length);
  // Who changes: the same key.
  await page.evaluate(() => { state.tools.find((t) => t.lib === "mailchimp").owner = "Someone else"; render(); });
  expect((await plan(page)).map((l) => l.key)).toEqual(p1.map((l) => l.key));
  // Tick Mailchimp's line, then change the tool's name: the line's words change, its key does not, so it stays
  // ticked; the other lines keep their keys.
  const mc = p1.find((l) => l.text.startsWith("Mailchimp"));
  expect(mc).toBeTruthy();
  await box(page, mc.key).check();
  await page.evaluate(() => { state.tools.find((t) => t.lib === "mailchimp").name = "Mailchimp Standard"; render(); });
  const p2 = await plan(page);
  const mc2 = p2.find((l) => l.text.startsWith("Mailchimp Standard"));
  expect(mc2.text).not.toBe(mc.text);
  expect(mc2.key).toBe(mc.key);
  expect(mc2.checked).toBe(true);
  expect(p2.map((l) => l.key)).toEqual(p1.map((l) => l.key));
  await expect(page.locator("#planProgress")).toHaveText(`1 of ${p2.length} actions done.`);
  // The same answers in a new list (new tools, with new keys): each tool's lines have new keys, so no tick carries
  // over to another list's tools; the lines not about one tool keep theirs.
  await page.evaluate(() => { const d = state.done; state = example(); state.mode = "own"; state.step = 4; state.done = d; render(); });
  const p3 = await plan(page), ids3 = await lineIds(page, p3);
  expect(p3.map((l) => l.text)).toEqual(p1.map((l) => l.text));
  for (let i = 0; i < p3.length; i++) {
    expect(p3[i].key).toBe(djb2x(ids3[i]));
    if (/^(t\d|later)\|/.test(ids3[i])) expect(p3[i].key, p3[i].text).not.toBe(p1[i].key);
    else expect(p3[i].key, p3[i].text).toBe(p1[i].key);
  }
  expect(p3.filter((l) => l.checked)).toEqual([]);
});

// ---------- Your technology at a glance ----------
test("glance: the section sits between What to do and the map: health, what to do, glance, map, detail", async ({ page }) => {
  await ownExample(page);
  await expect(page.locator("#glanceH")).toHaveText("Your technology at a glance");
  const order = await page.evaluate(() => [...document.querySelectorAll("#healthH, #todoH, #glanceH, #whereH, details.detail")].map((e) => e.id || "detail"));
  // 3.5 r3 (decision 1): plan first, then how each tool is doing, then the glance and the map (one fold), then the detail.
  expect(order).toEqual(["todoH", "healthH", "glanceH", "whereH", "detail"]);
  expect(await page.evaluate(() => !!document.getElementById("glanceH").closest('details[data-fold="fits"]') && !!document.getElementById("whereH").closest('details[data-fold="fits"]'))).toBe(true);
  await expect(page.locator("details.detail section.glance")).toHaveCount(0);
  await expect(page.locator("section.glance")).toHaveAttribute("aria-labelledby", "glanceH");
  // No answered tool: no section.
  await own(page, "nonprofit", [{ lib: "canva" }]);
  await expect(page.locator("section.glance")).toHaveCount(0);
});

test("layers: the worked example's devices, main account (a guess, and said to be one), everyday and AI tools", async ({ page }) => {
  await ownExample(page);
  const layers = await page.$$eval("#panel-layers div.layer", (ss) => ss.map((s) => [s.querySelector(":is(h2,h3)").textContent, [...s.querySelectorAll(".stile:not(.personal) .stop b")].map((b) => b.textContent)]));
  expect(layers.map((l) => l[0])).toEqual(["1Devices", "2Accounts and sign-in", "3Everyday tools", "4AI tools"]);
  expect(layers[0][1]).toEqual(["Laptops on Windows 10 (5)"]);
  expect(layers[1][1]).toEqual(["Microsoft 365 Business Basic"]);
  expect(layers[2][1].slice().sort()).toEqual(["Canva", "Donor CRM (UK-hosted)", "Dropbox", "Mailchimp", "Plausible Analytics", "Zoom Pro"]);
  expect(layers[3][1]).toEqual(["ChatGPT (staff personal accounts)"]);
  expect(await page.evaluate(() => mainAccount(state.tools).name)).toBe("Microsoft 365 Business Basic");
  // Said to be a guess: on the tile, and under the layers.
  const tile = (name) => page.locator("#panel-layers .stile", { has: page.locator(".stop b", { hasText: new RegExp("^" + name.replace(/[()]/g, "\\$&") + "$") }) });
  await expect(tile("Microsoft 365 Business Basic")).toContainText("The main account people sign in with (our guess: the email and files tool you rely on most).");
  await expect(page.locator("#panel-layers > p.small")).toContainText("We have guessed that Microsoft 365 Business Basic is the main account people sign in with.");
  // How people sign in, in words.
  await expect(tile("Mailchimp")).toContainText("Signs in with Microsoft 365 Business Basic? Not asked yet.");
  await expect(tile("Dropbox")).toContainText("In one person's own account.");
  await expect(tile("Laptops on Windows 10 (5)")).toContainText("Everything else is opened on these.");
  // Responsible person, or nobody; the people's details mark.
  await expect(tile("Mailchimp")).toContainText("Responsible: Comms lead");
  await expect(tile("Dropbox").locator(".nobody")).toHaveText("Nobody responsible yet");
  await expect(tile("Dropbox").locator(".pmark")).toHaveText("Sensitive details");
  await expect(tile("Mailchimp").locator(".pmark")).toHaveText("People's details");
  await expect(tile("Canva").locator(".pmark")).toHaveCount(0);
  // Five check marks on each tile, each one said in words, matching the checks.
  const marks = await page.evaluate(() => [...document.querySelectorAll("#panel-layers .stile:not(.personal)")].map((s) => {
    const name = s.querySelector(".stop b").textContent, t = state.tools.find((x) => x.name === name);
    const want = CHECKS.map((c) => { const v = checkVal(t, c[0]); return checkName(c[0]) + ": " + (v === "Green" ? "OK" : v === "Amber" ? "Check" : v === "Red" ? "Problem" : "Not checked"); });
    return [name, [...s.querySelectorAll(".mk .vh")].map((v) => v.textContent), want];
  }));
  for (const [name, got, want] of marks) { expect(got, name).toHaveLength(5); expect(got, name).toEqual(want); }
  // Sized by how much it is relied on.
  await expect(tile("Microsoft 365 Business Basic")).toHaveClass(/\bd-Critical\b/);
  await expect(tile("Canva")).toHaveClass(/\bd-Minor\b/);
  // With no email-and-files tool, there is no guess.
  await own(page, "nonprofit", MIX);
  expect(await page.evaluate(() => mainAccount(state.tools))).toBeNull();
  await expect(page.locator('#panel-layers div.layer:has(#ly-accounts) .stile')).toHaveCount(0);
  await expect(page.locator("#panel-layers")).not.toContainText("We have guessed");
});

test("layers: each tile's colour is its tool's suggested action", async ({ page }) => {
  for (const setUp of [() => ownExample(page), () => own(page, "nonprofit", MIX.concat([{ lib: "win11", a: { owner: "Office manager", account: "The organisation's", admins: "Two or more", depend: "Important", data: "Personal", enc: "No", upd: "Yes", signin: "No", copy: "Yes", value: "Green" } }]))]) {
    await setUp();
    const got = await page.evaluate(() => [...document.querySelectorAll("#panel-layers .stile:not(.personal)")].map((s) => {
      const name = s.querySelector(".stop b").textContent, t = state.tools.find((x) => x.name === name);
      return { name, cls: ["now", "dec", "year", "ok", "none"].filter((c) => s.classList.contains(c)), when: s.querySelector(".stop .when").className, words: s.querySelector(".stop .when").textContent, action: action(t), act: ACT(action(t)) };
    }));
    expect(got.length).toBeGreaterThan(4);
    for (const g of got) {
      expect(g.cls, g.name).toEqual([expectClass(g.action)]);
      expect(g.when, g.name).toBe("when " + expectClass(g.action));
      expect(g.words, g.name).toBe(g.act);
    }
    // The holders' chips agree.
    const chips = await page.evaluate(() => [...document.querySelectorAll("#panel-holders .schip")].map((s) => { const name = s.querySelector("b").textContent; return [name, s.classList, action(state.tools.find((x) => x.name === name))]; }).map(([n, c, a]) => [n, [...c], a]));
    for (const [n, c, a] of chips) expect(c, n).toContain(expectClass(a));
  }
  // The mix has every class but "none".
  const classes = await page.$$eval("#panel-layers .stile:not(.personal)", (ss) => [...new Set(ss.map((s) => ["now", "dec", "year", "ok"].find((c) => s.classList.contains(c))))].sort());
  expect(classes).toEqual(["dec", "now", "ok", "year"]);
});

test("layers: the Personal accounts tile names the tools in one person's name, and only those", async ({ page }) => {
  await ownExample(page);
  const pers = page.locator("#panel-layers div.layer:has(#ly-accounts) .stile.personal");
  await expect(pers).toHaveCount(1);
  await expect(pers).toContainText("Personal accounts");
  await expect(pers).toContainText("Not in the organisation's name: Dropbox, ChatGPT (staff personal accounts). If that person leaves, the work can leave with them.");
  // Devices and apps are never listed there, even marked personal; with no personal account there is no tile.
  await own(page, "nonprofit", [
    { lib: "canva", a: OK },
    { lib: "trello", a: ok({ account: "Personal" }) },
    // 3.5: sign-in answered too (for the device, as the form writes it), so both are checked and drawn in the layers.
    { lib: "win11", a: { owner: "Office manager", account: "Personal", admins: "Two or more", depend: "Important", data: "Personal", enc: "Yes", upd: "Yes", signin: "Yes", copy: "Yes", value: "Green" } },
    { lib: "keepassxc", a: { owner: "Office manager", account: "Personal", admins: "Two or more", depend: "Important", data: "Personal", signin: "Not offered", copy: "Yes", value: "Green" } },
  ]);
  await expect(pers).toContainText("Not in the organisation's name: Trello. If");
  await expect(page.locator("#panel-layers")).toContainText("Laptops on Windows 11");
  await expect(page.locator("#panel-layers")).toContainText("KeePassXC");
  await own(page, "nonprofit", [{ lib: "canva", a: OK }]);
  await expect(page.locator(".stile.personal")).toHaveCount(0);
});

test("holders: the zones follow the where answers, and devices and apps are on your own devices", async ({ page }) => {
  await ownExample(page);
  await page.click("#tab-holders");
  const zones = await page.$$eval("#panel-holders div.zone3", (zs) => zs.map((z) => [z.className, z.querySelector(":is(h2,h3)").textContent, [...z.querySelectorAll(".schip > b")].map((b) => b.textContent).sort()]));
  expect(zones).toEqual([
    ["zone3 z-ukeu", "Kept in the UK or EU (3)", ["Donor CRM (UK-hosted)", "Microsoft 365 Business Basic", "Plausible Analytics"]],
    ["zone3 z-else", "Kept elsewhere (5)", ["Canva", "ChatGPT (staff personal accounts)", "Dropbox", "Mailchimp", "Zoom Pro"]],
    ["zone3 z-unknown", "Not known (0)", []],
    ["zone3 z-own", "On your own devices and computers (1)", ["Laptops on Windows 10 (5)"]],
  ]);
  await expect(page.locator("#panel-holders > p.small").first()).toHaveText("3 kept in the UK or EU · 5 kept elsewhere · 0 not known · 1 on your own devices and computers.");
  await expect(page.locator("#panel-holders div.z-unknown")).toContainText("None.");
  // A mix: the zone is the where answer; Don't know and blank are not known; devices and apps are your own.
  await own(page, "nonprofit", [
    { lib: "canva", a: ok({ where: "Elsewhere" }) },
    { lib: "xero", a: ok({ where: "Don't know" }) },
    { lib: "trello", a: ok({ where: "" }) },
    { lib: "sage-accounting", a: OK },
    // 3.5: a tool is shown once its essential questions are answered, so the app and the devices answer sign-in too
    // (for devices, as the form writes it from locking and updates Yes).
    { lib: "keepassxc", a: { owner: "Office manager", account: "Organisation", admins: "Two or more", depend: "Important", data: "Personal", signin: "Yes", copy: "Yes", value: "Green" } },
    { lib: "win11", a: { owner: "Office manager", account: "The organisation's", admins: "Two or more", depend: "Important", data: "Personal", enc: "Yes", upd: "Yes", signin: "Yes", copy: "Yes", value: "Green" } },
    { custom: { name: "Rota sheet", job: "Volunteer rota", k: "Software" }, a: ok({ where: "UK, EU or EEA" }) },
  ]);
  const got = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll("#panel-holders div.zone3")].map((z) => [z.className.replace("zone3 z-", ""), [...z.querySelectorAll(".schip > b")].map((b) => b.textContent).sort()])));
  const want = await page.evaluate(() => {
    const o = { ukeu: [], else: [], unknown: [], own: [] };
    state.tools.forEach((t) => o[t.kind === "Devices" || t.kind === "App on our computers" ? "own" : t.where === "UK, EU or EEA" ? "ukeu" : t.where === "Elsewhere" ? "else" : "unknown"].push(t.name));
    Object.values(o).forEach((a) => a.sort());
    return o;
  });
  expect(got).toEqual(want);
  expect(got.unknown).toEqual(["Trello", "Xero"]);
  expect(got.own.length).toBe(2);
  // Devices and apps say so instead of a company.
  expect((await page.locator("#panel-holders div.z-own .coy > b").allTextContents()).sort()).toEqual(["Installed on your computers", "Your own devices"]);
});

test("holders: tools are grouped by company, using the library's parent company (Mailchimp under Intuit Inc.)", async ({ page }) => {
  await ownExample(page);
  const groups = await page.$$eval("#panel-holders .coy", (cs) => cs.map((c) => [c.querySelector(":scope > b").textContent, [...c.querySelectorAll(".schip > b")].map((b) => b.textContent)]));
  expect(groups).toContainEqual(["Intuit Inc.", ["Mailchimp"]]);
  expect(groups).toContainEqual(["Supplier not recorded", ["Donor CRM (UK-hosted)"]]);
  expect(groups.map((g) => g[0])).not.toContain("The Rocket Science Group LLC (Intuit Mailchimp)");
  // The library's own record agrees.
  expect(await page.evaluate(() => BYID.mailchimp.par)).toBe("Intuit Inc.");
  // Kept in: the library's countries, on the chip.
  const kept = await page.evaluate(() => BYID.mailchimp.locs.map(countryName).join(", "));
  await expect(page.locator("#panel-holders .schip", { has: page.locator("b", { hasText: /^Mailchimp$/ }) }).locator(".kept")).toHaveText("Kept in: " + kept);
  // Two tools from one parent company are one group, in the same zone.
  const pair = await page.evaluate(() => {
    const by = {};
    LIB.forEach((g) => g.items.forEach((l) => { if (l.par && l.k !== "Devices" && l.k !== "App on our computers" && l.k !== "AI tool") (by[l.par] = by[l.par] || []).push(l.id); }));
    const k = Object.keys(by).find((p) => by[p].length >= 2);
    return k ? [k, by[k].slice(0, 2)] : null;
  });
  expect(pair).not.toBeNull();
  await own(page, "nonprofit", pair[1].map((lib) => ({ lib, a: ok({ where: "Elsewhere" }) })));
  const g2 = await page.$$eval("#panel-holders div.z-else .coy", (cs) => cs.map((c) => [c.querySelector(":scope > b").textContent, c.querySelectorAll(".schip").length]));
  expect(g2).toEqual([[pair[0], 2]]);
  // A hand-added tool with a supplier base answer says where the supplier is based.
  await own(page, "nonprofit", [{ custom: { name: "Rota sheet", job: "Volunteer rota", k: "Software" }, a: ok({ where: "Elsewhere", based: "Elsewhere" }) }]);
  await expect(page.locator("#panel-holders .coy")).toContainText("Supplier not recorded · Supplier based: Elsewhere");
});

test("tabs: click and arrow keys switch the views, and the choice is remembered", async ({ page }) => {
  await ownExample(page);
  const tabs = page.getByRole("tablist", { name: "Two views" });
  await expect(tabs.getByRole("tab")).toHaveText(["What sits on what", "Who holds our information"]);
  const L = page.locator("#tab-layers"), H = page.locator("#tab-holders");
  const shown = async (which) => {
    const other = which === "layers" ? "holders" : "layers";
    await expect(page.locator("#tab-" + which)).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#tab-" + other)).toHaveAttribute("aria-selected", "false");
    await expect(page.locator("#tab-" + other)).toHaveAttribute("tabindex", "-1");
    expect(await page.locator("#tab-" + which).evaluate((e) => e.tabIndex)).toBe(0);
    await expect(page.locator("#panel-" + which)).toBeVisible();
    await expect(page.locator("#panel-" + other)).toBeHidden();
    await expect(page.locator("#panel-" + which)).toHaveAttribute("aria-labelledby", "tab-" + which);
    expect(await page.evaluate(() => state.stackTab || "layers")).toBe(which); // not set until a tab is chosen
  };
  await shown("layers");
  await H.click();
  await shown("holders");
  expect(JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY)).stackTab).toBe("holders");
  await L.click();
  await shown("layers");
  // Arrow keys move and focus, and wrap at both ends.
  await L.focus();
  await page.keyboard.press("ArrowRight");
  await shown("holders");
  await expect(H).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await shown("layers");
  await expect(L).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await shown("holders");
  await expect(H).toBeFocused();
  // Other keys do nothing.
  await page.keyboard.press("ArrowDown");
  await shown("holders");
  // Remembered through a redraw, a reload and a saved file.
  await page.evaluate(() => render());
  await shown("holders");
  await page.reload();
  await page.click("#carryOn");
  await expect.poll(() => page.evaluate(() => state.step)).toBe(4);
  await shown("holders");
  const file = await page.evaluate(() => JSON.stringify({ app: FILE_APP, state }));
  expect(await page.evaluate((f) => stateFromFile(f).stackTab, file)).toBe("holders");
  // A tab press from the active tab leaves the tab list (one tab stop).
  await H.focus();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement.getAttribute("role"))).not.toBe("tab");
});

test("glance: every tool name is shown as text in both views, never as markup, with no policy violation", async ({ page }) => {
  const errors = watchErrors(page);
  await fresh(page);
  await page.evaluate(() => { window.__csp = []; window.__pwn = 0; document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(e.violatedDirective + " " + e.blockedURI)); });
  const NAMES = {
    main: '<img src=x onerror="window.__pwn=1">Mail & files',
    custom: '<b>Rota</b> "sheet" <script>window.__pwn=2</script>',
    personal: "<i>Own</i> <svg onload=window.__pwn=3>",
    ai: "<a href=javascript:alert(1)>Chat</a>",
    device: "<u>Laptops</u>",
  };
  await page.evaluate((N) => {
    state = blank(); state.mode = "own"; state.org = "nonprofit";
    const a = { owner: '<em>Lead</em>', account: "Organisation", admins: "Two or more", data: "Personal", signin: "Yes", recovery: "Yes", depend: "Critical", terms: "Yes", where: "UK, EU or EEA", copy: "Yes", exp: "Yes", value: "Green" };
    state.tools = [
      Object.assign(fromLib(BYID["microsoft-365"]), a, { name: N.main }),
      Object.assign(fromLib({ name: N.custom, job: "<i>rota</i>", k: "Software" }), a, { where: "Elsewhere", based: "<b>Mars</b>" }),
      Object.assign(fromLib(BYID["dropbox"]), a, { name: N.personal, account: "Personal", depend: "Important" }),
      Object.assign(fromLib(BYID["chatgpt"]), a, { name: N.ai, ai: "No", where: "Don't know" }),
      Object.assign(fromLib(BYID["win11"]), { name: N.device, owner: "Office manager", account: "The organisation's", admins: "Two or more", depend: "Important", data: "Personal", enc: "Yes", upd: "Yes", signin: "Yes", copy: "Yes", value: "Green" }), // 3.5: signin as the form writes it
    ];
    state.step = 4; state.foldFits = true; render(); // 3.5 r3: the glance is in the fold "See how it fits together"
  }, NAMES);
  for (const tab of ["layers", "holders"]) {
    await page.click("#tab-" + tab);
    await page.$$eval("section.glance details", (ds) => ds.forEach((d) => (d.open = true)));
    const panel = page.locator("#panel-" + tab);
    expect(await panel.locator("img, script, svg, u, em, a, b b, b i, i:not(.mk > i)").count(), tab).toBe(0);
    const text = await panel.textContent();
    for (const [k, n] of Object.entries(NAMES)) expect(text, `${tab}: ${k}`).toContain(n);
  }
  // The main account's name is also in the other tiles' sign-in words and the note under the layers.
  await page.click("#tab-layers");
  await expect(page.locator("#panel-layers > p.small")).toContainText(`We have guessed that ${NAMES.main} is the main account`);
  await expect(page.locator("#panel-layers .stile.personal")).toContainText(NAMES.personal);
  await expect(page.locator("#panel-layers")).toContainText("Responsible: <em>Lead</em>");
  await page.click("#tab-holders");
  await expect(page.locator("#panel-holders")).toContainText("Supplier based: <b>Mars</b>");
  expect(await page.evaluate(() => [window.__pwn, window.__csp])).toEqual([0, []]);
  expect(await page.locator("section.glance [style]").count()).toBe(0);
  expect(errors).toEqual([]);
});

test("glance: the table equivalents list every answered tool, once each", async ({ page }) => {
  // 3.5: "answered" here is checked (essentialsDone): a half-answered tool is left out of the glance too.
  for (const setUp of [() => ownExample(page), () => own(page, "nonprofit", MIX.concat([{ lib: "xero" }, { lib: "trello", a: { name: "Trello (half answered)", data: "Personal", owner: "Office manager" } }, { lib: "win11", a: { owner: "Office manager", account: "The organisation's", admins: "Two or more", depend: "Important", data: "Personal", enc: "Yes", upd: "Yes", signin: "Yes", copy: "Yes", value: "Green" } }]))]) {
    await setUp();
    const answered = await page.evaluate(() => state.tools.filter(essentialsDone).map((t) => t.name).sort());
    const all = await page.evaluate(() => state.tools.map((t) => t.name));
    for (const [tab, summary] of [["layers", "What sits on what, as a table"], ["holders", "Who holds our information, as a table"]]) {
      await page.click("#tab-" + tab);
      const d = page.locator(`#panel-${tab} details.facts`, { has: page.locator("summary", { hasText: summary }) });
      await expect(d).toHaveCount(1);
      await d.locator("summary").click();
      const rows = await d.locator("tbody th[scope=row]").allTextContents();
      expect(rows.slice().sort(), tab).toEqual(answered);
      // Each row's What to do is the tool's action, in words.
      const acts = await d.evaluate((d) => [...d.querySelectorAll("tbody tr")].map((tr) => { const t = state.tools.find((x) => x.name === tr.querySelector("th").textContent); return [tr.querySelector("th").textContent, [...tr.querySelectorAll("td")].map((c) => c.textContent).includes(ACT(action(t)))]; }));
      for (const [n, has] of acts) expect(has, `${tab}: ${n}`).toBe(true);
      // And the boxes show the same tools as the table.
      const shown = await page.$$eval(tab === "layers" ? "#panel-layers .stile:not(.personal) .stop b" : "#panel-holders .schip > b", (bs) => bs.map((b) => b.textContent).sort());
      expect(shown, tab).toEqual(answered);
    }
    if (all.length !== answered.length) { expect(answered).not.toContain("Xero"); expect(answered).not.toContain("Trello (half answered)"); expect(answered).toContain("Laptops on Windows 11"); } // an unanswered or half-answered tool is not shown
  }
});

test("glance: at phone width the table equivalents still say which column each answer is in", async ({ page }) => {
  // The glance tables reuse class "reg", whose narrow-screen rule (styles.css, max-width 700px) hides the thead and
  // stacks the cells, labelling each from its data-label attribute. The register's cells have data-label; the
  // glance tables' cells have none, so at 320px "Critical", "Office manager" and so on stand with no column name.
  await page.setViewportSize({ width: 320, height: 900 });
  await ownExample(page);
  for (const tab of ["layers", "holders"]) {
    await page.click("#tab-" + tab);
    await page.$$eval("section.glance details", (ds) => ds.forEach((d) => (d.open = true)));
    const r = await page.locator(`#panel-${tab} table`).evaluate((t) => ({
      headVisible: t.querySelector("thead").getBoundingClientRect().height > 1,
      stacked: getComputedStyle(t.querySelector("td")).display === "block",
      unlabelled: [...t.querySelectorAll("td")].filter((c) => !c.dataset.label).length,
    }));
    // Suspected app bug (3.3): fails while the glance tables stack without labels.
    expect.soft(r.headVisible || !r.stacked || r.unlabelled === 0, `${tab}: ${JSON.stringify(r)}`).toBe(true);
  }
});

// ---------- axe on the report with each tab open ----------
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const summary = (v) => v.map((x) => `${x.impact} ${x.id}: ${x.help} (${x.nodes.length}) e.g. ${x.nodes[0].target.join(" ")}`);
for (const scheme of ["light", "dark"]) {
  for (const width of [1280, 320]) {
    for (const tab of ["layers", "holders"]) {
      test(`axe 3.3: report with ${tab} open, ${scheme}, ${width}px`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await page.setViewportSize({ width, height: 900 });
        await fresh(page);
        await useTheme(page, scheme); // the page's own switch: the light run is light (fix round, 8 Dec 2026)
        await page.evaluate((s) => { document.documentElement.dataset.theme = s; }, scheme);
        await own(page, "nonprofit", MIX.concat([{ lib: "microsoft-365", a: ok({ depend: "Critical" }) }, { lib: "dropbox", a: ok({ account: "Personal", data: "Sensitive" }) }, { lib: "win11", a: { owner: "Office manager", account: "The organisation's", admins: "Two or more", depend: "Important", data: "Personal", enc: "No", upd: "Yes", signin: "No", copy: "Yes", value: "Green" } }, { lib: "xero" }]));
        await page.evaluate((s) => { document.documentElement.dataset.theme = s; }, scheme);
        // A ticked line too, so the done style is checked.
        await page.locator("section.todo input[data-done]").first().check();
        await page.click("#tab-" + tab);
        await page.$$eval("section.glance details", (ds) => ds.forEach((d) => (d.open = true)));
        await expect(page.locator("#panel-" + tab)).toBeVisible();
        // The tick and the tab click scroll the page; on CI's fonts the ticked box then sat under the sticky step
        // bar, and axe counted the overlap against its 24px size. Checked from the top of the page instead.
        await page.evaluate(() => window.scrollTo(0, 0));
        const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        const blocking = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
        const other = r.violations.filter((v) => !blocking.includes(v));
        if (other.length) console.log(`3.3 ${tab} ${scheme} ${width}px, moderate or minor:\n  ` + summary(other).join("\n  "));
        expect(summary(blocking)).toEqual([]);
        // No sideways scroll at 320px.
        if (width === 320) expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      });
    }
  }
}

// Privacy check, 1 Dec 2026: a crafted "depend" cannot add classes or text, and old ticks are dropped.
test("a crafted depend value is cleared, and ticks for actions no longer on the plan are dropped", async ({ page }) => {
  await fresh(page);
  const r = await page.evaluate(() => {
    const s = stateFromFile(JSON.stringify({ app: FILE_APP, state: { v: 7, tools: [{ name: "Hidden", data: "Personal", depend: "x vh" }, { name: "C", depend: "constructor" }], done: { aold1: true } } }));
    state = s; state.mode = "own"; go(4);
    return [s.tools.map((t) => t.depend), document.querySelectorAll(".stile.vh, .stile.x").length, Object.keys(state.done)];
  });
  expect(r).toEqual([["", ""], 0, []]);
});

// Flow review, 1 Dec 2026: on a first visit, the step bar starts the person's own list rather than the read-only
// example; and choices made on the start screen survive a look at the example.
test("first visit: the step bar starts your own list, and start-screen choices survive the example", async ({ page }) => {
  await fresh(page);
  // 9 Dec design review (W48-19, item 9): the start screen shows no step bar; its buttons keep their rule (a first visit
  // starts the person's own list), checked here by pressing the hidden button from script.
  await expect(page.locator("nav.steps")).toBeHidden();
  await page.evaluate(() => document.getElementById("nav1").click());
  await page.waitForFunction(() => state.step === 2);
  expect(await page.evaluate(() => [state.mode, state.tools.length])).toEqual(["own", 0]);
  await fresh(page);
  await page.getByLabel("A sole trader or freelancer").check();
  await page.click("#seeExample");
  await page.waitForFunction(() => state.step === 4);
  await page.evaluate(() => document.getElementById("startOwn").click());
  await page.waitForFunction(() => state.step === 2);
  expect(await page.evaluate(() => [state.mode, state.org])).toEqual(["own", "sole"]);
});
