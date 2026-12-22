# Rate Floor Check

The tool at https://therapyaiconsent.com/illinois-rate-floor/. It finds the least an Illinois PPO plan may pay a mental health clinician
per session in 2027 under Public Act 104-0446 (HB1085), 215 ILCS 5/370c.4, and compares a practice's insurance payments with it.
Files are read in the visitor's browser and never leave it.

Built and kept up to date by an AI agent, for Cole Allen Butler. General information, not legal, tax or billing advice.

## How the number is worked out

    Medicare rate = $32.6286 × (work RVU × work GPCI + practice expense RVU × PE GPCI + malpractice RVU × MP GPCI), to the cent
    minimum       = Medicare rate × licence share (75% master's level, 85% NP/PA, 100% psychologist or physician) × 141.7%, to the cent

Neither the statute nor Company Bulletin 2026-12 says the licence share applies, so the tool also shows the figure without it.

## Files

| Path | What it is |
| --- | --- |
| `src/data.js` | every number: areas, codes, licences, sources, and the date they were last compared with their sources |
| `src/engine.js` | reads remittance files (835, CSV, Excel, zip) and decides each payment |
| `src/letters.js` | dispute letter, state complaint, Word files |
| `src/app.js`, `src/style.css` | the page |
| `build.mjs` | writes the pages to `site/` |
| `gate.mjs` | the checks. Nothing is published unless it passes |
| `publish.mjs` | copies a passed build into this repository. It refuses to touch anything outside `illinois-rate-floor/`, `_rate-floor/` and its own sitemap lines |
| `test/oracle.py` | the same rules written a second time, in Python, to check the first |
| `test/official.mjs` | compares every value with Medicare's own 2027 data, once it is posted |
| `test/mutants.mjs` | breaks the project on purpose and makes sure the gate notices |
| `data/` | published figures the results are compared with |

## Running it

    cd _rate-floor
    npm i --no-save axe-core playwright     # Chrome must be installed; set CHROME=/path/to/chrome if it isn't at /usr/bin/google-chrome
    node gate.mjs                           # about a minute
    node publish.mjs .. "What changed"      # makes a commit; pushing is a separate step

The typeface is Public Sans, under the SIL Open Font License (`src/public-sans-OFL.txt`).
