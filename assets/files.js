/* files.js: save to a file, open a saved file, download the register as CSV.
   Everything happens in the browser. Files are made with a Blob and a download
   link, and opened with FileReader: nothing is uploaded anywhere. An opened file
   is never executed or inserted as HTML; it is parsed as JSON and every value
   is copied only if it is a short string, a number, true/false or empty. */
"use strict";

var FILE_APP = "stack-check";
var FILE_MAX_BYTES = 2 * 1024 * 1024;
var FILE_MAX_TEXT = 2000;
var FILE_MAX_TOOLS = 500;

function stamp() {
  var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; };
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}

function downloadFile(name, mime, text) {
  var blob = new Blob([text], { type: mime });
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url; a.download = name; a.hidden = true;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
}

// A spreadsheet treats a cell starting with = + - @ as a formula, and may
// ignore spaces in front of it (a tab or a return in a field reaches here as
// a space).
// A tool name typed by a colleague, or opened from someone else's file, must
// never run as one (CSV injection). Prefix such cells with an apostrophe.
// The CSV download uses this. Copied text has its own guard, tsvCell below.
// Control characters (C0) and zero-width characters (U+200B to U+200D, U+FEFF)
// are invisible, and some spreadsheets drop them, so a cell is tested as if
// they were not there: "\u200B=1+1" is treated as "=1+1" (fix round, privacy
// item 20). The cell keeps its own characters; only the apostrophe is added.
function formulaLead(s) {
  return /^[\s\u0000-\u001F\u007F\u200B-\u200D\uFEFF]*[=+\-@]/.test(s);
}
function formulaSafe(v) {
  var s = v == null ? "" : String(v);
  return formulaLead(s) ? "'" + s : s;
}

// Copied text has no quoting, so it needs more care than the CSV: a tab
// would start a new column, a leading double quote can be unwrapped on
// paste, and a spreadsheet may trim spaces in front of a formula.
function tsvCell(v) {
  var s = (v == null ? "" : String(v)).replace(/[\t\n\r\v\f\u0085\u2028\u2029]/g, " ");
  return formulaLead(s) || /^[\s\u0000-\u001F\u007F\u200B-\u200D\uFEFF]*"/.test(s) ? "'" + s : s;
}

function csvCell(v) {
  return '"' + formulaSafe(v).replace(/"/g, '""') + '"';
}

function csvText(rows) {
  // UTF-8 with a byte-order mark so Excel reads £, € and ø correctly.
  return "﻿" + rows.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n") + "\r\n";
}

function downloadCsv() {
  downloadFile("stack-check-register-" + stamp() + ".csv", "text/csv;charset=utf-8", csvText(registerRows()));
}

function saveToFile() {
  var data = { app: FILE_APP, saved: new Date().toISOString(), state: state };
  downloadFile("stack-check-" + stamp() + ".json", "application/json", JSON.stringify(data, null, 1));
}

// W48-19 review (phase 2, item 7): a calendar file (RFC 5545), made here like the others: each renewal date answered
// (today or later), and a yearly reminder to look at the list again. It holds tool names, dates and fixed text, and
// nothing else: no owners, notes, next steps or answers. A name is one escaped text value, so it cannot start a line
// or a property of its own; long lines are folded.
function icsText(tools, now) {
  now = now || new Date();
  var p = function (n) { return (n < 10 ? "0" : "") + n; };
  var ymd = function (d) { return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()); };
  var stampUtc = now.getUTCFullYear() + p(now.getUTCMonth() + 1) + p(now.getUTCDate()) + "T" + p(now.getUTCHours()) + p(now.getUTCMinutes()) + p(now.getUTCSeconds()) + "Z";
  // Text values: control characters become spaces (line breaks the escaped \n), then backslash, semicolon and comma
  // are escaped, backslash first so no escape is doubled.
  function text(v) {
    var s = Array.from(String(v == null ? "" : v).replace(/\r\n|[\n\r\u0085\u2028\u2029]/g, "\n").replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, " ").trim()).slice(0, 120).join("");
    return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  }
  // A date only if it is a real calendar date written as the date field writes it.
  function day(v) {
    var m = typeof v === "string" && v.match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null;
  }
  // Lines of at most 75 octets (UTF-8); a continuation starts with a space. Never splits a character.
  function fold(line) {
    var out = [], cur = "", n = 0, limit = 75, enc = new TextEncoder();
    Array.from(line).forEach(function (ch) {
      var b = enc.encode(ch).length;
      if (n + b > limit) { out.push(cur); cur = " "; n = 1; }
      cur += ch; n += b;
    });
    out.push(cur);
    return out.join("\r\n");
  }
  var today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), L = [], i = 0;
  function event(start, summary, description, extra) {
    var end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
    L.push("BEGIN:VEVENT", "UID:technology-check-" + stampUtc + "-" + (i++) + "@check.juralabs.org", "DTSTAMP:" + stampUtc,
      "DTSTART;VALUE=DATE:" + ymd(start), "DTEND;VALUE=DATE:" + ymd(end), "SUMMARY:" + summary, "DESCRIPTION:" + description, "TRANSP:TRANSPARENT");
    (extra || []).forEach(function (x) { L.push(x); });
    L.push("END:VEVENT");
  }
  L.push("BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Jura Labs//Technology Check//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH");
  (tools || []).forEach(function (t) {
    var d = t && day(t.renewalDate);
    if (!d || d < today || !t.name) return;
    event(d, "Renews: " + text(t.name), text("Decide whether to keep it before it renews. From your Technology Check."),
      ["BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-P14D", "DESCRIPTION:" + text("A tool renews in two weeks."), "END:VALARM"]);
  });
  var year = new Date(today.getFullYear() + 1, today.getMonth(), today.getDate());
  event(year, text("Technology Check: look at your list again"), text("Open your saved file at https://check.juralabs.org and check your answers again, once a year."), ["RRULE:FREQ=YEARLY"]);
  L.push("END:VCALENDAR");
  return L.map(fold).join("\r\n") + "\r\n";
}

function downloadIcs() {
  downloadFile("technology-check-dates-" + stamp() + ".ics", "text/calendar;charset=utf-8", icsText(state.tools));
}

// Copies only plain values. Anything else in the file is dropped.
function plain(v) {
  if (v === null) return null;
  if (typeof v === "string") return v.length > FILE_MAX_TEXT ? v.slice(0, FILE_MAX_TEXT) : v;
  if (typeof v === "number") return isFinite(v) ? v : "";
  if (typeof v === "boolean") return v;
  return undefined;
}
function plainObject(o) {
  var out = {};
  if (!o || typeof o !== "object" || Array.isArray(o)) return out;
  Object.keys(o).forEach(function (k) {
    if (k === "__proto__" || k === "constructor" || k === "prototype") return;
    var v = plain(o[k]);
    if (v !== undefined) out[k] = v;
  });
  return out;
}
function oneOf(v, list, fallback) {
  return list.indexOf(v) >= 0 ? v : fallback;
}

// A tool's key is written into the page as an id and attribute, so only letters, digits and
// hyphens are kept. Anything else (a crafted file could hold HTML) gets a fresh key. Used for
// opened files and for answers loaded from this browser (live privacy check, 30 Sep 2026).
var KEY_OK = /^[a-z0-9][a-z0-9-]{0,63}$/;
function cleanKeys(tools, journeys) {
  // Plain lookups without a prototype, so a lib such as "constructor" in a crafted file is not mistaken for a merged tool (privacy check, 1 Dec 2026).
  var seen = Object.create(null), merged = Object.create(null);
  (tools || []).forEach(function (t, i) {
    if (typeof t.key !== "string" || !KEY_OK.test(t.key) || seen[t.key]) t.key = "tool-" + i + "-" + Math.random().toString(36).slice(2, 7);
    seen[t.key] = 1;
    // A library entry merged into another (LIB_ALIAS in tools.js) opens as the merged entry.
    if (typeof t.lib === "string" && Object.prototype.hasOwnProperty.call(LIB_ALIAS, t.lib)) { t.lib = LIB_ALIAS[t.lib]; merged[t.lib] = 1; }
  });
  // A file from before the merge can hold two of the merged tools (Microsoft 365 and Microsoft Teams).
  // They are now one tool: the first one listed is kept with its own answers, and nothing is added to
  // it from the others. Journey stops that named a dropped tool name the kept one.
  if (tools && tools.length) {
    var first = Object.create(null), moved = Object.create(null), kept = tools.filter(function (t) {
      if (!t.lib || !merged[t.lib]) return true;
      if (!first[t.lib]) { first[t.lib] = t.key; return true; }
      moved[t.key] = first[t.lib]; return false;
    });
    if (kept.length !== tools.length) {
      tools.length = 0; Array.prototype.push.apply(tools, kept);
      (journeys || []).forEach(function (j) { (j && j.stops || []).forEach(function (st) { if (st && moved[st.ref]) st.ref = moved[st.ref]; }); });
    }
  }
  return tools;
}

// 3.0 (Paul, 30 Nov 2026): what matters to us. Only known names and values are kept, within the screen's limits
// (three high, one lower); anything else is dropped. Used for opened files and for this browser's own copy.
function cleanMatters(s) {
  var prio = {}, how = {}, sp = plainObject(s && s.prio), sh = plainObject(s && s.how), hi = 0, lo = 0;
  THEMES.forEach(function (x) { var v = sp[x[0]]; if (v === "High" && hi < 3) { prio[x[0]] = v; hi++; } else if (v === "Lower" && lo < 1) { prio[x[0]] = v; lo++; } });
  HOW.forEach(function (x) { if (typeof sh[x[0]] === "string" && x[3].indexOf(sh[x[0]]) >= 0) how[x[0]] = sh[x[0]]; });
  return { prio: prio, pace: oneOf(s && s.pace, PACE.map(function (p) { return p[0]; }), ""), how: how };
}
// The 3.0 per-tool answers must be one of their options, or blank (privacy check, 30 Nov 2026).
var V3_FIELDS = ["access", "whyhave", "supc", "notice", "others", "depend"];
// Ticked actions (3.3): short keys only, at most 200.
function cleanDone(d) {
  var out = {}, src = plainObject(d), n = 0;
  Object.keys(src).forEach(function (k) { if (n < 200 && /^a[0-9a-z]{1,13}$/.test(k) && src[k] === true) { out[k] = true; n++; } });
  return out;
}
function cleanToolAnswers(tools) {
  var top = 0;
  (tools || []).forEach(function (t) {
    V3_FIELDS.forEach(function (f) { if (t[f] !== undefined && !(typeof t[f] === "string" && OPT[f].indexOf(t[f]) >= 0)) t[f] = ""; });
    // W48-19 review (phase 4 and 5): optional, and absent from older files. Which answers were filled in for the person
    // (known field names only), and the key tools (true or nothing, at most five).
    if (t.top !== undefined) { if (t.top === true && top < 5) top++; else delete t.top; }
    // Fix round (Paul, 8 Dec 2026): a key tool's "could not work for a week without it" is the person's own answer.
    // A file from before marked it as filled in ("depend" in pre): the mark goes and the answer stays; on a tool that is
    // no longer a key tool, an answer only filled in from it is cleared, as unticking did then.
    if (typeof t.pre === "string" && t.pre.split(" ").indexOf("depend") >= 0 && t.top !== true && t.depend === "Critical") t.depend = "";
    if (t.pre !== undefined) { if (typeof t.pre === "string") t.pre = t.pre.split(" ").filter(function (f) { return PRE_FIELDS.indexOf(f) >= 0; }).join(" "); else delete t.pre; }
  });
}

// Returns a clean state, or throws an Error with a message for the user.
function stateFromFile(text) {
  var data;
  try { data = JSON.parse(text); } catch (e) { throw new Error("This is not a Technology Check file. It could not be read."); }
  if (!data || data.app !== FILE_APP || !data.state || typeof data.state !== "object") {
    throw new Error("This is not a Technology Check file.");
  }
  var s = data.state;
  if (s.v !== 5 && s.v !== 6 && s.v !== 7) throw new Error("This file was saved by a different version of Technology Check, and cannot be opened here.");
  if (!Array.isArray(s.tools)) throw new Error("This file has no tools in it.");
  if (s.tools.length > FILE_MAX_TOOLS) throw new Error("This file has more tools than Technology Check can open.");
  var tools = s.tools.map(plainObject).filter(function (t) { return typeof t.name === "string" && t.name; });
  tools.forEach(function (t) { if (s.v === 5 && t.where === "UK or EU") t.where = EU; });
  var journeys = (Array.isArray(s.journeys) ? s.journeys : []).slice(0, 50).map(function (j) {
    var o = plainObject(j);
    o.stops = (j && Array.isArray(j.stops) ? j.stops : []).slice(0, 50).map(plainObject);
    return o;
  });
  cleanKeys(tools, journeys);
  migrateDevices(tools);
  var m = cleanMatters(s);
  cleanToolAnswers(tools);
  return {
    v: 7,
    prio: m.prio,
    pace: m.pace,
    how: m.how,
    done: cleanDone(s.done),
    // 3.5 r3: How we work (end of the questions) has been offered once.
    howSeen: s.howSeen === true,
    stackTab: s.stackTab === "holders" ? "holders" : "layers",
    showLaw: s.showLaw !== false,
    org: oneOf(s.org, ORGS_ALL.map(function (o) { return o[0]; }), "nonprofit"),
    loc: oneOf(s.loc, LOCS.map(function (l) { return l[0]; }), "UK"),
    home: typeof s.home === "string" && /^[A-Z]{2,5}$/.test(s.home) ? s.home : "GB",
    ccy: oneOf(s.ccy, Object.keys(CCY), "GBP"),
    // A currency the person chose themselves stays chosen (28 Oct 2026). Only a real true counts.
    ccyMine: s.ccyMine === true,
    // W48-19 review (phase 4): the questions for all tools; only known answers are kept.
    all: cleanAll(s.all),
    mode: "own",
    step: 4, cur: 0, jcur: 0,
    tools: tools,
    journeys: journeys
  };
}

// Wires an <input type="file"> so choosing a file replaces the current answers (askReplace is in app.js).
function bindOpenFile(input, status) {
  if (!input) return;
  input.addEventListener("change", function () {
    var f = input.files && input.files[0];
    if (!f) return;
    if (f.size > FILE_MAX_BYTES) { status.textContent = "This file is too large to be a Technology Check file."; input.value = ""; return; }
    var r = new FileReader();
    r.onload = function () {
      var s;
      try { s = stateFromFile(String(r.result)); } catch (e) { status.textContent = e.message; input.value = ""; return; }
      input.value = "";
      // A file that can be opened replaces the current list only after asking, if there is work in it (30 Oct 2026).
      askReplace(input, status, function () {
        state = s;
        render();
        var h = document.querySelector("#view h1"); // 9 Dec design review (W48-19, item 11): each screen's heading is its h1
        // 3.5: say it where it can be seen (the report's own status line is inside the folded detail).
        var msg = document.getElementById("copiedTop") || document.getElementById("fileStatus");
        if (msg) msg.textContent = "Opened " + f.name + ": " + state.tools.length + (state.tools.length === 1 ? " tool." : " tools."); // 3.5 r3 (F8)
        if (h) { h.setAttribute("tabindex", "-1"); h.focus(); }
      });
    };
    r.onerror = function () { status.textContent = "The file could not be read."; input.value = ""; };
    r.readAsText(f);
  });
}
