# Register parity scripts (v2.3)

The register spreadsheet is the reference for `assets/scoring.js` (stack-check-parity skill).

- `build-v2.3-pass-a.py`, `-pass-b.py`, `-pass-c.py`: LibreOffice Python macros that built
  `downloads/stay-in-command-register-v2.3.*` from v2.2 (30 Nov 2026). Pass A inserts the columns
  (LibreOffice moves formulas, dropdowns and colour rules with them); pass B changes the rules,
  labels, Summary and Start here; pass C exempts apps on our computers from the "Not offered" rule.
- `gen-sets.js`: seeded random answer sets, with the v2.3 edge cases first, and the answers
  `scoring.js` gives. `node tools/parity/gen-sets.js sets.json`
- `parity-macro.py`: writes the sets into the spreadsheet 60 rows at a time, recalculates, and
  reads columns B to G back. Compare with the `want` values in `sets.json`.

The macros run inside LibreOffice (its separate Python binary does not run here): copy one into
`<profile>/user/Scripts/python/`, set the `V` path (shown as `<scratch>`), and run
`soffice -env:UserInstallation=file://<profile> --headless "vnd.sun.star.script:<file>.py$main?language=Python&location=user"`.

Result on 30 Nov 2026: 300 of 300 answer sets match in both the .ods and the .xlsx.

## v2.4 (30 Nov 2026)

`build-v2.4.py` builds `downloads/stay-in-command-register-v2.4.*` from v2.3: a "What matters to us" tab
(priorities, approach to new technology, How we work) and five optional, unscored columns AM to AQ (can
everyone use it, why we have it, and three supplier questions for critical tools). No formula column moves.
Result: 300 of 300 answer sets match in both the .ods and the .xlsx (the same `parity-macro.py`).

## v2.5 (1 Dec 2026)

`build-v2.5.py` renames v2.4 to the tool's plain words: the five checks, "No action needed" for Keep, the decision
words Keep / Rely on it less / Replace / Stop using, column headings, Start here and the Summary tab. Formulas
change only in the words they return. Parity: 300 of 300 in both formats, comparing "Keep" from `scoring.js`
as "No action needed".
