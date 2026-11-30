// Item 1 of Paul's decision of 30 November 2026 (decisions/2026-11-30-technology-check-ai-questions.md, W48-19): AI
// fields in the library (retention, processing, export, model licence) for the seven AI tools, from the suppliers' own
// pages, read and checked in a browser on 30 November 2026, and the corrections found on the way.
const { test, expect } = require("@playwright/test");
const { fresh, step } = require("./helpers");

const AI = ["chatgpt", "claude", "google-gemini", "mistral-le-chat", "otter-ai", "fireflies-ai", "zoom-ai-companion", "microsoft-copilot"];

test("every AI tool has the new fields, each a value or Unknown", async ({ page }) => {
  await fresh(page);
  const r = await page.evaluate((ids) => ids.map((id) => { const l = BYID[id]; return [id, !!l.aik, !!l.aiw, !!l.aie, !!l.aiem, !!l.aiep, !!l.aim]; }), AI);
  for (const row of r) expect(row.slice(1), row[0]).toEqual([true, true, true, true, true, true]);
});

// Paul, 30 Nov 2026: "Closed" where the supplier runs its own models and publishes no weights (OpenAI, Anthropic,
// Google). Tools that run several providers' models, or do not say which is the default, stay Unknown.
test("model licence: Closed for ChatGPT, Claude and Gemini, Unknown for the rest", async ({ page }) => {
  await fresh(page);
  const r = await page.evaluate((ids) => ids.map((id) => BYID[id].aim), AI);
  expect(r.map((v) => v.split(":")[0])).toEqual(["Closed", "Closed", "Closed", "Unknown", "Unknown", "Unknown", "Unknown", "Unknown"]);
  // Closed is explained where it is shown (audience test, 30 Nov 2026).
  expect(r[0]).toBe("Closed: the supplier keeps its model private, so no other provider can run it.");
});

test("export: memory and projects show Unknown where it is not established (Paul, 30 Nov 2026)", async ({ page }) => {
  await fresh(page);
  const r = await page.evaluate(() => ({ m: BYID["mistral-le-chat"], c: BYID["claude"], p: factsPanel({ lib: "mistral-le-chat" }) }));
  expect([r.m.aiem, r.m.aiep]).toEqual(["Unknown", "Unknown"]);
  expect(r.c.aiem).toContain("memory is included");
  expect(r.p).toContain("Export: memory");
});

test("the corrected facts: Gemini History, Mistral Team, ChatGPT Business, Otter Enterprise", async ({ page }) => {
  await fresh(page);
  const r = await page.evaluate(() => ({ g: BYID["google-gemini"], m: BYID["mistral-le-chat"], c: BYID["chatgpt"], o: BYID["otter-ai"] }));
  expect(r.g.aid).not.toContain("Keep Activity");
  expect(r.g.aid).not.toContain("72 hours");
  expect(r.g.note).not.toContain("Keep Activity");
  expect(r.m.aid).toContain("Free, Pro, Team and Student: chats are used for training by default");
  expect(r.c.store).not.toContain("ChatGPT Business have no data residency option");
  expect(r.c.plans).not.toContain("Not ChatGPT Business");
  expect(r.c.store).toContain("A new ChatGPT Business workspace can choose where its content is stored");
  expect(r.o.ai).toBe("depends-on-plan");
  expect(r.o.note).not.toContain("only Enterprise customers can opt out");
});

test("the facts panel and the comparison show the AI fields for an AI tool, and nothing new for other tools", async ({ page }) => {
  await fresh(page);
  const r = await page.evaluate(() => ({ ai: factsPanel({ lib: "claude" }), other: factsPanel({ lib: "xero" }) }));
  for (const k of ["How long AI chats and content are kept", "Where AI requests are processed", "Export: chats or transcripts", "Export: memory", "Export: projects and custom assistants", "Model licence"]) {
    expect(r.ai).toContain(k);
    expect(r.other).not.toContain(k);
  }
});

test("each AI field has one name in the facts panel and in the comparison (a11y audit, 30 Nov 2026)", async ({ page }) => {
  const fs = require("fs");
  const app = fs.readFileSync(require("path").join(__dirname, "..", "assets", "app.js"), "utf8");
  for (const k of ["How long AI chats and content are kept", "Where AI requests are processed", "Export: chats or transcripts", "Export: memory", "Export: projects and custom assistants", "Model licence"])
    expect(app.split('"' + k + '"').length - 1, k).toBe(2);
});

// Paul, 30 Nov 2026: "Yes add co pilot". A new id: the old microsoft-365-copilot id, merged on 28 Oct 2026,
// still opens as Microsoft 365, so files saved before keep their tool.
test("Copilot is its own AI tool, gets the AI questions, and the old merged id still opens as Microsoft 365", async ({ page }) => {
  await fresh(page);
  const r = await page.evaluate(() => ({ k: BYID["microsoft-copilot"].k, old: BYID["microsoft-365-copilot"].id, chip: !!document.querySelector('[data-lib="microsoft-copilot"]') || SEARCH_ONLY["microsoft-copilot"] === undefined }));
  expect(r).toEqual({ k: "AI tool", old: "microsoft-365", chip: true });
  await page.click("#startNew");
  await step(page, 1); // 3.0: the list of tools follows What matters to us
  await page.fill("#findTool", "Copilot");
  await expect(page.locator('button.chip[data-lib="microsoft-copilot"]')).toBeVisible();
});
