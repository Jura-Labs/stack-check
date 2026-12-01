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
   trader, and where), then tick your tools from a list of 89 common tools (more
   if you search), or add your own.
2. **The questions.** About ten quick questions for each tool: who owns it, who
   can manage it, how much you depend on it, what it holds, two-step sign-in, a
   backup, whether it is worth it and whether it fits your values. Facts about
   each supplier are filled in from the supplier's own pages. Everything else is
   optional, under "More about this tool".
3. **What to do.** One screen: what to fix yourselves now, what your trustees (or
   board) must decide, and what to look at this year, one line each with who
   does it, and a summary to copy for your trustees. You can then put these in
   order by what matters to you. The detail (the five lights for each tool:
   Safety, Control, Exit, Value, and Mission or Values; the register and your
   decisions; owners; the map; downloads) is one click away.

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
| `assets/theme.js` | Light and dark theme |
| `assets/app.js` | Screens and interaction |
| `downloads/` | The register spreadsheet v2.4 (.ods and .xlsx); v2.3 and v2.2 stay for older links (v2.2 until March 2027) |
| `research/` | Every library fact and its source, as CSV (`node tools/export-research.js`) |
| `tests/` | Scoring parity, browser, no-egress and accessibility tests |
| `tools/parity/` | The LibreOffice scripts that built register v2.3 and v2.4 and check them against `scoring.js` |
| `prototype/` | The original single-file prototype, kept as the reference |

The scripts are classic scripts, not ES modules, so the page still works
when opened from a file. No runtime dependencies: the `devDependencies` are
for testing only and never reach the page.

Changes go through pull requests, so the checks run. Every merge to
`main` deploys to https://check.juralabs.org.

## Licences

- **Code:** MIT, © 2026 Paul - Jura Labs ([LICENSE](LICENSE)).
- **Text, questions, scoring rules, tool facts and the register:** © 2026 Jura Labs CIC, CC BY 4.0
  ([LICENSE-CONTENT](LICENSE-CONTENT)). Suggested credit: "Based on Stack
  Check and the Stay in command register by Jura Labs (juralabs.org),
  CC BY 4.0."
- **The Jura Labs name and logo** are not covered by either licence. See
  [NOTICE](NOTICE).

This tool gives general guidance, not legal advice.
