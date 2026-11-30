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
const BASE = { owner: "Office manager", account: "Organisation", admins: "Two or more", data: "Personal", signin: "Yes", depend: "Important" };
const crit = (a) => Object.assign({}, BASE, { depend: "Critical" }, a);
const lights = (page) => page.evaluate(() => state.tools.map((t) => [action(t), safety(t), control(t), exitL(t), mission(t)]));

test("item 2: the AI questions appear for an AI tool only", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "chatgpt", a: BASE }, { lib: "xero", a: BASE }]);
  await step(page, 2);
  await expect(page.getByRole("group", { name: "Can it send, change or delete things without a person approving?" })).toBeVisible();
  await expect(page.getByRole("group", { name: /read content from outside/ })).toBeVisible();
  await expect(page.getByRole("group", { name: "Is your knowledge kept outside the assistant, and have you tried leaving?" })).toBeVisible();
  await page.evaluate(() => { state.cur = 1; render(); });
  await expect(page.getByRole("group", { name: /without a person approving/ })).toHaveCount(0);
});

test("item 2: the flag shows only for personal data, outside content and acting, and the lights do not move", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "chatgpt", a: BASE }]);
  const before = await lights(page);
  await step(page, 2);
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

test("item 2: the summary names the AI tools with the combination", async ({ page }) => {
  await own(page, "nonprofit", [
    { lib: "chatgpt", a: Object.assign({}, BASE, { reads: "Yes", act: "Yes" }) },
    { lib: "claude", a: Object.assign({}, BASE, { reads: "Yes", act: "No" }) },
  ]);
  const b = await page.evaluate(() => board());
  expect(b).toContain("One AI tool, ChatGPT, holds personal data, reads content from outside and can act without a person approving.");
  expect(b).not.toContain("Claude holds");
});

test("item 2: Not sure whether it can act gives a line to check, not the warning", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "otter-ai", a: Object.assign({}, BASE, { reads: "Yes", act: "Don't know" }) }]);
  const b = await page.evaluate(() => board());
  expect(b).toContain("Check whether Otter.ai can act without a person approving: it holds personal data and reads content from outside.");
  expect(b).not.toContain("One AI tool");
});

test("item 3: the summary counts AI tools with knowledge kept outside and a move tried, in both voices", async ({ page }) => {
  await own(page, "nonprofit", [
    { lib: "chatgpt", a: Object.assign({}, BASE, { keep: "Tested" }) },
    { lib: "claude", a: Object.assign({}, BASE, { keep: "Kept" }) },
    { lib: "mistral-le-chat", a: BASE },
  ]);
  // The third tool did not answer: it is left out of the count, not counted as a no.
  expect(await page.evaluate(() => board())).toContain("We have tried moving our knowledge out of 1 of our 2 AI tools. 1 more is kept outside, but not tried.");
  await own(page, "sole", [{ lib: "claude", a: Object.assign({}, BASE, { owner: "Me", keep: "No" }) }]);
  expect(await page.evaluate(() => board())).toContain("My knowledge is not kept outside my AI tool.");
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

test("item 3: no AI exit line when no AI tool has a clear answer; Not sure is left out", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "chatgpt", a: BASE }, { lib: "claude", a: Object.assign({}, BASE, { keep: "Don't know" }) }]);
  expect(await page.evaluate(() => board())).not.toMatch(/knowledge/);
});

test("a11y: the note is not rewritten while it stays the same, so it is announced once", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "chatgpt", a: Object.assign({}, BASE, { reads: "Yes", act: "Yes" }) }]);
  await step(page, 2);
  await expect(page.locator("#aiFlag .pause")).toHaveCount(1);
  await page.evaluate(() => { window.__m = 0; new MutationObserver((l) => { window.__m += l.length; }).observe(document.getElementById("aiFlag"), { childList: true, subtree: true }); });
  await page.locator('[id^="owner-"]').first().pressSequentially("abcde");
  expect(await page.evaluate(() => window.__m)).toBe(0);
});
