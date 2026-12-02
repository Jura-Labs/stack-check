# Supplier-terms watch

Technology Check keeps a constant audit of suppliers' terms: where data is kept,
AI training, ownership of the data (export, who holds it, the contracting
entity) and security (two-step sign-in). Paul decided this on 2 December 2026
(`decisions/2026-12-02-technology-check-positioning.md`, W48-19). This watch is
the machine part of that audit. It reads every source page behind the library
facts, notes what changed, and says which facts may need a re-check. It never
edits the library and never decides that a fact is wrong.

## Run it monthly

On the first working day of the month, on a branch:

```sh
node tools/terms-watch/watch.js            # reads every URL in research/tool-sources.csv
node tools/terms-watch/watch.js --browser  # also retries blocked pages in headless Chromium (dev dependency); use it every month
```

A full run reads about 730 pages and takes 15 to 25 minutes with `--browser`. It reads 4 pages at a
time, waits 2 seconds between pages on one site, times out after 25 seconds and
retries once. It identifies itself as
`TermsWatch/1.0 (+https://check.juralabs.org)` and sends no personal data.

Other options:

- `--dry-run --sample 40` reads one page per site for 40 sites, compares and writes
  nothing. Use it after changing the text extraction. On a stable extraction it
  reports no changes.
- `--only <tool id or URL part>` and `--sample N` without `--dry-run` read only
  those sources. They update the state and write `<date>-partial.md` and `.json`.
  They never replace the monthly report or rebuild `assets/terms-watch.js`.
- Pages first read in the browser are read in the browser again the next month
  (state column `method`), so a change of method never shows up as a change of text.
- `--publish-only` rebuilds `assets/terms-watch.js` from the state file, for
  example after editing `published-changes.json`.
- `--date YYYY-MM-DD` sets the run date.

Run it after `node tools/export-research.js` has brought
`research/tool-sources.csv` up to date with `assets/tools.js`. A source that is
new to the CSV is read as a baseline.

## Outputs (`watch/terms/`)

| File | What it is |
|---|---|
| `state.tsv` | One row per source URL. Columns: tools, how it was read (fetch or browser), HTTP code, read result, final URL, moved, text hash, the page's own "last updated" date, first seen, last read successfully, last changed. |
| `snapshots/<sha1 of URL>.txt` | The readable text of each page from the last successful read: the URL, final URL and title, then the text. PDFs are compared by file hash only. This folder is gitignored (see below). |
| `<date>.md` | The month's report: counts, then changed pages with each changed sentence (old then new), the library fields it may affect and a verdict, then pages gone, moved and could not read. |
| `<date>.json` | The same data for scripts: `counts`, `tools` (verdict per tool), `pages`. |
| `published-changes.json` | Reviewed change notes only (see below). Written by hand. |

What the statuses mean:

- **ok**: read, and the text matches the last snapshot (or this is the first read).
- **changed**: read, and the text differs from the last snapshot.
- **moved**: read, but the address now leads to a different page. Normalised first
  (http/https, `www.`, trailing slash, a leading locale such as `/en-gb/`). The
  source URL in `assets/tools.js` should be updated.
- **could not read**: blocked (HTTP 401/403/429/999, a bot check, a sign-in page,
  very little readable text), page gone (HTTP 404/410, a "not found" page, sent to
  the home page) or another error. A page that could not be read is never
  treated as unchanged. The last good snapshot, hash and date are kept as they
  were. Only "page gone" is a stale-source finding. "Blocked" is about the
  watch, not the source: check it by hand or with `--browser`.

Verdicts, per page and per tool (the worst page wins):

- **unaffected**: unchanged, or changed only in sentences that do not touch a
  watched theme.
- **may be affected**: a changed sentence touches a watched theme. A changed PDF,
  or a change that cannot be compared sentence by sentence, is always "may be
  affected".
- **page gone**: the source has gone.
- **could not read**: as above.
- **baseline**: first read, nothing to compare.

There is never a verdict of "wrong". Only library-fact-verifier can decide that a
fact needs correcting.

Themes and the library fields they map to (keywords in English and Danish, in
`THEMES` in `watch.js`):

| Theme | Keywords (examples) | Fields |
|---|---|---|
| AI and training | AI, train, model, machine learning, LLM, generative | `ai`, `aid`, `aik`, `aiw`, `aie`, `aiem`, `aiep`, `aim` |
| Where data is kept | data location, region, residency, store, transfer, data centre, EU, United States | `w`, `res`, `store` |
| Export, deletion and ownership | export, download, delete, retention, ownership, licence to your content | `x` |
| Who you contract with | contracting entity, registered office, governing law, Ltd/Inc/ApS, subsidiary | `b`, `co`, `hq` |
| Sign-in and security | two-step, 2FA, MFA, authentication, SSO, security, breach, passkey | `mfa` |
| Plans and non-profit offers | price, plan, non-profit, charity, discount, free | `npk`, `np`, `plans` |

Known noise (baseline checks, 2 December 2026): the Facebook business help pages
change a few sentences between reads, which are not on the watched themes. They
come out as "changed, unaffected". The text of the other 59 sampled sites and the
Eventbrite and Canva pages read in the browser was stable.

## The published file: `assets/terms-watch.js`

```js
var TERMS_WATCH={run:"YYYY-MM-DD", tools:{<id>:{checked:"YYYY-MM-DD", changed:[{date, theme, note}]}}};
```

- `run` is the date of the last full run.
- `checked` is the oldest date on which the watch last read each of the tool's
  source pages successfully. It is a machine read of the pages, **not** the date
  the facts were checked (that is `checked` in `assets/tools.js`). A tool with any
  source the watch has never read is left out, so no date is claimed for it.
- `changed` is copied from `watch/terms/published-changes.json`, and only from
  there. A run never writes change notes on its own. Notes are added by hand,
  after library-fact-verifier has looked at the change and moment-copy-checker
  has passed the wording. They are kept from run to run. The format is
  `{"<tool id>": [{"date": "YYYY-MM-DD", "theme": "ai|location|ownership|supplier|security|price", "note": "..."}]}`.
- It holds static supplier data and nothing about users. It is shipped with the
  page and compared in the browser, and it sends nothing anywhere. `index.html`
  loads it (same origin, so the CSP is unchanged). Each tool's facts panel shows
  "Supplier's pages last read" beside "Facts checked", and What to do lists
  recent changes for the person's own tools (`tests/terms-watch.spec.js`).

## Rules

- **No allegations.** The report quotes the supplier's own sentences and says what
  may need a re-check. It never says why a supplier changed something and never
  describes the change in Jura Labs' voice.
- **Verdicts only:** unaffected, may be affected, page gone, could not read. Never
  "wrong".
- **Hand "may be affected" to library-fact-verifier, eight facts at a time.**
  Corrections go to `assets/tools.js` through the usual library PR (the
  `stack-check-library` skill), not from this tool.
- **Public text goes through moment-copy-checker first.** That covers any post,
  page or tool text about a change, including each `note` in
  `published-changes.json`. Paul approves before it ships (rule 5).
- **Neutral words.** Notes say what changed and what to check, never what to think.
- Library text says "Unknown" when a fact cannot be established. It never
  describes the research.

## Snapshots and the repository

`watch/terms/snapshots/` is gitignored. The repository is public, and the
snapshots are the full text of hundreds of suppliers' pages, so committing them
would republish that text. The snapshots stay on the machine that runs the
watch. If they are lost, the next run is a baseline again and loses only one
month's sentence diff, because the hashes in `state.tsv` still show which pages
changed. Paul can decide to keep them elsewhere, for example in a private repo.
