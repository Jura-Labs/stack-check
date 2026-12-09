# Technology Check by Jura Labs

*Formerly Stack Check. The repository keeps its name, `stack-check`.*

**Stay in command of your technology.** List every tool your organisation
uses, see where your data goes, and get a recommendation on what to do.

Technology Check is the online version of the free
[Stay in command register](https://juralabs.org/updates/stay-in-command-of-your-technology)
from Jura Labs. It is written for small charities, non-profits, cultural
organisations and sole traders in the UK, Europe and beyond, most of whom
have no IT department.

> **Status: live** at https://check.juralabs.org since 30 September 2026.
> User testing with small organisations has not yet taken place.

## Your answers stay in your browser

No account. Your answers stay in this browser and are never sent anywhere.
There is no server-side code. You can check this yourself in your
browser's developer tools (Network tab), and `tests/network.spec.js`
checks it on every change. See [SECURITY.md](SECURITY.md) for exactly
what does reach a server (the page itself, and a visit count) and the
known limits.

## How it works

Three steps:

1. **Your tools.** Say who it is for (a charity, a cultural organisation or a sole
   trader, and where), then find your tools one everyday job at a time ("How do
   you send newsletters?"), or search a list of 92 common tools (93 in the UK; more if
   you search), or add your own.
2. **The questions.** About ten for each tool, one page per tool with answers that
   say what each choice means, or all tools at once in one grid. Facts about each
   supplier are filled in from the supplier's own pages. Everything else is
   optional, under "More questions".
3. **What to do.** Each tool at a glance against five plain checks (Safe to use,
   Someone in charge, Free to leave, Worth the cost, Fits our values), then what
   to fix yourselves now, what your trustees (or board) must decide and what to
   look at this year, one line each with who does it, and a summary to copy for
   your trustees. A map shows where each tool keeps your information. You can put
   the actions in order by what matters to you, and open the detail (your list of
   tools and decisions, who does what, downloads).

The scoring is the same as the register spreadsheet, rule for rule. The
spreadsheet is the reference, and `tests/scoring.test.js` checks the tool
against its worked example.

## Running it

It is plain HTML, CSS and JavaScript, with no build step and nothing to
install to use it.

- **Online:** https://check.juralabs.org
- **On your own computer:** download a release zip and open `index.html`.
- **On your own server:** copy the files. Any static web host works.

## Developing

```sh
npm ci
npx playwright install chromium
npm test          # scoring, HTML, and browser tests (steps, no-egress, accessibility)
npm run serve     # http://localhost:8080
```

| Path | What it is |
|---|---|
| `index.html` | The page, with its Content Security Policy |
| `assets/tools.js` | Answer options and the tool library, with sources |
| `assets/map.js` | Offline maps (Natural Earth, public domain) |
| `assets/example.js` | The worked example: a fictional 12-person charity |
| `assets/scoring.js` | The five lights and the suggested action |
| `assets/files.js` | Save and open a file, and the CSV export |
| `assets/matters.js` | What matters to us: priorities, How we work, organisation cards, How this works |
| `assets/terms-watch.js` | When the suppliers' pages behind the library were last read, and reviewed changes to their terms (built by `tools/terms-watch/watch.js`) |
| `assets/theme.js` | Light and dark theme |
| `assets/app.js` | Screens and interaction |
| `downloads/` | The register spreadsheet v2.5 (.ods and .xlsx); v2.4, v2.3 and v2.2 stay for older links (v2.2 until March 2027) |
| `research/` | Every library fact and its source, as CSV (`node tools/export-research.js`) |
| `tests/` | Scoring parity, browser, no-egress and accessibility tests |
| `tools/parity/` | The LibreOffice scripts that built register v2.3, v2.4 and v2.5 and check them against `scoring.js` |
| `prototype/` | The original single-file prototype, kept as the reference |

The scripts are classic scripts, not ES modules, so the page still works
when opened from a file. No runtime dependencies: the `devDependencies` are
for testing only and never reach the page.

Changes go through pull requests, so the checks run. Every merge to
`main` deploys to https://check.juralabs.org.

To try a branch before it goes live, push it to the staging copy at
https://test.check.juralabs.org (not indexed, no visit count, a "Test
version" banner):

```sh
git remote add staging https://github.com/Jura-Labs/stack-check-staging.git   # once
git push staging <branch>:staging --force
```

`tools/make-staging.sh` makes the staging changes at deploy time; the files
in this repository stay the same as the live site.

## Licences

- **Code:** MIT, © 2026 Paul - Jura Labs ([LICENSE](LICENSE)).
- **Text, questions, scoring rules, tool facts and the register:** © 2026 Jura Labs CIC, CC BY 4.0
  ([LICENSE-CONTENT](LICENSE-CONTENT)). Suggested credit: "Based on Stack
  Check and the Stay in command register by Jura Labs (juralabs.org),
  CC BY 4.0."
- **Font:** Montserrat, for headings, © 2011 The Montserrat Project Authors, SIL Open Font License 1.1
  ([assets/fonts/OFL.txt](assets/fonts/OFL.txt)). It is served from this site, never from another.
- **The Jura Labs name and logo** are not covered by either licence. See
  [NOTICE](NOTICE).

This tool gives general guidance, not legal advice.
