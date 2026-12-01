// Paul's decision of 30 November 2026 (decisions/2026-11-30-technology-check-ai-questions.md, W48-19), items 2 to 4:
// a change-control question and a flag for AI tools, an AI exit question, and a one-company line for critical tools.
// All are summary only: these test the questions, the flag and the summary lines, and that no light or suggested
// action moves.
const { test, expect } = require("@playwright/test");
const { fresh, step } = require("./helpers");

async function own(page, org, tools) {
  await fresh(page);
  await page.evaluate(([org, tools]) => {
    state = blank(); state.mode = "own"; state.org = org; state.loc = "UK"; state.home = "GB"; state.ccy = "GBP";
    state.tools = tools.map((x) => Object.assign(x.lib ? fromLib(BYID[x.lib]) : fromLib(x.custom), x.a || {}));
    state.cur = 0; render();
  }, [org, tools]);
}
// 3.5: a tool is checked (and in the summary) once its essential questions are answered, so the copy answer is given too.
const BASE = { owner: "Office manager", account: "Organisation", admins: "Two or more", data: "Personal", signin: "Yes", depend: "Important", copy: "Yes" };
const crit = (a) => Object.assign({}, BASE, { depend: "Critical" }, a);
const lights = (page) => page.evaluate(() => state.tools.map((t) => [action(t), safety(t), control(t), exitL(t), mission(t)]));

test("item 2: the AI questions appear for an AI tool only", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "chatgpt", a: BASE }, { lib: "xero", a: BASE }]);
  await step(page, 2);
  // 3.1: the AI questions are inside More about this tool, and the copy question's examples moved into its hint.
  await expect(page.getByRole("group", { name: "Can it send, change or delete things without a person approving?" })).toBeHidden();
  await page.locator("details.moredetail > summary").click();
  await expect(page.getByRole("group", { name: "Can it send, change or delete things without a person approving?" })).toBeVisible();
  await expect(page.getByRole("group", { name: /read content from outside/ })).toBeVisible();
  await expect(page.getByRole("group", { name: /^Do you keep your own copy of what you have put into it\?/ })).toBeVisible();
  await page.evaluate(() => { state.cur = 1; render(); });
  await expect(page.getByRole("group", { name: /without a person approving/ })).toHaveCount(0);
});

test("item 2: the flag shows only for personal data, outside content and acting, and the lights do not move", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "chatgpt", a: BASE }]);
  const before = await lights(page);
  await step(page, 2);
  await page.locator("details.moredetail > summary").click(); // 3.1: the AI questions are in More about this tool
  const flag = page.locator("#aiFlag");
  await expect(flag).toBeEmpty();
  await page.getByRole("group", { name: /read content from outside/ }).getByLabel("Yes").check();
  await expect(flag).toBeEmpty();
  await page.getByRole("group", { name: /without a person approving/ }).getByLabel("Yes").check();
  await expect(flag).toContainText("This combination needs care.");
  await expect(flag).toContainText("no setting fully prevents this");
  expect(await lights(page)).toEqual(before);
  await page.evaluate(() => { state.tools[0].data = "Internal"; render(); });
  await expect(page.locator("#aiFlag")).toBeEmpty();
});

// 3.5 r3 (F18): "information about people" on screen and in the summary (was "personal data").
test("item 2: the summary names the AI tools with the combination", async ({ page }) => {
  await own(page, "nonprofit", [
    { lib: "chatgpt", a: Object.assign({}, BASE, { reads: "Yes", act: "Yes" }) },
    { lib: "claude", a: Object.assign({}, BASE, { reads: "Yes", act: "No" }) },
  ]);
  const b = await page.evaluate(() => board());
  expect(b).toContain("One AI tool, ChatGPT, holds information about people, reads content from outside and can act without a person approving.");
  expect(b).not.toContain("Claude holds");
});

test("item 2: Not sure whether it can act gives a line to check, not the warning", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "otter-ai", a: Object.assign({}, BASE, { reads: "Yes", act: "Don't know" }) }]);
  const b = await page.evaluate(() => board());
  expect(b).toContain("Check whether Otter.ai can act without a person approving: it holds information about people and reads content from outside.");
  expect(b).not.toContain("One AI tool");
});

test("item 3: the summary counts AI tools with their own copy and a move tried, in both voices", async ({ page }) => {
  await own(page, "nonprofit", [
    { lib: "chatgpt", a: Object.assign({}, BASE, { keep: "Tested" }) },
    { lib: "claude", a: Object.assign({}, BASE, { keep: "Kept" }) },
    { lib: "google-gemini", a: Object.assign({}, BASE, { keep: "No" }) },
    { lib: "otter-ai", a: Object.assign({}, BASE, { keep: "Nothing" }) },
    { lib: "mistral-le-chat", a: BASE },
  ]);
  // Not answered and "Nothing put in it yet" are left out of the count, not counted as a no.
  expect(await page.evaluate(() => board())).toContain("We keep our own copy of what we have put into 2 of our 3 AI tools, and have set 1 of them up in another tool to check.");
  await own(page, "nonprofit", [{ lib: "chatgpt", a: Object.assign({}, BASE, { keep: "Kept" }) }, { lib: "claude", a: Object.assign({}, BASE, { keep: "Kept" }) }]);
  expect(await page.evaluate(() => board())).toContain("We keep our own copy of what we have put into both our AI tools, but have not tried them in another tool.");
  await own(page, "nonprofit", [{ lib: "chatgpt", a: Object.assign({}, BASE, { keep: "Tested" }) }]);
  expect(await page.evaluate(() => board())).toContain("We keep our own copy of what we have put into our AI tool, and have set it up in another tool to check.");
  await own(page, "sole", [{ lib: "claude", a: Object.assign({}, BASE, { owner: "Me", keep: "No" }) }]);
  expect(await page.evaluate(() => board())).toContain("I do not keep my own copy of what I have put into my AI tool.");
});

test("item 4: critical tools from one company get one line; minor ones and hand-typed tools are not counted", async ({ page }) => {
  await own(page, "nonprofit", [
    { lib: "microsoft-365", a: crit({}) },
    { lib: "linkedin-company-page", a: crit({}) },
    { lib: "microsoft-forms", a: BASE },
    { lib: "google-workspace", a: crit({}) },
    { custom: { name: "Outlook", job: "Email" }, a: crit({}) },
  ]);
  const b = await page.evaluate(() => board());
  expect(b).toContain("2 of our 4 critical tools come from one company, Microsoft: Microsoft 365, LinkedIn Company Page. An outage or account problem there can reach all of them.");
  expect(b).toContain("Tools typed in by hand are not counted in this, because their company is not known.");
  expect(b).not.toContain("company, Google");
});

test("item 4: two copies of one library tool count as one company", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "xero", a: crit({}) }, { lib: "xero", a: crit({ name: "Xero (trading arm)" }) }]);
  expect(await page.evaluate(() => board())).toContain("2 of our 2 critical tools come from one company, Xero:");
});

test("the answer Nothing put in it yet survives save and open (Paul, 30 Nov 2026)", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "chatgpt", a: Object.assign({}, BASE, { keep: "Nothing" }) }]);
  expect(await page.evaluate(() => stateFromFile(JSON.stringify({ app: FILE_APP, saved: new Date().toISOString(), state: state })).tools[0].keep)).toBe("Nothing");
});

test("new answers survive save and open, and an older file without them still opens", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "chatgpt", a: Object.assign({}, BASE, { reads: "Yes", act: "Don't know", keep: "Kept" }) }]);
  const r = await page.evaluate(() => {
    const saved = JSON.stringify({ app: FILE_APP, saved: new Date().toISOString(), state: state });
    const back = stateFromFile(saved).tools[0];
    const old = JSON.parse(saved); delete old.state.tools[0].reads; delete old.state.tools[0].act; delete old.state.tools[0].keep;
    const o = stateFromFile(JSON.stringify(old)).tools[0];
    return [back.reads, back.act, back.keep, o.name, o.reads || ""];
  });
  expect(r).toEqual(["Yes", "Don't know", "Kept", "ChatGPT", ""]);
});

test("a hostile tool name is shown as text in the note, and starts no summary line", async ({ page }) => {
  const name = '=HYPERLINK("http://x.example")\n<img src=x onerror="window.__x=1">';
  await own(page, "nonprofit", [{ lib: "chatgpt", a: Object.assign({}, BASE, { name, reads: "Yes", act: "Yes" }) }]);
  await step(page, 2);
  await expect(page.locator("#aiFlag img")).toHaveCount(0);
  await expect(page.locator("#aiFlag")).toContainText('<img src=x onerror="window.__x=1">');
  expect(await page.evaluate(() => window.__x)).toBeUndefined();
  const lines = (await page.evaluate(() => board())).split("\n");
  expect(lines.filter((l) => /^[=+\-@<]/.test(l) && !l.startsWith("- "))).toEqual([]);
});

test("item 3: no AI exit line when no AI tool has a clear answer; Not sure and Nothing put in it are left out", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "chatgpt", a: BASE }, { lib: "claude", a: Object.assign({}, BASE, { keep: "Don't know" }) }, { lib: "otter-ai", a: Object.assign({}, BASE, { keep: "Nothing" }) }]);
  expect(await page.evaluate(() => board())).not.toMatch(/own copy/);
});

test("a11y: the note is not rewritten while it stays the same, so it is announced once", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "chatgpt", a: Object.assign({}, BASE, { reads: "Yes", act: "Yes" }) }]);
  await step(page, 2);
  await expect(page.locator("#aiFlag .pause")).toHaveCount(1);
  await page.evaluate(() => { window.__m = 0; new MutationObserver((l) => { window.__m += l.length; }).observe(document.getElementById("aiFlag"), { childList: true, subtree: true }); });
  await page.locator('[id^="owner-"]').first().pressSequentially("abcde");
  expect(await page.evaluate(() => window.__m)).toBe(0);
});
