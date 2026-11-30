// Random answer sets for the v2.3 parity run, seeded, with the new edge cases first.
const { load } = require(process.cwd() + "/tests/load.js");
const fs = require("fs");
let seed = 20261130; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const C = {
  kind: ["Software", "AI tool", "Devices", "App on our computers", "Account on a platform", "Other"],
  owner: ["Office manager", ""], account: ["Organisation", "Personal", ""], admins: ["Two or more", "One person", "Don't know", ""],
  recovery: ["Yes", "No", "Don't know", ""], depend: ["Critical", "Important", "Minor", ""], data: ["None", "Internal", "Personal", "Sensitive"],
  signin: ["Yes", "No", "Not offered", "Don't know", ""], where: ["UK, EU or EEA", "Elsewhere", "Don't know", ""], based: ["UK or Europe", "Elsewhere", ""],
  terms: ["Yes", "No", "Don't know", ""], exp: ["Yes", "Partial", "No", "Don't know", ""], copy: ["Yes", "No", "Don't know", ""], value: ["Green", "Amber", "Red", ""],
  ai: ["No", "Opted out", "Yes", "Don't know", "Not relevant", ""], rights: ["None known", "Some concerns", "Serious concern", "Not checked", ""],
  env: ["None known", "Some concerns", "Serious concern", "Not checked", ""], fits: ["Yes", "Needs discussion", "No", ""], approved: ["", "", "Board, 1 Oct"],
};
const sets = [];
// Edge cases: not offered x data x kind; recovery x kind; two reds.
for (const kind of C.kind) for (const data of C.data) sets.push({ kind, data, signin: "Not offered", owner: "Office manager", account: "Organisation", admins: "Two or more", where: "UK, EU or EEA", terms: "Yes", exp: "Yes", copy: "Yes" });
for (const kind of C.kind) for (const recovery of C.recovery) sets.push({ kind, data: "Personal", recovery, signin: "Yes", owner: "Office manager", account: "Organisation", admins: "Two or more", where: "UK, EU or EEA", terms: "Yes", exp: "Yes", copy: "Yes" });
sets.push({ kind: "Software", data: "Internal", signin: "Yes", owner: "x", account: "Organisation", admins: "Two or more", exp: "No", copy: "No", value: "Red" });
while (sets.length < 300) { const t = {}; for (const k of Object.keys(C)) t[k] = pick(C[k]); sets.push(t); }
const c = load("nonprofit");
const out = sets.map((t, i) => { t.name = "T" + i; return { t, want: [c.action(t), c.safety(t), c.control(t), c.exitL(t), t.value || "", c.mission(t)] }; });
fs.writeFileSync(process.argv[2], JSON.stringify(out));
console.log(out.length, "sets");
