# Academic PPT Engine · v2.1

[English](README.md) | [简体中文](README.zh-CN.md)

An opinionated **front-end-to-PowerPoint engine for close literature reading, reproduction reports and progress updates**. Write slides as hand-built HTML/CSS/JS; Chromium lays them out; deliver an **interactive HTML presenter**, an **editable PPTX** and a **vector PDF** from one source.

v2 is not a reskin. It changes the page order, turns figures into annotated evidence, and adds a structured handoff from reading notes to slide production.

## What is new in v2

- **Faithful paper order.** Clear original article masthead → journal/version → title → authors → background/direct predecessors → verbatim abstract → full translation → original sections and main figures in order. Literature decks do not open with a result dump.
- **Dossier handoff.** `schemas/paper-handoff.schema.json`, `references/handoff.md` and `tools/audit_handoff.mjs` preserve authors/affiliations/contributions, original section and figure order, verbatim abstract, first-use term anchors, per-figure experiment maps, annotation intents, and material read status. Start from a paper or an existing reading dossier.
- **Complete abstracts, plain explanation where needed.** One page “Abstract (original)”, one “Abstract (translation)”; no invented compressed-summary subtitle or keyword tags. Terms are explained where first needed.
- **Experiment before result.** Each figure records why the experiment was done, sample/condition, method, measurement and controls before observations/claims/boundaries. `annotatedFigure()` overlays boxes, arrows and numbered markers on the original figure; a matching numbered rail explains what to look at.
- **Vermilion emphasis, never bold ink alone.** Key results, numbers and hedges in long prose use red `b/strong` (#B42318) so they survive projection distance and scan-reading. `audit_design` checks the computed colour of visible emphasis.
- **Continuous reader + one global collapsible outline.** The cover has no TOC. Interactive HTML stacks interior cards in document flow with centre snapping, one sticky left rail, scroll-spy highlighting and clickable chapter collapse. A long chapter tree scrolls independently and smoothly centres its active child, clamping to top/bottom at the ends. PPTX/PDF keep static per-page interior outlines (no cover outline); PPTX child links remain internal slide hyperlinks via transparent hit shapes. Collapse/scroll behaviour is HTML-only.
- **Anti-card page grammars.** `cover / colophon / title-anatomy / author-byline / background-essay / abstract-verbatim / abstract-translation / figure-experiment / figure-results / progress-ledger…`. Hierarchy comes from type, whitespace, asymmetric grids and annotations, not repeated equal-width cards or ruled boxes.
- **Report what was done.** Progress/reproduction decks omit unexecuted roadmaps. Hands-on reproduction means locating/opening/running the product, code, data or patent and retaining evidence, not listing plans.
- **Real QA.** Layout/output audits plus handoff, design and browser-interaction audits. The QA notes document real Chromium-vs-Office wrap, superscript and hyperlink issues found while building the v2 sample.

## Showcase

`showcase/` keeps the **v1** 45-slide CGM paper-analysis deck as a historical artifact (696 native text boxes, 45-page vector PDF). It proves the hybrid export pipeline; it is not the v2 editorial grammar.

The v2.1 experiment is a local nine-card CGM reading sample: clean PDF masthead, journal/version, title anatomy, author byline, background, complete abstract + translation with red chromatic emphasis, annotated Fig. 1a study design, annotated Fig. 1b results. It exports to continuous-reading HTML, editable PPTX and vector PDF, with browser scroll/TOC tests and desktop PowerPoint review. The v2.1 starter separately passes a 3-slide smoke.

## Quick start

Requires Node.js 20+, npm, Chromium/Chrome (`CHROME_PATH` optional); Python audits need `python-pptx` and `PyMuPDF`.

```bash
git clone https://github.com/OWNER/academic-ppt-engine.git
cd academic-ppt-engine

node scripts/new_deck.mjs ../my-talk
cd ../my-talk
npm install

# Edit src/config.mjs, src/outline.mjs, src/slides.mjs, src/notes.mjs, assets/
# For a literature deck, first write handoff.json from the paper / reading dossier.
node tools/audit_handoff.mjs . --strict

npm run build       # dist/deck.html (interactive rail) + dist/deck_print.html
npm run render      # Chromium -> _preview/png/sNN.png
npm run pdf         # vector deck-output.pdf
npm run pptx        # editable deck-output.pptx with notes + internal nav

node tools/audit_layout.mjs .
node tools/audit_design.mjs .
node tools/audit_interactive.mjs .
python tools/audit_outputs.py . --base deck-output
```

## How it works

```text
src/slides*.mjs / src/outline.mjs -> HTML/CSS + KaTeX -> Chromium
                                                       |-- interactive HTML (collapse + jump)
                                                       |-- print -> vector PDF
                                                       |-- hide ordinary glyphs -> visual base PNG
                                                       `-- semantic blocks + PptxGenJS -> native text boxes + notes + links
```

Titles, whole paragraphs, captions and labels are native text boxes. Original figures, annotation overlays, logos, rules and KaTeX live in the visual layer. Each project README states exact editability. See `references/engine-guide.md`, `design-and-layout.md`, `handoff.md`, `qa-playbook.md`.

## Use as a skill

The repository root is the skill (`SKILL.md`, `agents/`, `assets/starter/`, `references/`, `schemas/`, `scripts/`). Invoke `$academic-ppt-engine`.

| Mode | Goal |
|---|---|
| Single paper / reading dossier | Original-order close reading with full abstract, byline/contributions, experiment before results, annotated figures and inline terms; no unexecuted plan pages by default |
| Reproduction / technical implementation | Only executed inputs, actions, artifacts, comparisons, deviations and remaining gaps |
| Multi-session progress | Completed work, evidence, decisions, blockers and next steps linked to artifacts |

Given only metadata/abstract, it goes back to full text/reading rather than inventing a 40-slide deck. Reading material and slide production share a controlled `handoff.json`.

## Branding and licence

Default Fudan / Shanghai Medical College logos are samples; replace with official VI/master assets per `references/branding-and-themes.md`. Code/docs MIT. School names, logos and article figures remain the property of their institutions/authors and are outside the MIT grant.
