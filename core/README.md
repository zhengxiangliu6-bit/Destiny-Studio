# Destiny Skill V0.5 experimental preview
Python 3.10+. Install requirements, then run `python -m unittest discover -s tests -v`.
Open examples/demo.html locally for a synthetic-data viewer. No network or API key required for the viewer.
For Agent use, ask it to read SKILL.md in this directory. Native installation varies by host and is untested.
Generate data: `python scripts/astro.py research --birth 2000-01-01T12:00 --tz UTC --lat 0 --lon 0 --years 10 > calculations.json` (use UTF-8 redirection; Windows PowerShell 5 may require Out-File -Encoding utf8 and UTF-8 BOM removal).
Render: `python scripts/render.py calculations.json report.html --session session.json` (session optional). The Agent supplies narrative text and session state; the viewer does not call AI. CLI session persistence and resume are available; browser synchronization is manual. Do not share private files without consent.
Limitations: experimental astrology conventions, no independent ephemeris validation, daily scan may miss tangencies, annual progression snapshots only, no actual cross-model tests, no browser interaction tests. Swiss Ephemeris/pyswisseph licensing must be reviewed before distribution or commercial use. Astrology is symbolic, not scientifically validated prediction.

Beta: local session persistence is available through scripts/session.py (see SKILL.md). The agent must request consent before saving. This is CLI persistence, not browser autosave. Cross-model evaluation and independent calculation validation remain outstanding.

## Immersive RC preview
`python scripts/experience.py calculations.json report.html --session session.json`
creates a self-contained offline explorer. Without a session it is an unlocked demonstration. With a session, navigation follows saved stage progress. Planet details, period details, year filters and consent-based browser drafts are available. Exported history JSON must be handed to the Agent manually. Browser storage for file URLs varies; JSON export is the fallback. No model calls are made by the HTML. Browser interaction and cross-model quality remain unverified.

### RC2: structured evidence
`python scripts/evidence.py examples/demo-data.json` generates a theme-specific evidence index. `--report synthesis.json` checks four-theme structure and reference membership. Browser history exports can be imported with `python scripts/session.py import-history SESSION --input destiny-history.json` after consent; this does not advance the stage. No model API or browser end-to-end tests have been run. Interpretations are traditional symbolic material, not validated predictions.

## RC3 evaluation harness
See `evals/README.md`. Ten fictional cases, four arms, two repetitions, offline preparation and strict score aggregation. No model calls or scores collected.

## RC5 first-experience candidate
See INSTALL.md. Added deterministic natal aspects and dispositor chains, deeper reading protocol, and restoration of imported history in the viewer. 19 unit tests pass. Optional browser smoke test is included but execution here was blocked by Chromium administrator policy on file URLs; browser interaction remains unverified. No actual model API experiment or independent ephemeris verification. This is a user-test candidate, not a commercial release.
