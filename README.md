# Academic PPT Engine

[English](README.md) | [简体中文](README.zh-CN.md)

A small, opinionated **frontend-to-PowerPoint engine for academic talks**. Write slides as hand-built HTML/CSS/JS, render them with Chromium, and export both an **editable PPTX** and a **vector PDF**.

It started from a 45-slide paper-report deck and was cleaned up into a reusable skill for journal clubs, reproduction reports, and multi-session progress updates.

## What it does

- **No python-pptx layout.** Slides are real HTML/CSS with KaTeX formulas; Chromium is the layout engine.
- **Editable PPTX, not a pile of screenshots.** Titles, paragraphs, captions, and labels are written as native PowerPoint text boxes — one box per semantic block, with wrapping, alignment, line spacing, and inline rich-text runs. Formulas, original figures, rules, and logos stay in the raster visual layer.
- **Vector PDF** printed directly from the same HTML, with searchable text and formulas.
- **Academic defaults.** Blue banner + white body, restrained editorial typography, large upright first-page screenshot, original figures cropped by panel, explicit statistical definitions for every number.
- **Content workflow as a skill.** Prior work and follow-up literature, “materials about the paper” vs “materials used by the paper”, supplementary-material inventory, and a reproduction-first next-step framework.
- **Portable school branding.** Ships with a Fudan University / Shanghai Medical College demo; `src/config.mjs` accepts any official school/college logo pair or a single emblem.
- **Built-in QA.** Layout checks for banner/logo/footer collisions and export checks for native text boxes, notes, page counts, and banned phrasing.

## Showcase

A complete 45-slide journal-club report built with this engine:

- [Editable PPTX](showcase/cgm-ml-paper-report.pptx) — 45 slides, 696 native text boxes, speaker notes on every slide
- [Vector PDF](showcase/cgm-ml-paper-report.pdf) — 45 pages
- [Preview grid](showcase/preview-grid.jpg)

![Preview grid](showcase/preview-grid.jpg)

The showcase is based on Metwally et al., *Nature Biomedical Engineering* 2025;9(8):1222–1239, DOI [10.1038/s41551-024-01311-6](https://doi.org/10.1038/s41551-024-01311-6). Presenter details in the demo are placeholders. Paper figures remain the work of the original authors under the article's CC BY 4.0 license.

## Quick start

Requirements: Node.js 20+, npm, and a Chromium/Chrome executable. Playwright is auto-detected; set `CHROME_PATH` if it lives somewhere else.

```bash
git clone https://github.com/iamRoZen/academic-ppt-engine.git
cd academic-ppt-engine

node scripts/new_deck.mjs ../my-talk
cd ../my-talk
npm install

# Replace src/slides.mjs, src/notes.mjs, assets/ and src/config.mjs.
npm run build       # HTML -> dist/deck.html + deck_print.html
npm run render      # Chromium -> _preview/png/s01.png ...
npm run pdf         # vector deck-output.pdf
npm run pptx        # editable deck-output.pptx with speaker notes

node tools/audit_layout.mjs .
python tools/audit_outputs.py . --base deck-output
```

Optional Python audit dependencies: `python-pptx` and `PyMuPDF`.

## How the PPTX is made

```text
src/slides*.mjs  ->  HTML/CSS + KaTeX  ->  Chromium
                                           |-- print -> vector PDF
                                           |-- hide ordinary text -> visual background PNG
                                           `-- DOM semantic blocks + PptxGenJS -> native text boxes + notes
```

Every title, body paragraph, caption, and label is editable inside PowerPoint. Formulas (KaTeX), original figures/tables, rules, and logos remain images; edit those in the HTML source and rebuild. See [engine-guide.md](references/engine-guide.md) for details.

## Use it as a skill

The repository root is the skill (`SKILL.md` + `agents/`, `assets/`, `references/`, `scripts/`). Copy or clone it into your skills directory and invoke `$academic-ppt-engine`, or simply use the starter scaffold directly.

The skill routes three content modes:

| Mode | Focus |
|---|---|
| Single-paper journal club | question → design → figures/statistics → literature journey → materials & reproduction |
| Reproduction report | original vs reproduced results, deviations, environment, failures, cost |
| Multi-session weekly report | completed work, evidence, decisions, blockers, next steps |

If only a paper is supplied, the skill first does material screening and close reading; it does not invent a topic selection step or jump straight from abstract to slides. For a paper report, the default next step is **how to reproduce it**, not inventing a new experiment.

## Repository map

```text
SKILL.md                  operating instructions for agents
agents/openai.yaml        skill UI metadata
assets/starter/           working HTML -> PPTX/PDF engine starter
references/               writing, literature journey, materials/reproduction, design, branding, QA
scripts/new_deck.mjs      scaffold a new deck project
scripts/audit_layout.mjs  Chromium layout audit
scripts/audit_outputs.py  PPTX/PDF/notes audit
showcase/                 the 45-slide example deck
```

## Tests

- `scripts/audit_layout.mjs` checks every rendered slide for a visible branded banner, logo presence, title overflow, white body, footer collisions, and off-canvas text.
- `scripts/audit_outputs.py` checks page counts, native editable text boxes, notes, and forbidden phrase counts across PPTX/PDF.
- The starter was smoke-tested end-to-end in an isolated directory; the showcase passes both audits.

## License and marks

Code and documentation are released under the [MIT License](LICENSE). University names, logos, and the example paper's figures are not covered by that license and remain the property of their respective institutions/authors. Replace the demo branding with your own institution's official assets.
