// Scoring parity with the Stay in command register v2.3 (v2.2 with three kinds of action, the 'not offered'
// sign-in rule and account recovery, Paul 30 Nov 2026; v2.2 added two kinds, decision 2026-09-30).
// The expected table is Drive doc 23 v0.3 section 2 ("Parity test"), verified in
// the spreadsheet on 29 September 2026, with the CRM row renamed to
// "Donor CRM (UK-hosted)" by doc 24a decision 7. The spreadsheet is the
// reference: if these fail, the tool is wrong, not the table.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./load");

const lights = (c, t) => ({
  action: c.action(t),
  safety: c.safety(t),
  control: c.control(t),
  exit: c.exitL(t),
  value: t.value,
  mission: c.mission(t),
});

const EXPECTED = [
  ["Microsoft 365 Business Basic", "This year", "Green", "Green", "Red", "Green", "Amber"],
  ["Mailchimp", "Fix it ourselves, now", "Green", "Red", "Amber", "Amber", "Amber"],
  ["Zoom Pro", "Keep", "Amber", "Green", "Amber", "Amber", "Amber"],
  ["Dropbox (personal)", "Fix it ourselves, now", "Red", "Red", "Amber", "Red", "Not checked"],
  ["Canva", "Keep", "Green", "Green", "Amber", "Green", "Not checked"],
  ["Donor CRM (UK-hosted)", "Keep", "Green", "Green", "Green", "Green", "Not checked"],
  ["Plausible", "Keep", "Green", "Green", "Green", "Green", "Not checked"],
  ["Laptops on Windows 10", "Fix it ourselves, now", "Red", "Green", "Red", "Red", "Not checked"],
  ["ChatGPT (personal accounts)", "Fix it ourselves, now", "Red", "Red", "Amber", "Green", "Red"],
];

test("the worked example has nine tools, in the register's order", () => {
  const c = load();
  assert.equal(c.example().tools.length, 9);
});

EXPECTED.forEach(([label, action, safety, control, exit, value, mission], i) => {
  test(`example row ${i + 1}: ${label}`, () => {
    const c = load();
    const t = c.example().tools[i];
    assert.deepEqual(lights(c, t), { action, safety, control, exit, value, mission });
  });
});

// Branch cases: one per rule edge in doc 23 section 2 (with the EEA change in
// 24a decision 22). A tool that passes every light unless a case changes it.
const base = {
  name: "Case", kind: "Software", owner: "Office manager", account: "Organisation",
  admins: "Two or more", depend: "Important", data: "Internal", signin: "Yes",
  where: "UK, EU or EEA", based: "UK or Europe", terms: "Yes", exp: "Yes", copy: "Yes", value: "Green",
};
const CASES = [
  // Safety
  // v2.3: two-step sign-in not offered is green only when the tool holds no personal data.
  ["safety: two-step sign-in not offered, internal data only, is green", { signin: "Not offered" }, { safety: "Green" }],
  ["safety: two-step sign-in not offered with personal data is amber, not a fix", { signin: "Not offered", data: "Personal" }, { safety: "Amber", action: "Keep" }],
  ["safety: two-step sign-in not offered with sensitive data is amber", { signin: "Not offered", data: "Sensitive" }, { safety: "Amber" }],
  ["safety: an app on our computers with personal data and no sign-in to offer stays green", { kind: "App on our computers", signin: "Not offered", data: "Personal", terms: "", exp: "" }, { safety: "Green" }],
  ["safety: unprotected, internal data only, is amber", { signin: "No" }, { safety: "Amber", action: "Keep" }],
  ["safety: unprotected with personal data is red and Fix it ourselves, now", { signin: "No", data: "Personal" }, { safety: "Red", action: "Fix it ourselves, now" }],
  ["safety: unprotected device is red", { signin: "No", kind: "Devices" }, { safety: "Red" }],
  // Control
  ["control: no owner is red and Fix it ourselves, now", { owner: "" }, { control: "Red", action: "Fix it ourselves, now" }],
  ["control: one admin is red and Fix it ourselves, now", { admins: "One person" }, { control: "Red", action: "Fix it ourselves, now" }],
  ["control: unknown data location is red", { where: "Don't know" }, { control: "Red" }],
  ["control: personal data on a personal account is Fix it ourselves, now", { account: "Personal", data: "Personal" }, { control: "Red", action: "Fix it ourselves, now" }],
  ["control: personal data without terms is amber", { data: "Personal", terms: "No" }, { control: "Amber" }],
  ["control: personal data stored elsewhere is capped at amber", { data: "Personal", where: "Elsewhere", based: "Elsewhere" }, { control: "Amber" }],
  ["control: personal data in the EEA with a supplier elsewhere stays green", { data: "Personal", based: "Elsewhere" }, { control: "Green" }],
  ["control: sensitive data with a supplier elsewhere is capped at amber", { data: "Sensitive", based: "Elsewhere" }, { control: "Amber" }],
  // v2.3: account recovery. No or not sure caps Control at amber; blank is neutral; devices are not asked.
  ["control: nobody else could get in if the code is lost is amber", { recovery: "No" }, { control: "Amber", action: "Keep" }],
  ["control: not sure about account recovery is amber", { recovery: "Don't know" }, { control: "Amber" }],
  ["control: account recovery yes stays green", { recovery: "Yes" }, { control: "Green" }],
  ["control: account recovery blank stays green (saved lists keep their light)", { recovery: "" }, { control: "Green" }],
  ["control: a device's recovery answer does not count", { kind: "Devices", recovery: "No" }, { control: "Green" }],
  ["control: recovery only counts when two-step sign-in is on", { recovery: "No", signin: "No" }, { control: "Green" }],
  ["control: recovery with sign-in not offered does not count", { recovery: "Don't know", signin: "Not offered" }, { control: "Green" }],
  ["control: recovery no with personal data and red exit is still This year", { recovery: "No", data: "Personal", exp: "No", copy: "No" }, { control: "Amber", exit: "Red", action: "This year" }],
  // Exit
  ["exit: export but no own copy is amber", { copy: "No" }, { exit: "Amber" }],
  ["exit: no export and no copy is red", { exp: "No", copy: "No" }, { exit: "Red" }],
  ["exit: export unknown and no copy is red", { exp: "Don't know", copy: "No" }, { exit: "Red" }],
  ["exit: critical with no own copy is red and This year", { depend: "Critical", copy: "No" }, { exit: "Red", action: "This year" }],
  ["exit: device with personal data and no copy is red", { kind: "Devices", data: "Personal", copy: "No" }, { exit: "Red" }],
  ["exit: minor device with no copy is amber", { kind: "Devices", depend: "Minor", copy: "No" }, { exit: "Amber" }],
  // Mission
  ["mission: not checked until a question is answered", {}, { mission: "Not checked" }],
  ["mission: AI training on with personal data is red, A decision for the trustees", { data: "Personal", ai: "Yes" }, { mission: "Red", action: "A decision for the trustees" }],
  ["mission: red but approved falls through to Keep", { fits: "No", approved: "Board, 1 Oct" }, { mission: "Red", action: "Keep" }],
  ["mission: all clear is green", { fits: "Yes", rights: "None known", env: "None known", ai: "Opted out" }, { mission: "Green" }],
  ["mission: partly answered is amber", { fits: "Yes" }, { mission: "Amber" }],
  // Two reds
  ["action: two reds elsewhere is This year", { exp: "No", copy: "No", value: "Red" }, { action: "This year" }],
  ["action: one red elsewhere is Keep", { value: "Red" }, { action: "Keep" }],
  // v2.3: v2.2's "Review at renewal" (two reds, no specific risk) is This year.
  ["action: two reds with internal data is This year (was Review at renewal)", { fits: "No", approved: "Board", value: "Red" }, { action: "This year" }],
  // v2.2: App on our computers (decision 2026-09-30). Account, location, terms and export are not asked.
  ["app: location unknown and a personal account do not count", { kind: "App on our computers", where: "Don't know", account: "Personal", data: "Personal", terms: "", exp: "" }, { control: "Green", action: "Keep" }],
  ["app: sensitive data with a supplier elsewhere is not capped", { kind: "App on our computers", data: "Sensitive", based: "Elsewhere", where: "Elsewhere", terms: "" }, { control: "Green" }],
  ["app: one person who can open the files is red and Fix it ourselves, now", { kind: "App on our computers", admins: "One person" }, { control: "Red", action: "Fix it ourselves, now" }],
  ["app: not sure who can open the files is amber", { kind: "App on our computers", admins: "Don't know" }, { control: "Amber" }],
  ["app: exit follows devices, own copy is green without an export", { kind: "App on our computers", exp: "", copy: "Yes" }, { exit: "Green" }],
  ["app: exit follows devices, personal data and no copy is red", { kind: "App on our computers", data: "Personal", exp: "Yes", copy: "No" }, { exit: "Red", action: "This year" }],
  ["app: exit follows devices, minor with no copy is amber", { kind: "App on our computers", depend: "Minor", exp: "", copy: "No" }, { exit: "Amber" }],
  // v2.2: Account on a platform. An unknown location is amber, not red; terms are not needed.
  ["platform: location unknown is amber, not red", { kind: "Account on a platform", where: "Don't know", data: "Personal", terms: "" }, { control: "Amber", action: "Keep" }],
  ["platform: terms not needed for green", { kind: "Account on a platform", data: "Personal", terms: "" }, { control: "Green" }],
  ["platform: no location answer counts as not sure, so amber", { kind: "Account on a platform", where: "", terms: "" }, { control: "Amber", action: "Keep" }],
  ["software: no location answer stays neutral (unchanged)", { where: "", data: "Personal" }, { control: "Green" }],
  ["platform: personal data stored elsewhere is still capped at amber", { kind: "Account on a platform", data: "Personal", where: "Elsewhere", terms: "" }, { control: "Amber" }],
  ["platform: a personal account with personal data is still Fix it ourselves, now", { kind: "Account on a platform", account: "Personal", data: "Personal" }, { control: "Red", action: "Fix it ourselves, now" }],
  ["platform: one admin is still red and Fix it ourselves, now", { kind: "Account on a platform", admins: "One person" }, { control: "Red", action: "Fix it ourselves, now" }],
  ["platform: exit rules are unchanged", { kind: "Account on a platform", exp: "Partial", copy: "No" }, { exit: "Amber" }],
  ["software: unknown location is still red (unchanged)", { where: "Don't know", data: "Personal" }, { control: "Red", action: "This year" }],
];

CASES.forEach(([name, change, want]) => {
  test(`branch: ${name}`, () => {
    const c = load();
    const got = lights(c, { ...base, ...change });
    for (const [k, v] of Object.entries(want)) assert.equal(got[k], v, `${k}`);
  });
});

test("sole trader: 'Only me' as the admin does not fail a tool (24a decision 14)", () => {
  const c = load("sole");
  const t = { ...base, owner: "", admins: "One person" };
  // Not red and not Fix it ourselves, now. Control stays amber, because green needs two or
  // more admins: "does not fail" is not the same as "passes". Confirmed as
  // intended by Paul, 29 Sep 2026 (PR #1, question 2).
  assert.equal(c.control(t), "Amber");
  assert.equal(c.action(t), "Keep");
  // The same answers for a charity do fail.
  const n = load("nonprofit");
  assert.equal(n.control(t), "Red");
  assert.equal(n.action(t), "Fix it ourselves, now");
});

test("unanswered tools get no lights", () => {
  const c = load();
  const t = { ...base, data: "" };
  assert.deepEqual([c.safety(t), c.control(t), c.exitL(t), c.mission(t), c.action(t)], ["", "", "", "", ""]);
});
