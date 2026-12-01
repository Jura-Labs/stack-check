// Grouping repeated fixes (W48-19, Paul 30 Nov 2026, "Proceed with 3"): two or more tools whose fix is two-step
// sign-in get one card on "What to do" and one line in the summary, as tools with one admin already do. The complexity
// review of 30 Nov 2026 found the same sentence on nine cards. No light or suggested action changes.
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
const OK = { owner: "Office manager", account: "Organisation", admins: "Two or more", data: "Personal", signin: "Yes", depend: "Important" };
const NO = Object.assign({}, OK, { signin: "No" }), DK = Object.assign({}, OK, { signin: "Don't know" });
const lights = (page) => page.evaluate(() => state.tools.map((t) => [action(t), safety(t), control(t), exitL(t), mission(t)]));
// 3.2: "2. What we are fixing now (N)" counts the lines under it, up to the next blank line.
const fixing = (b) => { const L = b.split("\n"), i = L.findIndex((l) => /^2\. What (we are|I am) fixing now \(/.test(l)), out = []; for (let j = i + 1; j < L.length && L[j] !== ""; j++) out.push(L[j]); return { n: +L[i].match(/\((\d+)\)/)[1], lines: out.filter((l) => l.startsWith("- ")) }; };
const cards = (page) => page.$$eval("ol.prio > li", (ls) => ls.map((l) => ({ title: l.querySelector("h3").textContent, text: l.textContent })));

test("four tools needing two-step sign-in share one card, and are not listed one by one", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "mailchimp", a: NO }, { lib: "xero", a: DK }, { lib: "zoom", a: NO }, { lib: "canva", a: NO }, { lib: "slack", a: OK }]);
  const before = await lights(page);
  await step(page, 3);
  const c = await cards(page);
  expect(c.map((x) => x.title)).toEqual(["4 tools need two-step sign-in"]);
  expect(c[0].text).toContain("Mailchimp, Xero, Zoom, Canva.");
  // One of them is "Don't know", so the card says check first.
  expect(c[0].text).toContain("Check whether two-step sign-in (MFA) is on for everyone in each, and switch it on where it is not.");
  expect(await lights(page)).toEqual(before);
  // The Fix it ourselves, now tile still counts the tools, not the cards.
  expect(await page.locator(".tile.alert .num").textContent()).toBe("4");
});

test("the summary has one sign-in line, and other fixes keep their own lines without repeating it", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "mailchimp", a: NO }, { lib: "zoom", a: NO }, { lib: "dropbox", a: Object.assign({}, NO, { owner: "" }) }]);
  const b = await page.evaluate(() => board());
  // 3.2: the heading counts its lines (the shared sign-in line and Dropbox's own), not the tools; the three Fix tools
  // are still counted by the Fix it ourselves, now tile below.
  expect(b).toContain("2. What we are fixing now (2)");
  expect(fixing(b).lines).toHaveLength(fixing(b).n);
  expect(b).toContain("- Turn on two-step sign-in (MFA) for everyone in these 3 tools, so a password alone is not enough: Mailchimp, Zoom, Dropbox.");
  expect(b).toContain("- Dropbox: Name someone responsible.");
  expect(b).not.toMatch(/- (Mailchimp|Zoom): (Switch|Turn) on/);
  // Dropbox still has its own card for the owner, without the sign-in step.
  await step(page, 3);
  const c = await cards(page);
  // 3.0: cards of the same kind are ordered by priority weight; Dropbox (no owner and its own reds) weighs more.
  expect(c.map((x) => x.title)).toEqual(["Dropbox", "3 tools need two-step sign-in"]);
  expect(c[0].text).not.toContain("two-step");
  expect(await page.locator(".tile.alert .num").textContent()).toBe("3");
});

test("one tool needing sign-in keeps its own card, and devices keep their own advice", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "mailchimp", a: NO }, { lib: "win10", a: Object.assign({}, OK, { enc: "No", upd: "No" }) }]);
  await step(page, 3);
  const c = await cards(page);
  expect(c.some((x) => /need two-step sign-in/.test(x.title))).toBe(false);
  expect(c.find((x) => x.title === "Mailchimp").text).toContain("Turn on two-step sign-in (MFA) for everyone, so a password alone is not enough."); // 3.2
});

test("a sole trader's card and summary line are in their own words", async ({ page }) => {
  await own(page, "sole", [{ lib: "mailchimp", a: Object.assign({}, NO, { owner: "Me", admins: "Only me" }) }, { lib: "zoom", a: Object.assign({}, NO, { owner: "Me", admins: "Only me" }) }]);
  const b = await page.evaluate(() => board());
  expect(b).toContain("- Turn on two-step sign-in (MFA) in these 2 tools, so a password alone is not enough: Mailchimp, Zoom."); // 3.2
  await step(page, 3);
  expect((await cards(page)).map((x) => x.text).join(" ")).toContain("Switch on two-step sign-in (MFA) for each.");
});

test("a tool shown only in the sign-in card keeps its mission concern visible there", async ({ page }) => {
  await own(page, "nonprofit", [{ lib: "chatgpt", a: Object.assign({}, NO, { ai: "Yes" }) }, { lib: "zoom", a: NO }]);
  await step(page, 3);
  const c = await cards(page);
  expect(c.map((x) => x.title)).toEqual(["2 tools need two-step sign-in"]);
  expect(c[0].text).toContain("ChatGPT also has a Mission concern.");
});
