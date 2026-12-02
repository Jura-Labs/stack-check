// Supplier-terms watch for Technology Check (W48-19, Paul, 2 Dec 2026:
// decisions/2026-12-02-technology-check-positioning.md). Reads every source page
// behind the library facts (research/tool-sources.csv), keeps a text snapshot and
// hash of each, and reports which pages changed and which library fields the
// changed sentences may affect. It never edits the library and never says a fact
// is wrong: that is library-fact-verifier's job. See tools/terms-watch/README.md.
//
//   node tools/terms-watch/watch.js                 monthly run (writes state, snapshots, report)
//   node tools/terms-watch/watch.js --browser       also retry blocked pages in headless Chromium
//   node tools/terms-watch/watch.js --dry-run --sample 40   read and compare only, write nothing
//   node tools/terms-watch/watch.js --publish-only  rebuild assets/terms-watch.js from the state file
//
// No runtime dependencies. Playwright (a dev dependency) is loaded only with --browser.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const ROOT = path.join(__dirname, "..", "..");
const SOURCES = path.join(ROOT, "research", "tool-sources.csv");
const OUT = path.join(ROOT, "watch", "terms");
const SNAP = path.join(OUT, "snapshots");
const STATE = path.join(OUT, "state.tsv");
const PUBLISHED = path.join(OUT, "published-changes.json");
const ASSET = path.join(ROOT, "assets", "terms-watch.js");

const UA = "TermsWatch/1.0 (+https://check.juralabs.org)";
const CONCURRENCY = 4;
const HOST_DELAY_MS = 2000;
const TIMEOUT_MS = 25000;
const MAX_BYTES = 10 * 1024 * 1024;
const THIN_CHARS = 300;

// ---------------------------------------------------------------- themes
// Keywords that make a changed sentence worth a look, and the library fields
// (assets/tools.js entry keys) the sentence may affect. English and Danish.
const THEMES = {
  ai: {
    label: "AI and training",
    fields: ["ai", "aid", "aik", "aiw", "aie", "aiem", "aiep", "aim"],
    re: [/\bAI\b/, /\bartificial intelligence\b/i, /\btrain(s|ed|ing)?\b/i, /\bmodels?\b/i, /\bmachine learning\b/i,
      /\bLLMs?\b/, /\bgenerative\b/i, /\bkunstig intelligens\b/i, /\btræn(e|er|ing|et)\b/i],
  },
  location: {
    label: "Where data is kept",
    fields: ["w", "res", "store"],
    re: [/\bdata (location|residency|cent(re|er)s?|storage|region)\b/i, /\bregions?\b/i, /\bresidency\b/i,
      /\bstor(e|ed|es|age|ing)\b/i, /\btransfer(s|red|ring)?\b/i, /\bhost(ed|ing)\b/i, /\bservers?\b/i,
      /\b(EU|EEA|European Union|European Economic Area|United States|USA)\b/, /\bdatacent(er|re)s?\b/i,
      /\bopbevar/i, /\boverf[øo]r/i, /\bservere?\b/i],
  },
  ownership: {
    label: "Export, deletion and ownership of your content",
    fields: ["x"],
    re: [/\bexport/i, /\bdownload/i, /\bdelet(e|ed|es|ion|ing)\b/i, /\bretention\b/i, /\bretain/i,
      /\bownership\b/i, /\byou own\b/i, /\bown your\b/i, /\blicen[cs]e\b.{0,40}\b(your|customer|user) (content|data)\b/i,
      /\beksport/i, /\bslet(te|ning|tes)?\b/i],
  },
  supplier: {
    label: "Who you contract with",
    fields: ["b", "co", "hq"],
    re: [/\bcontracting (entity|party)\b/i, /\bregistered (office|address)\b/i, /\bgoverning law\b/i,
      /\b(Ltd|Limited|Inc|LLC|GmbH|B\.V\.|ApS|A\/S|plc)\b/, /\bheadquarter/i, /\bsubsidiar/i, /\bacqui(re|red|sition)\b/i],
  },
  security: {
    label: "Sign-in and security",
    fields: ["mfa"],
    re: [/\btwo[- ](step|factor)\b/i, /\b(2FA|MFA|2SV)\b/i, /\bmulti[- ]factor\b/i, /\bauthenticat/i,
      /\b(SSO|single sign[- ]on)\b/i, /\bsecurity\b/i, /\bbreach/i, /\bpasskeys?\b/i, /\bto-?faktor/i, /\btotrins/i, /\bsikkerhed/i],
  },
  price: {
    label: "Plans and non-profit offers",
    fields: ["npk", "np", "plans"],
    re: [/\bpric(e|es|ing)\b/i, /\bplans?\b/i, /\bnon-?profits?\b/i, /\bnot-for-profit\b/i, /\bcharit(y|ies)\b/i,
      /\bdiscount/i, /\bfree\b/i, /\bpris(er|en)?\b/i, /\bforening/i, /\brabat/i, /\bgratis\b/i],
  },
};

const themesOf = (s) => (s ? Object.keys(THEMES).filter((k) => THEMES[k].re.some((r) => r.test(s))) : []);
const fieldsOf = (themes) => [...new Set(themes.flatMap((k) => THEMES[k].fields))];

// ---------------------------------------------------------------- CSV in
function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", q = false;
  text = text.replace(/^﻿/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.length > 1 || r[0]);
}

function readSources() {
  const rows = parseCsv(fs.readFileSync(SOURCES, "utf8"));
  const head = rows.shift();
  const col = (n) => head.indexOf(n);
  const byUrl = new Map();
  for (const r of rows) {
    const url = r[col("source_url")].trim();
    if (!/^https?:\/\//i.test(url)) continue;
    const e = byUrl.get(url) || { url, ids: [], names: [], titles: [] };
    if (!e.ids.includes(r[col("id")])) { e.ids.push(r[col("id")]); e.names.push(r[col("name")]); }
    if (!e.titles.includes(r[col("source_title")])) e.titles.push(r[col("source_title")]);
    byUrl.set(url, e);
  }
  return [...byUrl.values()];
}

// ---------------------------------------------------------------- state
const STATE_COLS = ["url", "ids", "method", "http", "read", "reason", "final_url", "moved", "hash", "chars",
  "page_updated", "first_seen", "last_ok", "last_changed", "last_run"];

function readState() {
  const m = new Map();
  if (!fs.existsSync(STATE)) return m;
  const lines = fs.readFileSync(STATE, "utf8").split("\n").filter(Boolean);
  const head = lines.shift().split("\t");
  for (const l of lines) {
    const v = l.split("\t"), o = {};
    head.forEach((h, i) => (o[h] = v[i] || ""));
    m.set(o.url, o);
  }
  return m;
}

function writeState(m) {
  const clean = (s) => String(s == null ? "" : s).replace(/[\t\r\n]+/g, " ");
  const lines = [STATE_COLS.join("\t")];
  for (const o of [...m.values()].sort((a, b) => a.url.localeCompare(b.url))) lines.push(STATE_COLS.map((c) => clean(o[c])).join("\t"));
  fs.writeFileSync(STATE, lines.join("\n") + "\n");
}

const sha1 = (s) => crypto.createHash("sha1").update(s).digest("hex");
// Snapshot files start with three header lines (URL, final URL, title) and a blank line.
const snapText = (s) => s.split("\n").slice(4).join("\n");
const snapPath = (url) => path.join(SNAP, sha1(url) + ".txt");

// ---------------------------------------------------------------- text
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘",
  ldquo: "“", rdquo: "”", ndash: "–", mdash: "—", hellip: "…", copy: "©", reg: "®",
  trade: "™", aelig: "æ", AElig: "Æ", oslash: "ø", Oslash: "Ø", aring: "å", Aring: "Å", eacute: "é", uuml: "ü",
  ouml: "ö", auml: "ä", bull: "•", middot: "·", laquo: "«", raquo: "»", euro: "€", pound: "£", shy: "" };
function decode(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      try { return String.fromCodePoint(n); } catch { return " "; }
    }
    return e in ENT ? ENT[e] : m;
  });
}

const dropTags = (h, tags) => tags.reduce((acc, t) => acc.replace(new RegExp(`<${t}\\b[\\s\\S]*?<\\/${t}\\s*>`, "gi"), "\n"), h);

function htmlToText(h) {
  h = h.replace(/<(p|div|li|h[1-6]|br|tr|td|th|section|article|dd|dt|blockquote|pre|table|ul|ol|dl|hr)\b[^>]*>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article|dd|dt|blockquote|pre|table|ul|ol|dl)\s*>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  return normalise(decode(h));
}

function normalise(t) {
  const out = [];
  for (let l of t.replace(/ /g, " ").split(/\n/)) {
    l = l.replace(/[ \t\f\v\u200b\u2028\u2029]+/g, " ").trim();
    if (!l || l === out[out.length - 1]) continue;
    if (!/\p{L}/u.test(l)) continue; // counters, dates and numbers on their own change without the terms changing
    out.push(l);
  }
  return out.join("\n");
}

// Readable text: scripts, styles, navigation, headers, footers and forms removed;
// <main> or <article> preferred when it holds most of the content.
function extract(html) {
  let h = html.replace(/<!--[\s\S]*?-->/g, " ");
  h = dropTags(h, ["script", "style", "noscript", "svg", "template", "iframe", "head"]);
  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [, ""])[1];
  const full = htmlToText(h); // before nav and footer go: used for the stated date
  h = dropTags(h, ["nav", "header", "footer", "aside", "form", "button", "select", "dialog"]);
  let text = htmlToText(h);
  for (const tag of ["main", "article"]) {
    const m = h.match(new RegExp(`<${tag}\\b[\\s\\S]*<\\/${tag}\\s*>`, "i"));
    if (m) { const t = htmlToText(m[0]); if (t.length >= 500 && t.length >= text.length * 0.3) { text = t; break; } }
  }
  return { title: normalise(decode(title)).replace(/\n/g, " "), text, full };
}

// ---------------------------------------------------------------- stated date
const MONTHS = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9,
  october: 10, november: 11, december: 12, jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9,
  oct: 10, nov: 11, dec: 12, januar: 1, februar: 2, marts: 3, maj: 5, juni: 6, juli: 7, oktober: 10 };
const iso = (y, m, d) => (m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 1995 && y <= 2100
  ? `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}` : "");
function parseDate(s) {
  let m;
  if ((m = s.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/))) return iso(+m[1], +m[2], +m[3]);
  if ((m = s.match(/\b(\d{1,2})\.?\s+([a-zæøå]+)\.?,?\s+(\d{4})\b/i)) && MONTHS[m[2].toLowerCase()]) return iso(+m[3], MONTHS[m[2].toLowerCase()], +m[1]);
  if ((m = s.match(/\b([a-z]+)\.?\s+(\d{1,2})(st|nd|rd|th)?,?\s+(\d{4})\b/i)) && MONTHS[m[1].toLowerCase()]) return iso(+m[4], MONTHS[m[1].toLowerCase()], +m[2]);
  if ((m = s.match(/\b([a-z]+)\s+(\d{4})\b/i)) && MONTHS[m[1].toLowerCase()]) return `${m[2]}-${String(MONTHS[m[1].toLowerCase()]).padStart(2, "0")}`;
  if ((m = s.match(/\b(\d{1,2})[./](\d{1,2})[./](\d{4})\b/))) return iso(+m[3], +m[2], +m[1]); // day first (UK, DK)
  return "";
}
const DATE_LABEL = /(last\s+(updated|modified|revised|changed|reviewed)|updated(\s+on)?|effective(\s+date|\s+from|\s+as\s+of|\s+on)?|date\s+of\s+last\s+revision|version\s+date|senest\s+(opdateret|ændret|revideret)|opdateret|gældende\s+fra|ikrafttrædelse)\s*[:\-–]?\s*/i;
function statedDate(text) {
  const re = new RegExp(DATE_LABEL.source, "gi");
  let m;
  while ((m = re.exec(text))) {
    const d = parseDate(text.slice(m.index + m[0].length, m.index + m[0].length + 40));
    if (d) return d;
  }
  return "";
}

// ---------------------------------------------------------------- sentences and diff
function sentences(text) {
  const out = [], seen = new Set();
  for (const line of text.split("\n")) {
    for (let s of line.split(/(?<=[.!?])\s+(?=["“(\[]?[A-Z0-9ÆØÅ])/)) {
      s = s.trim();
      if (s.length < 4 || seen.has(s)) continue;
      seen.add(s); out.push(s);
    }
  }
  return out;
}
const words = (s) => new Set(s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);
function similarity(a, b) {
  const A = words(a), B = words(b);
  let n = 0;
  for (const w of A) if (B.has(w)) n++;
  return n / Math.max(1, A.size + B.size - n);
}

// Changed sentences that touch a theme, paired old -> new where they look alike.
function themedDiff(oldText, newText) {
  const o = sentences(oldText), n = sentences(newText);
  const oset = new Set(o), nset = new Set(n);
  const removed = o.filter((s) => !nset.has(s)), added = n.filter((s) => !oset.has(s));
  const used = new Set(), pairs = [];
  for (const a of added) {
    let best = -1, bs = 0.5;
    removed.forEach((r, i) => { if (!used.has(i)) { const s = similarity(r, a); if (s >= bs) { bs = s; best = i; } } });
    if (best >= 0) { used.add(best); pairs.push({ old: removed[best], new: a }); } else pairs.push({ old: null, new: a });
  }
  removed.forEach((r, i) => { if (!used.has(i)) pairs.push({ old: r, new: null }); });
  const themed = [];
  for (const p of pairs) {
    const th = [...new Set([...themesOf(p.old), ...themesOf(p.new)])];
    if (th.length) themed.push({ themes: th, fields: fieldsOf(th), old: p.old, new: p.new });
  }
  return { removed: removed.length, added: added.length, themed };
}

// ---------------------------------------------------------------- moved / blocked
const LOCALE = /^[a-z]{2}([-_][a-z]{2,4})?$/i;
function normUrl(u) {
  try {
    const x = new URL(u);
    let segs = x.pathname.split("/").filter(Boolean);
    if (segs[0] === "intl") segs.shift(); // slack.com/intl/en-gb/...
    if (segs.length && LOCALE.test(segs[0])) segs.shift();
    if (segs.length && /^index\.(html?|php)$/i.test(segs[segs.length - 1])) segs.pop();
    if (segs.length) segs[segs.length - 1] = segs[segs.length - 1].replace(/\.html?$/i, "");
    return x.hostname.toLowerCase().replace(/^www\./, "") + "/" + segs.join("/").toLowerCase();
  } catch { return u; }
}
const pathDepth = (u) => { try { return normUrl(u).split("/").filter(Boolean).length - 1; } catch { return 0; } };

const CHALLENGE = /just a moment|checking your browser|enable javascript|javascript is (disabled|required)|attention required|verify (that )?you are (a )?human|are you a robot|captcha|access denied|request blocked|please enable cookies|unusual traffic|bot detection/i;
const SOFT404 = /page not found|404 not found|\b404\b.{0,40}(page|not found)|this page (doesn['’]t|does not|no longer) exist|page (is )?no longer available|\bno[- ]longer[- ]available\b|siden (blev ikke fundet|findes ikke|kunne ikke findes)/i;
const LOGIN = /\/(login|log-in|signin|sign-in|sign_in|auth|checkpoint|authwall|accounts\/login|uas\/login)\b|accounts\.google\.com|login\.microsoftonline|\/cookie\/consent|consent\.(google|yahoo)\./i;

// read: ok | gone | blocked | error
function classify(src, r) {
  if (r.error) return { read: "error", reason: r.error };
  if (r.http === 404 || r.http === 410) return { read: "gone", reason: `HTTP ${r.http}` };
  if (r.http === 401 || r.http === 403 || r.http === 429 || r.http === 999) return { read: "blocked", reason: `HTTP ${r.http}` };
  if (r.http >= 400) return { read: "error", reason: `HTTP ${r.http}` };
  if (r.pdf) return r.bytes > 1000 ? { read: "ok", reason: "pdf" } : { read: "error", reason: "empty PDF" };
  if (!r.html) return { read: "error", reason: `not a web page (${r.type || "no type"})` };
  if (LOGIN.test(r.finalUrl) && !LOGIN.test(src)) return { read: "blocked", reason: "sent to a sign-in page" };
  if (r.text.length < 3000 && (SOFT404.test(r.title) || SOFT404.test(r.text.slice(0, 400)))) return { read: "gone", reason: "page says not found" };
  if (r.text.length < 2000 && (CHALLENGE.test(r.text) || CHALLENGE.test(r.title))) return { read: "blocked", reason: "bot check or script required" };
  if (pathDepth(r.finalUrl) === 0 && pathDepth(src) > 0) return { read: "gone", reason: "sent to the home page" };
  if (r.text.length < THIN_CHARS) return { read: "blocked", reason: `little readable text (${r.text.length} characters)` };
  return { read: "ok", reason: "" };
}

// ---------------------------------------------------------------- fetching
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchOnce(url) {
  const res = await fetch(url, {
    redirect: "follow",
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8", "Accept-Language": "en-GB,en;q=0.9,da;q=0.7" },
  });
  const reader = res.body ? res.body.getReader() : null, chunks = [];
  let size = 0;
  if (reader) for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length; chunks.push(value);
    if (size > MAX_BYTES) { await reader.cancel(); break; }
  }
  return { http: res.status, finalUrl: res.url || url, type: res.headers.get("content-type") || "", buf: Buffer.concat(chunks) };
}

function shape(url, raw, method) {
  const r = { method, http: raw.http, finalUrl: raw.finalUrl, type: raw.type, bytes: raw.buf.length };
  r.pdf = /application\/pdf/i.test(raw.type) || raw.buf.subarray(0, 5).toString() === "%PDF-";
  if (r.pdf) {
    r.hash = crypto.createHash("sha1").update(raw.buf).digest("hex");
    r.text = `[PDF, ${raw.buf.length} bytes. Text not extracted; compared by file hash. Read it by hand when it changes.]`;
    r.title = ""; r.stated = "";
    return r;
  }
  r.html = /html|xml|text\//i.test(raw.type) || /^\s*</.test(raw.buf.subarray(0, 200).toString());
  if (!r.html) return r;
  const e = extract(raw.buf.toString("utf8"));
  r.title = e.title; r.text = e.text; r.stated = statedDate(e.full);
  r.hash = sha1(r.text);
  return r;
}

async function readPlain(url) {
  let last;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const raw = await fetchOnce(url);
      if ((raw.http === 429 || raw.http >= 500) && attempt === 0) { await sleep(4000); continue; }
      return shape(url, raw, "fetch");
    } catch (e) {
      last = e.name === "TimeoutError" ? "timed out" : (e.cause && e.cause.code) || e.message;
      if (attempt === 0) await sleep(4000);
    }
  }
  return { method: "fetch", error: `could not connect (${last})` };
}

let browser; // one shared Chromium; a promise, so two pages at once cannot launch two
async function readBrowser(url) {
  if (!browser) {
    const { chromium } = require(path.join(ROOT, "node_modules", "playwright-core"));
    browser = chromium.launch();
  }
  const ctx = await (await browser).newContext({ userAgent: UA, locale: "en-GB" });
  const page = await ctx.newPage();
  try {
    const resp = await page.goto(url, { waitUntil: "domcontentloaded", timeout: TIMEOUT_MS });
    await page.waitForTimeout(3000);
    const html = await page.content();
    return shape(url, { http: resp ? resp.status() : 0, finalUrl: page.url(), type: "text/html", buf: Buffer.from(html) }, "browser");
  } catch (e) {
    return { method: "browser", error: `could not load in browser (${String(e.message).split("\n")[0].slice(0, 80)})` };
  } finally { await ctx.close(); }
}

// A hard limit per page, so one page that never settles cannot hold up the run.
const withLimit = (p, ms, method) => Promise.race([p, sleep(ms).then(() => ({ method, error: `no answer within ${ms / 1000}s` }))]);
const readPlainL = (u) => withLimit(readPlain(u), 2 * TIMEOUT_MS + 10000, "fetch");
const readBrowserL = (u) => withLimit(readBrowser(u), TIMEOUT_MS + 30000, "browser");

async function readAll(list, opts) {
  const pending = list.slice(), results = new Map(), busy = new Set(), next = new Map();
  let done = 0;
  const hostOf = (u) => { try { return new URL(u).hostname; } catch { return u; } };
  async function worker() {
    while (pending.length) {
      const now = Date.now();
      const i = pending.findIndex((s) => !busy.has(hostOf(s.url)) && (next.get(hostOf(s.url)) || 0) <= now);
      if (i < 0) { await sleep(150); continue; }
      const s = pending.splice(i, 1)[0], h = hostOf(s.url);
      busy.add(h);
      try {
        const useBrowser = opts.browser && s.prev && s.prev.method === "browser";
        let r = useBrowser ? await readBrowserL(s.url) : await readPlainL(s.url);
        r.cls = r.error ? { read: "error", reason: r.error } : classify(s.url, r);
        if (opts.browser && !useBrowser && (r.cls.read === "blocked" || r.cls.read === "error")) {
          const b = await readBrowserL(s.url);
          b.cls = b.error ? { read: "error", reason: b.error } : classify(s.url, b);
          if (b.cls.read === "ok" || b.cls.read === "gone") r = b;
        }
        results.set(s.url, r);
      } finally {
        busy.delete(h); next.set(h, Date.now() + HOST_DELAY_MS);
        if (++done % 50 === 0) console.error(`  ${done}/${list.length}`);
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  if (browser) { await withLimit(browser.then((b) => b.close()), 15000, "browser"); browser = null; }
  return results;
}

// ---------------------------------------------------------------- one run
const VERDICT_ORDER = ["page gone", "may be affected", "could not read", "unaffected", "baseline"];
const worst = (vs) => VERDICT_ORDER.find((v) => vs.includes(v)) || "baseline";

function compare(src, r, prev, date, write) {
  const e = { url: src.url, ids: src.ids, names: src.names, titles: src.titles, method: r.method, http: r.http || "",
    read: r.cls.read, reason: r.cls.reason, final_url: r.finalUrl || "", moved: false, changed: "", page_updated: "",
    title: r.title || "", diffs: [], verdict: "" };
  const row = Object.assign({ url: src.url, first_seen: date }, prev || {});
  Object.assign(row, { ids: src.ids.join(" "), http: e.http, read: e.read, reason: e.reason, last_run: date });
  if (e.read !== "ok") {
    // Never overwrite the last good snapshot, hash or date with a failed read.
    e.verdict = e.read === "gone" ? "page gone" : "could not read";
    e.final_url = r.finalUrl || "";
    e.moved = !!(r.finalUrl && normUrl(r.finalUrl) !== normUrl(src.url));
    return { e, row };
  }
  e.moved = normUrl(r.finalUrl) !== normUrl(src.url);
  e.page_updated = r.stated || "";
  const file = snapPath(src.url);
  if (!prev || !prev.hash) e.changed = "first";
  else if (prev.hash === r.hash) e.changed = "no";
  else if (prev.method && prev.method !== r.method) e.changed = "rebaseline"; // read a different way: not a change
  else e.changed = "yes";
  if (e.changed === "yes") {
    if (r.pdf) e.diffs = [];
    else if (fs.existsSync(file)) {
      const d = themedDiff(snapText(fs.readFileSync(file, "utf8")), r.text);
      e.diffs = d.themed; e.removed = d.removed; e.added = d.added;
      if (!d.removed && !d.added) { e.changed = "no"; delete e.removed; delete e.added; } // same sentences, new order
    }
  }
  // A change that cannot be compared sentence by sentence (PDF, no earlier snapshot) is never "unaffected".
  e.verdict = e.changed === "first" || e.changed === "rebaseline" ? "baseline"
    : e.changed === "no" ? "unaffected"
    : r.pdf || e.removed === undefined || e.diffs.length ? "may be affected" : "unaffected";
  if (write) fs.writeFileSync(file, `${src.url}\n${r.finalUrl}\n${r.title}\n\n${r.text}\n`);
  Object.assign(row, { method: r.method, final_url: r.finalUrl, moved: e.moved ? "yes" : "no", hash: r.hash,
    chars: r.text.length, page_updated: e.page_updated, last_ok: date, last_changed: e.changed === "yes" ? date : row.last_changed || "" });
  return { e, row };
}

// ---------------------------------------------------------------- outputs
const status = (e) => (e.read === "ok" ? (e.moved ? "moved" : e.changed === "yes" ? "changed" : "ok") : "could not read");

function writeReport(date, entries, opts) {
  const name = opts.sample || opts.only ? `${date}-partial` : date; // a partial run never replaces the monthly report
  const counts = { urls: entries.length, ok: 0, changed: 0, moved: 0, gone: 0, blocked: 0, error: 0, first: 0 };
  for (const e of entries) {
    if (e.read === "ok") counts.ok++; else counts[e.read]++;
    if (e.changed === "yes") counts.changed++;
    if (e.changed === "first") counts.first++;
    if (e.read === "ok" && e.moved) counts.moved++;
  }
  const tools = {};
  for (const e of entries) for (let i = 0; i < e.ids.length; i++) {
    const t = tools[e.ids[i]] || (tools[e.ids[i]] = { name: e.names[i], sources: [], verdict: "" });
    t.sources.push({ url: e.url, status: status(e), verdict: e.verdict });
  }
  for (const t of Object.values(tools)) t.verdict = worst(t.sources.map((s) => s.verdict));
  const json = { run: date, agent: "tools/terms-watch/watch.js", user_agent: UA, sample: !!opts.sample, counts, tools, pages: entries };
  fs.writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify(json, null, 1) + "\n");

  const L = [];
  const q = (s) => (s ? `"${s.replace(/\s+/g, " ").slice(0, 400)}"` : "(none)");
  L.push(`---\ndeliverable: W48-19\nagent: tools/terms-watch/watch.js\ndate: ${date}\n---\n`);
  L.push(`# Supplier-terms watch, ${date}\n`);
  L.push("Machine read of the source pages behind the Technology Check library (research/tool-sources.csv). " +
    "A verdict says whether a library fact may need a re-check, never that a fact is wrong. " +
    "\"May be affected\" goes to library-fact-verifier, eight facts at a time; any public text about a change goes through moment-copy-checker first.\n");
  L.push(`- Source pages: ${counts.urls} (for ${Object.keys(tools).length} tools)`);
  L.push(`- Read: ${counts.ok}${counts.first ? ` (${counts.first} read for the first time: baseline)` : ""}`);
  L.push(`- Changed since last run: ${counts.changed}`);
  L.push(`- Read, but the address now leads elsewhere (moved): ${counts.moved}`);
  L.push(`- Could not read: ${counts.gone + counts.blocked + counts.error} (page gone ${counts.gone}, blocked ${counts.blocked}, other error ${counts.error})\n`);

  const changed = entries.filter((e) => e.changed === "yes");
  L.push(`## Changed pages (${changed.length})\n`);
  if (!changed.length) L.push("None.\n");
  for (const e of changed) {
    L.push(`### ${e.names.join(", ")}: ${e.titles[0]}\n`);
    L.push(`- Page: ${e.url}${e.page_updated ? ` (page says updated ${e.page_updated})` : ""}`);
    L.push(`- Verdict: **${e.verdict}**`);
    if (e.method === "fetch" && e.removed !== undefined) L.push(`- Sentences removed ${e.removed}, added ${e.added}; on the watched themes ${e.diffs.length}`);
    if (!e.diffs.length && e.verdict === "may be affected") L.push("- No sentence comparison possible (PDF or no earlier snapshot): read the page by hand.");
    for (const d of e.diffs.slice(0, 15)) {
      L.push(`- ${d.themes.map((k) => THEMES[k].label).join("; ")}. Fields possibly affected: ${d.fields.join(", ")}`);
      L.push(`  - old: ${q(d.old)}`);
      L.push(`  - new: ${q(d.new)}`);
    }
    if (e.diffs.length > 15) L.push(`- ... ${e.diffs.length - 15} more in ${date}.json`);
    L.push("");
  }
  const list = (title, rows, fn) => {
    L.push(`## ${title} (${rows.length})\n`);
    if (!rows.length) L.push("None.\n");
    else { L.push("| Tool | Source | Detail |\n|---|---|---|"); for (const e of rows) L.push(`| ${e.ids.join(", ")} | ${e.url} | ${fn(e)} |`); L.push(""); }
  };
  list("Page gone: stale source, find the supplier's current page", entries.filter((e) => e.read === "gone"),
    (e) => e.reason + (e.final_url && e.final_url !== e.url ? `; now ${e.final_url}` : ""));
  list("Moved: read, but the source address should be updated", entries.filter((e) => e.read === "ok" && e.moved), (e) => `now ${e.final_url}`);
  list("Could not read: blocked or error (not a finding about the source; check by hand or with --browser)",
    entries.filter((e) => e.read === "blocked" || e.read === "error"), (e) => e.reason);
  const stated = entries.filter((e) => e.page_updated);
  L.push(`## Pages that state their own date (${stated.length})\n`);
  L.push("Recorded in state.tsv (page_updated). A newer date next run is a prompt to read the page.\n");
  fs.writeFileSync(path.join(OUT, `${name}.md`), L.join("\n") + "\n");
  return { counts, tools };
}

// Public data file: when each tool's sources were last read, and only the
// change notes that have passed review (watch/terms/published-changes.json).
function writeAsset(date, sourceList, state) {
  let published = {};
  try { published = JSON.parse(fs.readFileSync(PUBLISHED, "utf8")); } catch { /* none yet */ }
  const byTool = {};
  for (const s of sourceList) for (const id of s.ids) (byTool[id] = byTool[id] || []).push(state.get(s.url));
  const tools = {};
  let omitted = 0;
  for (const id of Object.keys(byTool).sort()) {
    const rows = byTool[id];
    if (rows.some((r) => !r || !r.last_ok)) { omitted++; continue; } // a source never read: no date claimed
    const checked = rows.map((r) => r.last_ok).sort()[0];
    const changed = Array.isArray(published[id]) ? published[id].map((c) => ({ date: c.date, theme: c.theme, note: c.note })) : [];
    tools[id] = { checked, changed };
  }
  const body = "/* terms-watch.js: when the supplier-terms watch last read each tool's source pages.\n" +
    "   Built by tools/terms-watch/watch.js from watch/terms/state.tsv; change notes come only from the reviewed\n" +
    "   watch/terms/published-changes.json. Static supplier data: no user data, nothing is sent anywhere.\n" +
    "   `checked` is a machine read of every source page, not the date the facts were checked (see tools.js). */\n" +
    "\"use strict\";\nvar TERMS_WATCH=" + JSON.stringify({ run: date, tools }) + ";\n";
  fs.writeFileSync(ASSET, body);
  return { tools: Object.keys(tools).length, omitted };
}

// ---------------------------------------------------------------- main
function args(argv) {
  const o = { date: new Date().toLocaleDateString("en-CA"), browser: false, dry: false, sample: 0, only: "", publishOnly: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--browser") o.browser = true;
    else if (a === "--dry-run") o.dry = true;
    else if (a === "--publish-only") o.publishOnly = true;
    else if (a === "--sample") o.sample = +argv[++i];
    else if (a === "--only") o.only = argv[++i];
    else if (a === "--date") o.date = argv[++i];
    else throw new Error("unknown option " + a);
  }
  return o;
}

async function main() {
  const opts = args(process.argv.slice(2));
  fs.mkdirSync(SNAP, { recursive: true });
  const all = readSources();
  const state = readState();
  if (opts.publishOnly) { console.log(writeAsset(opts.date, all, state)); return; }
  let list = all.filter((s) => !opts.only || s.url.includes(opts.only) || s.ids.includes(opts.only));
  if (opts.sample) { // spread across hosts
    const seen = new Set();
    list = list.filter((s) => { const h = new URL(s.url).hostname; if (seen.has(h)) return false; seen.add(h); return true; }).slice(0, opts.sample);
  }
  for (const s of list) s.prev = state.get(s.url);
  console.error(`Reading ${list.length} source pages (${CONCURRENCY} at a time, ${HOST_DELAY_MS / 1000}s between pages on one site)`);
  const results = await readAll(list, opts);
  const write = !opts.dry;
  const entries = [];
  for (const s of list) {
    const { e, row } = compare(s, results.get(s.url), s.prev, opts.date, write);
    entries.push(e);
    if (write) state.set(s.url, row);
  }
  if (opts.dry) {
    const c = {};
    for (const e of entries) { const k = `${e.read}/${e.changed || "-"}`; c[k] = (c[k] || 0) + 1; }
    console.log(JSON.stringify(c));
    for (const e of entries.filter((x) => x.changed === "yes")) console.log("changed:", e.url, e.diffs.length, "themed");
    return;
  }
  writeState(state);
  const rep = writeReport(opts.date, entries, opts);
  const pub = opts.sample || opts.only ? null : writeAsset(opts.date, all, state);
  console.log(JSON.stringify({ report: `watch/terms/${opts.date}${opts.sample || opts.only ? "-partial" : ""}.md`, counts: rep.counts, asset: pub }));
}

if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
module.exports = { snapText, extract, themedDiff, themesOf, fieldsOf, statedDate, classify, normUrl, sentences, THEMES };
