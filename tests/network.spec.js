// The privacy claim, claims.md row 28: "No account. Your answers stay in this
// browser and are never sent anywhere." A marker is typed into every text field
// and picked in every option; the test fails if the marker appears in any
// request, or if any request goes anywhere but this page's own files and the
// analytics host. See skills/stack-check-privacy in the Jura Labs brain.
const { test, expect } = require("@playwright/test");
const { fresh, step, matters, pick } = require("./helpers");

const MARKER = "SC-MARKER-7f3a";
const ANALYTICS = "analytics.juralabs.org";
// The only analytics events, with every value they can carry (Paul, 30 Sep 2026).
const EVENTS = ["start-own", "register-download", "guide-visit"];
// Every page title Umami may see: fixed per screen, never following an answer or the organisation type.
const TITLES = ["Technology Check by Jura Labs: stay in command of your technology", "How this works: Technology Check", "What matters: Technology Check",
  "Step 1 of 3, Your tools: Technology Check", "Step 2 of 3, The questions: Technology Check", "Step 3 of 3, What to do: Technology Check"];
const EVENT_DATA = { place: ["start", "start-new-list", "example-banner", "footer", "card"], format: ["xlsx", "ods"] };

// 3.1: every option of "Who is this for?" and "Where are you based?", the EU country and the currency. Each
// choice redraws the screen, so the inputs are found again after every click.
async function walkOrg(page, where) {
  await page.$$eval("#view details", (ds) => ds.forEach((d) => (d.open = true)));
  for (const name of ["org", "loc"]) {
    const n = await page.locator(`#view input[name="${name}"]`).count();
    expect(n, `${where}: ${name} options`).toBeGreaterThan(1);
    for (let k = 0; k < n; k++) await page.locator(`#view input[name="${name}"]`).nth(k).evaluate((e) => e.click());
  }
  // Europe, so the country is offered; then a country and a currency.
  await page.locator('#view input[name="loc"][value="EU"]').evaluate((e) => e.click());
  await page.$$eval("#view details", (ds) => ds.forEach((d) => (d.open = true)));
  await page.selectOption("#home", { index: 1 });
  await page.$$eval("#view details", (ds) => ds.forEach((d) => (d.open = true))); // the country redraws the screen
  await page.selectOption("#ccy", "SEK");
  // Back to a charity, so the rest of the walk asks the charity questions.
  await page.locator('#view input[name="org"][value="nonprofit"]').evaluate((e) => e.click());
}

test("nothing typed or chosen is sent anywhere", async ({ page, baseURL }) => {
  // 3.2: the walk now ticks a tool in each of the ten jobs and fills the grid too, so it takes longer (3.8.0: question-first in place of the grid).
  test.setTimeout(180000);
  const requests = [];
  page.on("request", (r) => requests.push({ url: r.url(), headers: JSON.stringify(r.headers()), body: r.postData() || "" }));
  page.on("websocket", (ws) => requests.push({ url: ws.url(), headers: "", body: "websocket" }));

  // Let the real Umami script count this test host too, so what it would send
  // on check.juralabs.org is sent here, captured, and checked below.
  await page.route("**/index.html", async (route) => {
    const res = await route.fetch();
    const html = (await res.text()).replace('data-domains="check.juralabs.org"', 'data-domains="check.juralabs.org,127.0.0.1"');
    await route.fulfill({ response: res, body: html });
  });
  await fresh(page);
  await page.waitForFunction(() => !!window.umami);
  // 3.1: who it is for is on the start screen: every organisation type and place, the country and the currency.
  await walkOrg(page, "start");
  await page.click("#startNew");
  // ...and folded at the top of the list of tools, where it is walked again on the person's own list.
  await page.locator('details[data-fold1="org"] > summary').click();
  await walkOrg(page, "list");

  // 3.0: What matters to us (step 1): a high priority, a lower one, one set back, an approach and every How we work answer.
  await matters(page);
  await page.locator('[data-prio][data-v="High"]:not([disabled])').first().click();
  await page.locator('[data-prio][data-v="High"]:not([disabled])').first().click();
  await page.locator('[data-prio][data-v="Lower"]:not([disabled])').first().click();
  await page.locator('[data-prio][data-v="Important"]').first().click();
  await page.locator('#view input[name="pace"]').first().evaluate((e) => e.click());
  for (const g of await page.$$eval('#view input[type="radio"][name^="how-"]', (els) => [...new Set(els.map((e) => e.name))])) {
    const n = await page.locator(`#view input[name="${g}"]`).count();
    for (let k = 0; k < n; k++) await page.locator(`#view input[name="${g}"]`).nth(k).evaluate((e) => e.click());
  }
  // How this works, from step 1 and from the footer, and back.
  await page.click("#toHow");
  await expect(page.locator("#hwH")).toBeVisible();
  await page.click("#hwBack");
  await page.click("#footHow");
  await expect(page.locator("#hwH")).toBeVisible();
  await page.click("#hwBack");
  await step(page, 1);

  // A custom tool named with the marker, plus library tools.
  // Every fold open, so the marker also goes into fields that start folded (claims row 28, 28 Oct 2026).
  await page.$$eval("details", (ds) => ds.forEach((d) => (d.open = true)));
  await page.fill("#newName", MARKER + " tool");
  await page.fill("#newJob", MARKER + " job");
  await page.click("#addTool");
  // 3.2: the list is guided by job. Four tools in the first job, as before, then one in each of the other nine,
  // moving with Next job, Skip and Previous job, so every job screen and its buttons are walked.
  const visible = () => page.locator("section.job:not([hidden]) button.chip[data-lib]:not([hidden])");
  const jobs = new Set();
  for (let i = 0; i < 4; i++) await visible().nth(i).click();
  jobs.add(await page.evaluate(() => state.job));
  await page.click("#jobSkip");                       // to job 2 without ticking
  await page.click("#jobPrev");                       // back to job 1
  expect(await page.evaluate(() => state.job)).toBe(0);
  let navs = 2;
  for (let j = 1; j < 10; j++) {
    await page.click("#jobNext"); navs++;
    expect(await page.evaluate(() => state.job)).toBe(j);
    await expect(page.locator("#jobProgress")).toHaveText(`Job ${j + 1} of 10.`);
    // An AI tool in the AI job, so the AI questions (PR #47, 30 Nov 2026) are walked.
    const ai = page.locator('section.job:not([hidden]) button.chip[data-lib="chatgpt"]');
    if (await ai.count()) await ai.click(); else await visible().first().click();
    jobs.add(await page.evaluate(() => state.job));
  }
  expect(jobs.size, "jobs walked").toBe(10);
  expect(navs, "job buttons used").toBeGreaterThan(0);
  expect(await page.evaluate(() => state.tools.some((t) => t.lib === "chatgpt")), "an AI tool").toBe(true);
  await page.fill("#findTool", MARKER).catch(() => {});

  // Step 2: every text field on every tool, and one option in every group.
  await step(page, 2);
  const n = await page.evaluate(() => state.tools.length);
  for (let i = 0; i < n; i++) {
    await page.$$eval("details", (ds) => ds.forEach((d) => (d.open = true)));
    for (const input of await page.locator('#view input[type="text"], #view input:not([type]), #view textarea').all()) {
      if (await input.isVisible() && await input.isEditable()) await input.fill(MARKER + " " + i);
    }
    for (const input of await page.locator('#view input[type="number"]').all()) {
      if (await input.isVisible() && await input.isEditable()) await input.fill("7");
    }
    // Choose in the page, not by a forced click at the radio's position: a hidden radio has no
    // position, and a forced click there can land on a header link and leave the page.
    // Keep an AI tool an AI tool: the first kind option would turn it into Software and hide its AI questions.
    const ai = await page.evaluate(() => state.tools[state.cur].kind === "AI tool");
    // 3.0: Critical first, so the supplier questions show (depend redraws the questions), then every group,
    // asked again after each pass, with the People fold open.
    const crit = page.locator('#view input[type="radio"][name^="depend-"][value="Critical"]');
    if (await crit.count()) await crit.evaluate((e) => e.click());
    const done = new Set();
    // 3.2: the essentials are big answer cards (label.bopt); those are chosen by clicking the card itself.
    expect(await page.locator("#view label.bopt").count(), `tool ${i}: big answers`).toBeGreaterThan(0);
    let cards = 0;
    for (let pass = 0; pass < 3; pass++) {
      await page.$$eval("details", (ds) => ds.forEach((d) => (d.open = true)));
      const groups = await page.$$eval('#view input[type="radio"]', (els) => [...new Set(els.map((e) => e.name))]);
      for (const g of groups.filter((g) => !done.has(g) && !g.startsWith("depend-") && !(ai && g.startsWith("kind-")))) {
        done.add(g);
        const r = page.locator(`#view input[type="radio"][name="${g}"]`).first();
        if (await r.count()) cards += await r.evaluate((e) => { const l = e.closest("label.bopt"); (l || e).click(); return l ? 1 : 0; });
      }
    }
    expect(cards, `tool ${i}: big answer cards clicked`).toBeGreaterThan(0);
    await page.click("#nextT");
  }
  // 3.5 r3 (decision 2): after the last tool, How we work: every answer of every question.
  await expect(page.locator("#howH")).toBeVisible();
  for (const g of await page.$$eval('#view input[type="radio"][name^="how-"]', (els) => [...new Set(els.map((e) => e.name))])) {
    const n = await page.locator(`#view input[name="${g}"]`).count();
    for (let k = 0; k < n; k++) await page.locator(`#view input[name="${g}"]`).nth(k).evaluate((e) => e.click());
  }

  // 9 Dec design review (W48-19, item 16): the all-tools grid is retired (Paul, 9 Dec 2026), so the second way to
  // answer walked here is question-first, like for like: the marker in every "Who is responsible" box, and a choice
  // for every tool in every question (the second option, so each answer changes).
  await step(page, 2);
  await page.click("#toQF");
  await expect(page.locator("#qfH")).toBeVisible();
  let qsWalked = 0, qfOwners = 0, qfGroups = 0;
  for (let guard = 0; guard < 40 && (await page.locator("#qfH").count()); guard++) {
    const owners = page.locator("#view [data-qfo]");
    for (const o of await owners.all()) { await o.fill(MARKER + " qf"); qfOwners++; }
    for (const g of await page.$$eval('#view .qftools input[type="radio"]', (els) => [...new Set(els.map((e) => e.name))])) {
      const opts = page.locator(`#view .qftools input[name="${g}"]`);
      if ((await opts.count()) > 1) { await opts.nth(1).evaluate((e) => e.click()); qfGroups++; }
    }
    qsWalked++;
    await page.click("#qfNext");
  }
  expect(qfOwners, "question-first owner boxes").toBe(n);
  expect(qfGroups, "question-first answer groups").toBeGreaterThan(0);
  expect(qsWalked, "questions walked").toBeGreaterThan(5);
  expect(await page.evaluate(() => JSON.stringify(localStorage)), "question-first answers are kept").toContain(MARKER + " qf");
  // 3.5 r3 (decision 2): How we work is offered until it is answered or skipped; here it is left with See what to do.
  await page.click("#howNext");
  await page.waitForFunction(() => state.step === 4);
  // 3.5: every tool is fully answered by now, so the marker tool is checked and reaches the plan, the health table,
  // the glance and the summary, and its words are walked there too.
  expect(await page.evaluate(() => state.tools.filter((t) => !essentialsDone(t)).map((t) => t.name)), "every tool checked").toEqual([]);
  // 3.2: the health table: every Why, then every filter.
  const whys = page.locator("#view [data-hwhy]");
  expect(await whys.count(), "Why buttons").toBeGreaterThan(0);
  for (const w of await whys.all()) await w.click();
  // 9 Dec fix round (W48-19, design item 15): the health table has no filters now; every Why above is still pressed.
  expect(await page.locator("#view [data-hf]").count(), "health filters").toBe(0);
  // 9 Dec fix round (W48-19, walk-through items 1 and 5): the set-up line's button on What to do, to the set-up at the top
  // of step 1 (where every place, Europe and its countries included, was walked above).
  await step(page, 3);
  await page.click("#setChange");
  await expect(page.locator('details[data-fold1="org"]')).toHaveAttribute("open", "");
  await page.evaluate(() => { state.qmode = false; }); // back to one tool at a time for the rest of the walk

  // Steps 3 and 4: every text field there too.
  for (const s of [3, 4]) {
    await step(page, s);
    await page.$$eval("details", (ds) => ds.forEach((d) => (d.open = true)));
    for (const input of await page.locator('#view input[type="text"], #view textarea').all()) {
      if (await input.isVisible() && await input.isEditable()) await input.fill(MARKER + " step" + s);
    }
  }
  await step(page, 3);
  // 3.0: How this works from the results too.
  await page.click("#toHow2");
  await expect(page.locator("#hwH")).toBeVisible();
  await page.click("#hwBack");
  await step(page, 3);
  // 3.3: tick a line of the plan in What to do, and switch both tabs of Your technology at a glance (by click and by
  // arrow key), ending on Who holds our information.
  const planBox = page.locator("section.todo input[data-done]").first();
  expect(await page.locator("section.todo input[data-done]").count(), "plan boxes").toBeGreaterThan(0);
  await planBox.check();
  await expect(planBox).toBeChecked();
  await page.click("#tab-holders");
  await expect(page.locator("#panel-holders")).toBeVisible();
  await page.locator("#tab-holders").press("ArrowLeft");
  await expect(page.locator("#panel-layers")).toBeVisible();
  await page.click("#tab-holders");
  await expect(page.locator("#panel-holders")).toBeVisible();

  // 9 Dec design review (W48-19, 3.8.0): the new controls send nothing either: the footer's moved texts, the theme
  // switch, the feedback strip (which shows only check names and words) and, from the start screen, "Set up for" and
  // "Carry on where you left off".
  await page.click("#footFacts");
  await page.click("#hwBack");
  await page.click("#footLicence");
  await page.click("#hwBack");
  await page.click("#themeBtn");
  await page.click("#themeBtn");
  const strip = await page.evaluate(() => { const s = document.getElementById("soFarText"); return s ? s.textContent : ""; });
  expect(strip).not.toContain(MARKER);
  await page.evaluate(() => go(0));
  const setup = page.locator("details.setup > summary");
  if (await setup.count()) await setup.click();
  await page.click("#carryOn");
  await step(page, 3);

  // The marker was really entered: it is in this browser's storage...
  const stored = await page.evaluate(() => JSON.stringify(localStorage));
  expect(stored).toContain(MARKER);
  // ...including the fields under More detail and the Mission check, which start folded.
  const plainStored = stored.replace(/\\/g, "");
  for (const f of ["renewal", "approved"]) expect(plainStored, f).toContain(`"${f}":"${MARKER}`);
  expect(plainStored).toContain('"cost":7');
  for (const f of ["reads", "act", "keep"]) expect(plainStored, f).toMatch(new RegExp(`"${f}":"[^"]+"`));
  // 3.0: What matters to us, and the people and supplier questions, are kept too.
  expect(plainStored, "prio").toMatch(/"prio":\{[^}]*"(High|Lower)"/);
  expect(plainStored, "pace").toMatch(/"pace":"[a-z]+"/);
  expect(plainStored, "how").toMatch(/"how":\{"[^}]+\}/);
  for (const f of ["access", "whyhave", "supc", "notice", "others"]) expect(plainStored, f).toMatch(new RegExp(`"${f}":"[^"]+"`));
  // 3.1: the start screen and list choices (organisation, place, country, currency) and More about this tool are kept.
  expect(plainStored, "org").toContain('"org":"nonprofit"');
  expect(plainStored, "loc").toContain('"loc":"EU"');
  expect(plainStored, "ccy").toContain('"ccy":"SEK"');
  expect(plainStored, "ccyMine").toContain('"ccyMine":true');
  for (const f of ["job", "users", "hours", "renewal"]) expect(plainStored, f).toMatch(new RegExp(`"${f}":"?(${MARKER}|7)`));
  // 3.3: the ticked line (state.done) and the chosen tab (state.stackTab) are kept too.
  expect(plainStored, "done").toMatch(/"done":\{"a[0-9a-z]{1,13}":true\}/);
  expect(plainStored, "stackTab").toContain('"stackTab":"holders"');
  // ...and never in the address bar, which analytics would record.
  expect(page.url()).not.toContain(MARKER);

  const origin = new URL(baseURL).host;
  const offsite = requests.filter((r) => { const h = new URL(r.url).host; return h !== origin && h !== ANALYTICS; });
  expect(offsite, "requests to other hosts").toEqual([]);
  const leaks = requests.filter((r) => (r.url + r.headers + r.body).includes(MARKER));
  expect(leaks, "requests carrying what the user entered").toEqual([]);
  const analytics = requests.filter((r) => new URL(r.url).host === ANALYTICS);
  for (const r of analytics) expect(new URL(r.url).search + new URL(r.url).hash).toBe("");

  // What Umami actually sent: page views only, the path only, never the marker.
  expect(page.analyticsSent.length, "Umami counted the visit").toBeGreaterThan(0);
  for (const sent of page.analyticsSent) {
    expect(sent.body).not.toContain(MARKER);
    const payload = JSON.parse(sent.body).payload;
    const sentUrl = new URL(payload.url, "https://check.juralabs.org");
    expect(sentUrl.search + sentUrl.hash, "no query or hash in the counted address").toBe("");
    expect(JSON.parse(sent.body).type).toBe("event");
    if (payload.title !== undefined) expect(TITLES, "a fixed page title").toContain(payload.title);
    // Named events (decision 2026-09-30-stack-check-analytics-events) carry fixed names and values only.
    if (payload.name !== undefined) {
      expect(EVENTS, "a known event").toContain(payload.name);
      for (const [k, v] of Object.entries(payload.data || {})) expect(EVENT_DATA[k] || [], `event data ${k}`).toContain(v);
    }
  }
  // Clicking "Start your own" was counted as a named event, and nothing else was.
  expect(page.analyticsSent.map((x) => JSON.parse(x.body).payload.name).filter(Boolean)).toContain("start-own");
  // Every element with an analytics event uses a known name and fixed values.
  // 3.0: What matters to us and How this works too. 3.1: and the start screen, with who it is for.
  for (const s of ["start", "matters", "how", 1, 2, 3, 4]) {
    if (s === "start") await page.evaluate(() => { HOWV = false; go(0); });
    else if (s === "matters") await matters(page);
    else if (s === "how") { await page.click("#footHow"); await expect(page.locator("#hwH")).toBeVisible(); }
    else await step(page, s);
    const attrs = await page.locator("[data-umami-event]").evaluateAll((els) => els.map((e) => Object.fromEntries([...e.attributes].filter((a) => a.name.startsWith("data-umami-event")).map((a) => [a.name, a.value]))));
    for (const a of attrs) {
      expect(EVENTS).toContain(a["data-umami-event"]);
      for (const [k, v] of Object.entries(a)) if (k !== "data-umami-event") expect(EVENT_DATA[k.replace("data-umami-event-", "")] || []).toContain(v);
    }
  }
});

// Opening a saved file is read in the browser only: a file carrying the marker in tool names, owners
// and notes is refused with "Keep my list", then opened with "Replace it" (privacy check, 30 Oct 2026).
test("a saved file's contents are never sent anywhere, whether kept out or opened", async ({ page, baseURL }) => {
  const requests = [];
  page.on("request", (r) => requests.push({ url: r.url(), headers: JSON.stringify(r.headers()), body: r.postData() || "" }));
  page.on("websocket", (ws) => requests.push({ url: ws.url(), headers: "", body: "websocket" }));
  await page.route("**/index.html", async (route) => {
    const res = await route.fetch();
    const html = (await res.text()).replace('data-domains="check.juralabs.org"', 'data-domains="check.juralabs.org,127.0.0.1"');
    await route.fulfill({ response: res, body: html });
  });
  await fresh(page);
  await page.waitForFunction(() => !!window.umami);
  // The file: the example's tools, each with the marker in its name, owner, note, job and next step.
  const text = await page.evaluate((M) => {
    var keep = state, t = "", d = window.downloadFile;
    state = example(); state.mode = "own";
    state.tools.forEach(function (x, i) { x.name = M + " tool " + i; x.owner = M + " owner"; x.note = M + " note"; x.job = M + " job"; x.next = M + " next"; });
    window.downloadFile = function (n, m, x) { t = x; }; saveToFile(); window.downloadFile = d; state = keep;
    return t;
  }, MARKER);
  expect(text).toContain(MARKER);
  const file = { name: "saved.json", mimeType: "application/json", buffer: Buffer.from(text) };
  // A list in progress, so opening the file asks first.
  await page.click("#startNew");
  await step(page, 1); // 3.0: the list of tools follows What matters to us
  await pick(page, "xero"); // 3.2: the chip is in its job's section
  await page.setInputFiles("#openAny", file);
  await page.click("#replaceNo");
  await expect(page.locator("#confirmReplace")).toBeHidden();
  expect(await page.evaluate(() => JSON.stringify(state))).not.toContain(MARKER);
  await page.setInputFiles("#openAny", file);
  await page.click("#replaceYes");
  await expect.poll(() => page.evaluate(() => JSON.stringify(state))).toContain(MARKER);
  for (const s of [1, 2, 3, 4]) await step(page, s);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toContain(MARKER);
  expect(page.url()).not.toContain(MARKER);

  const origin = new URL(baseURL).host;
  const offsite = requests.filter((r) => { const h = new URL(r.url).host; return h !== origin && h !== ANALYTICS; });
  expect(offsite, "requests to other hosts").toEqual([]);
  const leaks = requests.filter((r) => (r.url + r.headers + r.body).includes(MARKER));
  expect(leaks, "requests carrying the file's contents").toEqual([]);
  expect(page.analyticsSent.length, "Umami counted the visit").toBeGreaterThan(0);
  for (const sent of page.analyticsSent) expect(sent.body).not.toContain(MARKER);
});

test("template downloads and guide links are counted with fixed names and values only", async ({ page }) => {
  await page.route("**/index.html", async (route) => {
    const res = await route.fetch();
    const html = (await res.text()).replace('data-domains="check.juralabs.org"', 'data-domains="check.juralabs.org,127.0.0.1"');
    await route.fulfill({ response: res, body: html });
  });
  await page.route("https://juralabs.org/**", (r) => r.abort());
  await fresh(page);
  await page.waitForFunction(() => !!window.umami);
  const events = () => page.analyticsSent.map((x) => JSON.parse(x.body).payload).filter((p) => p.name);
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click('footer a[href$=".xlsx"]')]);
  await dl.cancel();
  await expect.poll(() => events().length).toBeGreaterThan(0);
  expect(events()[0]).toMatchObject({ name: "register-download", data: { format: "xlsx", place: "footer" } });
  const before = events().length;
  await page.click('footer a[data-umami-event="guide-visit"]', { modifiers: ["ControlOrMeta"] }).catch(() => {});
  await expect.poll(() => events().length).toBeGreaterThan(before);
  expect(events().at(-1)).toMatchObject({ name: "guide-visit", data: { place: "footer" } });
});

// Privacy check, 1 Dec 2026: the page title travels with every counted visit, so it is the same for every
// organisation type and location on every screen.
test("the page title never follows the organisation type or location", async ({ page }) => {
  await page.goto("/index.html");
  const titles = await page.evaluate(() => {
    const out = {};
    for (const org of ["nonprofit", "cci", "sole"]) for (const loc of ["UK", "EU", "US"]) for (const st of [0, 1, 2, 3, 4]) {
      state.org = org; state.loc = loc; state.mode = "own"; state.step = st; HOWV = false; stepTitle();
      (out[st] = out[st] || new Set()).add(document.title);
    }
    HOWV = true; stepTitle(); out.how = new Set([document.title]);
    return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [...v]]));
  });
  for (const [k, v] of Object.entries(titles)) {
    expect(v.length, `screen ${k}`).toBe(1);
    expect(TITLES).toContain(v[0]);
  }
});

// Fix round (privacy item 17, 8 December 2026): the walk the privacy verifier made by hand, kept as a test. Question-
// first mode with every question answered, the marker in the role boxes and a role chip tapped, the save prompt's
// Save, the calendar file, Save to a file, and Share (navigator.share stubbed, as a phone with a share sheet has it).
test("question-first mode, a role chip, the save prompt, the calendar file, Save to a file and Share send nothing", async ({ page, baseURL }) => {
  test.setTimeout(120000);
  const requests = [];
  page.on("request", (r) => requests.push({ url: r.url(), headers: JSON.stringify(r.headers()), body: r.postData() || "" }));
  page.on("websocket", (ws) => requests.push({ url: ws.url(), headers: "", body: "websocket" }));
  await page.route("**/index.html", async (route) => {
    const res = await route.fetch();
    const html = (await res.text()).replace('data-domains="check.juralabs.org"', 'data-domains="check.juralabs.org,127.0.0.1"');
    await route.fulfill({ response: res, body: html });
  });
  // A phone's share sheet: the Share button shows only where navigator.share is offered and the pointer is coarse.
  await page.addInitScript(() => {
    window.__shared = [];
    Object.defineProperty(navigator, "share", { configurable: true, value: (d) => { window.__shared.push(JSON.stringify(d)); return Promise.resolve(); } });
    const mm = window.matchMedia.bind(window);
    window.matchMedia = (q) => (/pointer:\s*coarse/.test(q) ? { matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} } : mm(q));
  });
  const downloads = [];
  page.on("download", (d) => downloads.push(d.suggestedFilename()));
  await fresh(page);
  await page.waitForFunction(() => !!window.umami);
  await page.click("#startNew");
  await step(page, 1);
  // A tool typed in, with the marker in its name and job, and three from the library.
  await page.$$eval("#view details", (ds) => ds.forEach((d) => (d.open = true)));
  await page.fill("#newName", MARKER + " tool");
  await page.fill("#newJob", MARKER + " job");
  await page.click("#addTool");
  for (const id of ["xero", "canva", "zoom"]) await pick(page, id);
  await page.evaluate(() => { go(3); state.allPage = false; state.howPage = false; render(); });
  await page.click("#toQF");
  await expect(page.locator("#qfH")).toBeVisible();
  let questions = 0, chips = 0, prompts = 0;
  for (let q = 0; q < 40; q++) {
    questions++;
    if ((await page.evaluate(() => state.qf)) === "owner") {
      const boxes = page.locator("[data-qfo]");
      await boxes.nth(0).fill(MARKER + " role");
      await boxes.nth(0).dispatchEvent("change");
      // A role chip tapped for another tool.
      const chip = page.locator("[data-qfo]").nth(1).locator("xpath=..").locator(".rchip").first();
      if (await chip.count()) { await chip.click(); chips++; }
    }
    const groups = await page.$$eval('#view .qftools input[type="radio"]', (els) => [...new Set(els.map((e) => e.name))]);
    for (const g of groups) await page.locator(`#view input[type="radio"][name="${g}"]`).first().evaluate((e) => e.click());
    for (const inp of await page.locator('#view input[type="text"]:not([data-qfo]), #view textarea').all()) if (await inp.isVisible() && await inp.isEditable()) await inp.fill(MARKER + " q" + q);
    if (await page.locator("#savePromptSave").count()) { prompts++; await page.click("#savePromptLater"); }
    if ((await page.locator("#qfNext").textContent()) !== "Next question") break;
    await page.click("#qfNext");
  }
  expect(questions, "every question in question-first mode").toBeGreaterThan(5);
  expect(chips, "a role chip tapped").toBe(1);
  expect(await page.evaluate((M) => JSON.stringify(state.tools.map((t) => t.owner)).includes(M), MARKER)).toBe(true);
  // The save prompt's Save.
  await page.evaluate(() => { SAVE_SHOW = true; drawSavePrompt(); });
  await page.click("#savePromptSave");
  // What to do: Save to a file, the calendar file (with renewal dates), and Share.
  await page.evaluate(() => { state.howSeen = true; state.tools.forEach((t, i) => { t.renewalDate = "2027-05-1" + i; }); go(4); });
  await page.$$eval("#view details", (ds) => ds.forEach((d) => (d.open = true)));
  for (const id of ["#saveHook", "#icsHook", "#shareTop"]) { await expect(page.locator(id)).toBeVisible(); await page.click(id); }
  await expect.poll(() => downloads.length).toBeGreaterThanOrEqual(3);
  expect(downloads.some((n) => n.endsWith(".ics")), "the calendar file").toBe(true);
  const shared = await page.evaluate(() => window.__shared.map((s) => JSON.parse(s)));
  expect(shared.length, "Share was used").toBe(1);
  expect(Object.keys(shared[0]), "Share hands over text only, no address").toEqual(["text"]);
  expect(page.url()).not.toContain(MARKER);

  const origin = new URL(baseURL).host;
  const offsite = requests.filter((r) => { const h = new URL(r.url).host; return h !== origin && h !== ANALYTICS; });
  expect(offsite, "requests to other hosts").toEqual([]);
  const leaks = requests.filter((r) => (r.url + r.headers + r.body).includes(MARKER) || decodeURIComponent(r.url).includes(MARKER));
  expect(leaks, "requests carrying what the user entered").toEqual([]);
  for (const r of requests.filter((x) => new URL(x.url).host === ANALYTICS)) expect(new URL(r.url).search + new URL(r.url).hash).toBe("");
  expect(page.analyticsSent.length, "Umami counted the visit").toBeGreaterThan(0);
  for (const sent of page.analyticsSent) {
    expect(sent.body).not.toContain(MARKER);
    const payload = JSON.parse(sent.body).payload;
    if (payload.title !== undefined) expect(TITLES, "a fixed page title").toContain(payload.title);
    // None of these buttons is counted: only the known events, with fixed values.
    if (payload.name !== undefined) {
      expect(EVENTS, "a known event").toContain(payload.name);
      for (const [k, v] of Object.entries(payload.data || {})) expect(EVENT_DATA[k] || [], `event data ${k}`).toContain(v);
    }
  }
});
