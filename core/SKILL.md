---
name: destiny-skill
description: Guide a seven-stage interactive Western astrology exploration using verified calculations, personal history and symbolic interpretation. Use for natal charts, life cycles and reflective reports.
---
# Destiny Skill V0.5 experimental
Read `workflows/seven-stages.md` and `references/rules.md`. Resolve paths relative to this skill directory. Use Python 3.10+ and the calculation CLI in `scripts/astro.py`. Never invent tool results. If execution is unavailable, ask for externally calculated data or mark the stage unavailable. Do not silently substitute calculations.

Ask for local birth date/time, IANA timezone, latitude/longitude (or ask user to confirm city coordinates), and time certainty. Do not infer exact coordinates. Ask consent before retaining personal history. Keep a session state conforming to `schemas/session.json`; persist only on request. Do not upload private data to external services without consent.

Proceed one stage at a time unless user requests a batch. Present evidence, traditional interpretation, uncertainty and a short invitation to continue. Use the user's language. Never imply scientifically validated prediction, guaranteed wealth, marriage, death or disaster. Do not make medical, legal or investment decisions from astrology. If distress arises, prioritize practical support. Do not exploit fear or dependency.

Run `python scripts/astro.py --help`. Use natal output for stages 1–3; use research command for stage 5. Save hypotheses before collecting history in stage 4. Distinguish observed facts from interpretations. Read `references/rules.md` for conventions. Stage 6 must not count correlated methods as independent evidence. Stage 7 must disclose missing calculations and failed hypotheses. Use Markdown tables and timelines; do not claim interactive UI unless host supports it.

For offline visualization run `python scripts/render.py calculations.json report.html --session session.json`. Store stage narratives as a mapping of string stage numbers to plain text in session.narratives. Ask consent before writing personal files; use a user-selected directory. The HTML is a report viewer, not an autonomous chatbot. Read references/quality.md before each synthesis.

## Session lifecycle (beta)
Read `references/synthesis.md`. With explicit permission, initialize a local session using `python scripts/session.py init SESSION --input BIRTH_JSON`. Resume with `status SESSION`. At stage 4, freeze a JSON array of hypotheses (period, claim, criterion, alternative) using `freeze SESSION --input HYPOTHESES_JSON` before requesting history. Complete each stage with `complete SESSION --stage N --input PAYLOAD_JSON` (narrative string required; stage 4 also requires results array and history). Do not advance until the user agrees. Render the current session after each stage. A completed stage means content was saved, not that its interpretation was independently verified.

## Immersive report
Prefer `python scripts/experience.py calculations.json report.html --session session.json` for the offline interactive viewer. Browser drafts are not automatically imported into the session; ask the user to provide exported history JSON. Do not describe the demo as a completed personalized study. Do not claim browser or model compatibility without actual testing.

## Structured synthesis and history import
Read `references/interpretation.md`. Run `python scripts/evidence.py calculations.json` to obtain the theme-specific evidence index. In stage 6 produce a JSON object with keys career, wealth, relationship, family; each contains refs (IDs from its theme), interpretation, counterpoint, uncertainty, action. Run `python scripts/evidence.py calculations.json --report synthesis.json` before presenting. This checks structure and reference membership only, not truth or semantic entailment. Manually check every factual claim against source fields. For stage 4, after user consent, run `python scripts/session.py import-history SESSION --input destiny-history.json`; inspect the draft before classifying each frozen hypothesis. Do not complete stage 4 automatically.

## RC5 reading protocol
Read `references/deep-reading.md` before interpreting. Use `python scripts/context_packet.py calculations.json` for natal aspects, dispositor chains and theme prompts. Treat these as symbolic research aids, not predictions. For the first real user test follow `INSTALL.md`; browser export remains manual. Never claim a model experiment has run unless actual responses were collected.
