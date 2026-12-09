// Fixes from the persona walk-through of 29 September 2026 (audience-tester):
// finding tools, knowing where you are, saving on any step, the board summary.
const { test, expect } = require("@playwright/test");
const { fresh, step, openDetail, pick, toJob, parseBoard } = require("./helpers");

async function startOwn(page) {
  await fresh(page);
  await page.click("#startNew");
  await expect.poll(() => page.evaluate(() => state.step)).toBe(2); // 3.1: Start your own opens the list of tools
}

test("search finds tools by the names people use (SharePoint, Gmail, Vipps)", async ({ page }) => {
  await startOwn(page);
  for (const [q, id] of [["SharePoint", "microsoft-365"], ["gmail", "google-workspace"], ["Vipps", "mobilepay"], ["twitter", "x-twitter"], ["bsky", "bluesky"]]) {
    await page.fill("#findTool", q);
    await expect(page.locator(`[data-lib="${id}"]`)).toBeVisible();
  }
});

test("search keeps its text after ticking, and a count is announced", async ({ page }) => {
  await startOwn(page);
  await page.fill("#findTool", "xero");
  await page.click('[data-lib="xero"]');
  await expect(page.locator("#findTool")).toHaveValue("xero");
  await expect(page.locator('[data-lib="asana"]')).toBeHidden();
  await expect(page.locator("#pickCount")).toHaveText("Added Xero. 1 tool chosen."); // W48-19 review (phase 5c): no running time total
});

test("no match says so and offers the name for 'Something not on the list?'", async ({ page }) => {
  await startOwn(page);
  await page.fill("#findTool", "Infoflo");
  await expect(page.locator("#findNone")).toContainText('Nothing called "Infoflo"');
  await expect(page.locator("#newName")).toHaveValue("Infoflo");
  // 3.2: the message should name the heading that is on the page, now "Something else for this job?". Suspected app
  // bug (1 Dec 2026): assets/app.js still says 'Add it under "Something not on the list?" below.' Red until fixed.
  await expect(page.locator(".s7 :is(h2,h3)")).toHaveText("Something else for this job?");
  await expect(page.locator("#findNone")).toContainText('Add it under "Something else for this job?" below.');
});

test("the step bar shows how many tools are chosen and answered", async ({ page }) => {
  // 3.1: step 1 (Your tools) counts the tools chosen; step 2 (The questions) the tools answered. On the start
  // screen the bar shows its defaults: the state there may be the example, not the person's list.
  await fresh(page);
  await expect(page.locator("#nav1 .sub")).toHaveText("Tick what you use");
  await expect(page.locator("#nav2 .sub")).toHaveText("For each tool");
  await page.click("#startNew");
  await expect(page.locator("#nav1 .sub")).toHaveText("Tick what you use");
  await expect(page.locator("#nav2 .sub")).toHaveText("For each tool");
  await pick(page, "xero"); // 3.2: chips show one job at a time
  await pick(page, "canva"); // 3.2: chips show one job at a time
  await expect(page.locator("#nav1 .sub")).toHaveText("Tools: 2 chosen");
  await expect(page.locator("#nav2 .sub")).toHaveText("0 of 2 answered");
  // The example, once opened, is counted: nine tools, all answered.
  await page.evaluate(() => { state = example(); go(2); });
  await expect(page.locator("#nav1 .sub")).toHaveText("Tools: 9 chosen");
  await expect(page.locator("#nav2 .sub")).toHaveText("9 of 9 answered");
});

test("step 2 says how many are left, and results are one click away", async ({ page }) => {
  await startOwn(page);
  await pick(page, "xero"); // 3.2: chips show one job at a time
  await pick(page, "canva"); // 3.2: chips show one job at a time
  await step(page, 2);
  // 3.2: with nothing answered yet the count reads "Not answered yet." W48-19 review (bug 5): it counts the questions.
  // 9 Dec design review (W48-19, item 8): the card says "Tool 1 of 2"; how many are left is in the step bar.
  await expect(page.locator("#askCount")).toHaveText("Tool 1 of 2");
  await expect(page.locator("#nav2 .sub")).toHaveText("0 of 2 answered");
  // 9 Dec, Paul's test of 3.8.0 (W48-19): "See what to do now" waits until one tool is fully answered, and appears
  // as the answer that finishes it is given (no redraw). Xero's other answers are set here; its last is clicked.
  await expect(page.locator("#toResults")).toBeHidden();
  const k = await page.evaluate(() => { Object.assign(state.tools[0], { owner: "Office manager", account: "Organisation", admins: "Two or more", depend: "Important", data: "Personal", signin: "Yes", value: "Green" }); render(); return state.tools[0].key; });
  await expect(page.locator("#toResults")).toBeHidden();
  await page.click(`label[for="copy-${k}-0"]`);
  await expect(page.locator("#nav2 .sub")).toHaveText("1 of 2 answered");
  await expect(page.locator("#toResults")).toBeVisible();
  await page.click("#toResults");
  await expect.poll(() => page.evaluate(() => state.step)).toBe(4); // 3.0: the results are step 4
  await expect(page.locator("#nav3")).toHaveAttribute("aria-current", "step");
});

test("on Decide, focus starts on the What to do heading, and the 'not answered yet' warning is still announced", async ({ page }) => {
  await startOwn(page);
  await pick(page, "xero"); // 3.2: chips show one job at a time
  await step(page, 3);
  // Accessibility audit 9 Dec 2026 (W48-19, M3): since 3.7.0 the results open with a verdict sentence, so focus goes
  // to the heading, not the warning. The warning stays a status message, so screen readers still announce it.
  await expect(page.locator("#todoH")).toBeFocused();
  await expect(page.locator("#notYet") /* 9 Dec design review (W48-19): after the plan now, in What to do */).toHaveAttribute("role", "status");
});

test("Save to a file is on every step", async ({ page }) => {
  await fresh(page);
  // 3.0: the map (old step 4) is the end of the results, where "Save as a file" is.
  // 3.1: What matters to us (now reached from the results) has no save row; "Save as a file" is in the detail fold.
  for (const [s, id] of [[1, "#saveAny"], [2, "#saveAny"], [3, "#saveFile"], [4, "#saveFile"]]) {
    await step(page, s);
    if (s === 3) await openDetail(page);
    const [d] = await Promise.all([page.waitForEvent("download"), page.click(id)]);
    expect(d.suggestedFilename()).toMatch(/^stack-check-.*\.json$/);
  }
});

test("the board summary: one line for second admins, no £0 costs, a date, and unanswered tools named", async ({ page }) => {
  await fresh(page);
  const text = await page.evaluate(() => {
    state.mode = "own";
    const base = { owner: "Office manager", account: "Organisation", admins: "One person", depend: "Important", data: "Internal", signin: "Yes", where: "UK, EU or EEA", based: "UK or Europe", terms: "Yes", exp: "Yes", copy: "Yes", value: "Green", cost: "" };
    state.tools = ["xero", "canva", "trello"].map((id) => Object.assign(fromLib(BYID[id]), base));
    state.tools.push(fromLib(BYID["asana"]));
    return board();
  });
  expect(text).toMatch(/summary for our trustees, \d{1,2} \w+ \d{4}/);
  // 3.5: the summary's line is the plan's line, with who does it.
  expect(text).toContain("- Give a second person full access to Xero, Canva, Trello. (Whoever is responsible for each tool)");
  expect(text).not.toMatch(/- (Xero|Canva|Trello): /);
  expect(text).not.toContain("Listed licence costs");
  expect(text).toContain("1 tool is not answered yet and not included below.");
});

// Paul, 29 Sep: "users find this too difficult to understand" (the combined
// "Encrypted and still getting security updates?" question for devices).
test("devices: two plain questions instead of one, and no 'Not offered'", async ({ page }) => {
  await fresh(page);
  await page.click("#startNew");
  await step(page, 1);
  await pick(page, "win11"); // 3.2: chips show one job at a time
  await step(page, 2);
  await expect(page.getByRole("group", { name: "If one is lost or stolen, is the information on it locked?" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Do they still get security updates?" })).toBeVisible();
  await expect(page.locator("#view")).not.toContainText("Encrypted and still getting");
  await expect(page.locator("#view")).not.toContainText("Not offered");
});

test("devices: Safety comes from both answers, as the register's one column", async ({ page }) => {
  await fresh(page);
  const got = await page.evaluate(() => {
    const t = { kind: "Devices", name: "Laptops", data: "Personal", owner: "Office", depend: "Important", copy: "Yes" };
    const out = {};
    for (const [e, u] of [["Yes", "Yes"], ["Some of them", "Yes"], ["Yes", "No"], ["Yes", "Don't know"], ["Yes", ""]]) {
      t.enc = e; t.upd = u; t.signin = deviceSignin(t);
      out[e + "/" + u] = [t.signin, safety(t)];
    }
    return out;
  });
  expect(got).toEqual({
    "Yes/Yes": ["Yes", "Green"],
    "Some of them/Yes": ["No", "Red"],
    "Yes/No": ["No", "Red"],
    "Yes/Don't know": ["Don't know", "Red"],
    "Yes/": ["", ""],
  });
});

test("devices: answering both questions in the page sets the Safety light", async ({ page }) => {
  await fresh(page);
  await page.click("#startNew");
  await step(page, 1);
  await pick(page, "mac"); // 3.2: chips show one job at a time
  await step(page, 2);
  const key = await page.evaluate(() => state.tools[0].key);
  await page.locator(`input[name="enc-${key}"][value="Yes"]`).check({ force: true });
  await page.locator(`input[name="upd-${key}"][value="Yes"]`).check({ force: true });
  expect(await page.evaluate(() => state.tools[0].signin)).toBe("Yes");
});

test("devices: an answer saved before the split carries over", async ({ page }) => {
  await fresh(page);
  const t = await page.evaluate(() => {
    const tools = [{ kind: "Devices", name: "Macs", signin: "Yes" }, { kind: "Devices", name: "Old", signin: "No" }];
    migrateDevices(tools);
    return tools.map((x) => [x.enc || "", x.upd || "", x.signin]);
  });
  expect(t).toEqual([["Yes", "Yes", "Yes"], ["", "", "No"]]);
});

test("plain question wording: what data or content, and backup (Paul, 29 Sep)", async ({ page }) => {
  await fresh(page);
  await page.click("#startNew");
  await step(page, 1);
  await pick(page, "xero"); // 3.2: chips show one job at a time
  await step(page, 2);
  // 3.2: the plain questions are "What do you keep in it?" and "Do you keep your own copy, and have you tried getting it back?".
  await expect(page.getByRole("group", { name: "What do you keep in it?" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Do you keep your own copy, and have you tried getting it back?" })).toBeVisible();
});

// Paul, 30 Sep: fewer Money tools on show; the freelancer ones are found by searching.
test("Money shows the charity tools; FreeAgent, Dinero and Billy appear when searched for", async ({ page }) => {
  await startOwn(page);
  await toJob(page, "xero"); // 3.2: Money is in the accounts job
  await expect(page.locator('[data-lib="xero"]')).toBeVisible();
  for (const id of ["freeagent", "dinero", "billy"]) await expect(page.locator(`[data-lib="${id}"]`)).toBeHidden();
  await expect(page.locator(".group", { has: page.locator(":is(h2,h3)", { hasText: "Money" }) }).locator(".groupmore")).toContainText("FreeAgent");
  await page.fill("#findTool", "freeagent");
  await expect(page.locator('[data-lib="freeagent"]')).toBeVisible();
  await page.click('[data-lib="freeagent"]');
  await page.fill("#findTool", "");
  await expect(page.locator('[data-lib="freeagent"]')).toBeVisible();
});

// Review of questions that do not apply (30 Sep): no false reds from pre-fills, and the right help.
test("a supplier's 'Don't know' is not pre-filled as the answer, so it does not turn Control red", async ({ page }) => {
  await fresh(page);
  const t = await page.evaluate(() => { const t = fromLib(BYID["facebook-page"]); return { where: t.where, exp: t.exp }; });
  expect(t.where).toBe("");
  const lights = await page.evaluate(() => {
    const t = Object.assign(fromLib(BYID["justgiving"]), { owner: "Fundraising manager", account: "Organisation", admins: "Two or more", depend: "Important", data: "Personal", signin: "Yes", copy: "No", terms: "Yes" });
    return { control: control(t), action: action(t) };
  });
  expect(lights.control).not.toBe("Red");
});

test("desktop apps: on your devices, no supplier email, and no red from pre-filled answers", async ({ page }) => {
  await fresh(page);
  const r = await page.evaluate(() => {
    const t = Object.assign(fromLib(BYID["gimp"]), { owner: "Comms officer", account: "Organisation", admins: "Two or more", depend: "Minor", data: "Internal", signin: "Not offered", copy: "No" });
    state.mode = "own"; state.tools = [t]; state.cur = 0;
    return { control: control(t), exit: exitL(t), place: placeOf(t), action: action(t) };
  });
  expect(r.control).not.toBe("Red");
  expect(r.exit).not.toBe("Red");
  expect(r.place).toBe("OFFICE");
  expect(r.action).not.toBe("This year");
  await step(page, 2);
  await expect(page.locator("#askSupplier")).toHaveCount(0);
  // 3.1: the note "There is no supplier holding your data" is gone; an app is asked only whether it is open source
  // under Control, with no "Where the data is" questions.
  await page.locator("details.moredetail > summary").click();
  await expect(page.locator("details.moredetail")).toContainText("Control");
  await expect(page.locator("details.moredetail")).not.toContainText("Where the data is");
  await expect(page.locator("details.moredetail")).not.toContainText("does not usually answer individual data questions");
  await step(page, 3);
  await expect(page.locator("#whereSumH").locator("xpath=ancestor::section[1]")).toContainText("1 on your devices");
});

test("a Mission concern on a tool that needs a fix still reaches the trustees", async ({ page }) => {
  await fresh(page);
  const text = await page.evaluate(() => {
    const t = Object.assign(fromLib(BYID["stripe"]), { owner: "Finance officer", account: "Organisation", admins: "One person", depend: "Important", data: "Personal", signin: "Yes", copy: "No", ai: "Yes" });
    state.mode = "own"; state.tools = [t];
    return { action: action(t), board: board() };
  });
  expect(text.action).toBe("Fix it ourselves, now");
  // 3.5: the decision after the fix is a line under "3. What we need you to decide", counted there (was a heading of
  // its own, "To decide after the fix (n):").
  const dec = parseBoard(text.board).secs[1];
  expect(dec.n).toBe(1);
  expect(dec.items).toHaveLength(1);
  // 3.5 r3 (F7): the summary is written to the trustees, so it asks them directly.
  expect(dec.items[0]).toMatch(/^- Stripe, once its fix in section 2 is done: The supplier uses information about people that we keep in it to train its AI\. Please decide whether we accept that\. \(/);
  expect(dec.lines).not.toContain("- None");
});

// Register v2.2 (decision 2026-09-30): the questions follow the kind.
test("v2.2: an app on our computers is not asked about account, location, terms or export", async ({ page }) => {
  await fresh(page);
  await page.evaluate(() => { state.mode = "own"; state.tools = [fromLib(BYID["keepassxc"])]; state.cur = 0; });
  await step(page, 2);
  const k = await page.evaluate(() => state.tools[0].key);
  expect(await page.evaluate(() => state.tools[0].kind)).toBe("App on our computers");
  for (const f of ["account", "where", "based", "terms", "exp"]) await expect(page.locator(`input[name="${f}-${k}"]`)).toHaveCount(0);
  await expect(page.locator(`input[name="open-${k}"]`).first()).toBeAttached();
  await expect(page.locator("#view")).toContainText("could someone else open the files");
});

test("v2.2: an account on a platform asks who owns the page, and an unknown location is amber", async ({ page }) => {
  await fresh(page);
  const r = await page.evaluate(() => {
    const t = Object.assign(fromLib(BYID["facebook-page"]), { owner: "Comms officer", account: "Organisation", admins: "Two or more", depend: "Important", data: "Personal", signin: "Yes", copy: "No", where: "Don't know" });
    state.mode = "own"; state.tools = [t]; state.cur = 0;
    return { kind: t.kind, control: control(t), why: why(t).control };
  });
  expect(r.kind).toBe("Account on a platform");
  expect(r.control).toBe("Amber");
  expect(r.why).toContain("The platform does not say where it keeps information."); // 3.2: plain wording
  await step(page, 2);
  // 3.2: the account question is "Whose name is the account in?" for every online tool, with "The organisation's" and
  // "One person's"; the platform-specific hint about a Business Portfolio is no longer shown.
  const k = await page.evaluate(() => state.tools[0].key);
  await expect(page.getByRole("group", { name: "Whose name is the account in?" })).toBeVisible();
  await expect(page.locator(`label[for="account-${k}-0"]`)).toHaveText("The organisation's");
  await expect(page.locator(`label[for="account-${k}-1"]`)).toContainText("One person's");
  await expect(page.locator("#askSupplier")).toHaveCount(0);
});
