// Item 1 of Paul's decision of 30 November 2026 (decisions/2026-11-30-technology-check-ai-questions.md, W48-19): AI
// fields in the library (retention, processing, export, model licence) for the seven AI tools, from the suppliers' own
// pages, read and checked in a browser on 30 November 2026, and the corrections found on the way.
const { test, expect } = require("@playwright/test");
const { fresh } = require("./helpers");

const AI = ["chatgpt", "claude", "google-gemini", "mistral-le-chat", "otter-ai", "fireflies-ai", "zoom-ai-companion"];

test("every AI tool has the four new fields", async ({ page }) => {
  await fresh(page);
  const r = await page.evaluate((ids) => ids.map((id) => { const l = BYID[id]; return [id, !!l.aik, !!l.aiw, !!l.aie, !!l.aim]; }), AI);
  for (const row of r) expect(row.slice(1), row[0]).toEqual([true, true, true, true]);
});

test("a model licence is never guessed: only Mistral's is stated, and it is not called Apache-2.0", async ({ page }) => {
  await fresh(page);
  const r = await page.evaluate((ids) => ids.map((id) => BYID[id].aim), AI);
  expect(r.filter((v) => v !== "Unknown")).toHaveLength(1);
  expect(r[3]).toContain("Mistral Ecosystem Open-Weight licence, which is not Apache-2.0");
});

test("the corrected facts: Gemini History, Mistral Team, ChatGPT Business, Otter Enterprise", async ({ page }) => {
  await fresh(page);
  const r = await page.evaluate(() => ({ g: BYID["google-gemini"], m: BYID["mistral-le-chat"], c: BYID["chatgpt"], o: BYID["otter-ai"] }));
  expect(r.g.aid).not.toContain("Keep Activity");
  expect(r.g.aid).not.toContain("72 hours");
  expect(r.g.note).not.toContain("Keep Activity");
  expect(r.m.aid).toContain("Free, Pro, Team and Student: chats are used for training by default");
  expect(r.c.store).not.toContain("ChatGPT Business have no data residency option");
  expect(r.c.plans).toContain("ChatGPT Business");
  expect(r.o.ai).toBe("depends-on-plan");
  expect(r.o.note).not.toContain("only Enterprise customers can opt out");
});

test("the facts panel and the comparison show the AI fields for an AI tool, and nothing new for other tools", async ({ page }) => {
  await fresh(page);
  const r = await page.evaluate(() => ({ ai: factsPanel({ lib: "claude" }), other: factsPanel({ lib: "xero" }) }));
  for (const k of ["How long AI chats and content are kept", "Where AI requests are processed", "What you can export from it", "Model licence"]) {
    expect(r.ai).toContain(k);
    expect(r.other).not.toContain(k);
  }
});
