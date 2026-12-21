#!/usr/bin/env node
// Quality gate for the v2 design grammar. Run from a scaffolded deck project:
//   node tools/audit_design.mjs .
// It audits the rendered DOM, not the author's intentions: outline rail, box/card overuse,
// repeated equal-width three-column scaffolds, archetype runs, tiny type and text density.
import { chromium } from 'playwright-core';
import { findChromium } from '../src/browser.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(process.argv[2] || '.');
const html = fs.readFileSync(path.join(root, 'dist', 'deck.html'), 'utf8');
const ids = [...html.matchAll(/<section class="slide [^"]*" id="s(\d+)"/g)].map(m => Number(m[1]));
if (!ids.length) { console.error('No slides found; run npm run build first.'); process.exit(1); }
const browser = await chromium.launch({ executablePath: findChromium(), headless: true, args: ['--allow-file-access-from-files', '--disable-web-security', '--font-render-hinting=none'] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
const rows = [];
for (const n of ids) {
  const page = await ctx.newPage();
  await page.goto(pathToFileURL(path.join(root, 'dist', 'deck.html')).href + `?render=1&slide=${String(n).padStart(2, '0')}`, { waitUntil: 'load' });
  await page.evaluate(async () => { await window.__ready; await document.fonts.ready; });
  rows.push(await page.evaluate(() => {
    const slide = document.querySelector('.slide.active');
    const excluded = el => !!el.closest('.chapter-rail,.foot,.template-banner,.fig-overlay,svg,table,.katex');
    const cards = [], ruleBoxes = [], triples = [], tiny = [], emphasisIssues = [];
    for (const el of slide.querySelectorAll('*')) {
      if (excluded(el)) continue;
      const cs = getComputedStyle(el), r = el.getBoundingClientRect();
      if (cs.display === 'none' || cs.visibility === 'hidden' || r.width < 2 || r.height < 2) continue;
      const sides = ['Top', 'Right', 'Bottom', 'Left'].map(k => parseFloat(cs['border' + k + 'Width']) || 0);
      const anyBorder = sides.some(x => x > 0.4);
      const allBorder = sides.every(x => x > 0.4);
      const radius = parseFloat(cs.borderTopLeftRadius) || 0;
      const shadow = cs.boxShadow && cs.boxShadow !== 'none';
      const bg = cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'rgb(255, 255, 255)';
      const area = r.width * r.height;
      // A card-like object: a visible panel with rounding/shadow or a filled bordered container.
      if (area > 3500 && area < 1100000 && (shadow || radius > 1.2 || (anyBorder && bg))) cards.push({ cls: String(el.className || el.tagName).slice(0, 60), tag: el.tagName });
      // A rule-box: a sizeable block using a border on only one or two sides as its main device.
      if (area > 5000 && anyBorder && !allBorder && !shadow) ruleBoxes.push({ cls: String(el.className || el.tagName).slice(0, 60), sides });
      const d = cs.display;
      if ((d === 'grid' || d === 'flex') && el.children.length === 3) {
        const kids = [...el.children].filter(k => k.getBoundingClientRect().width > 0);
        if (kids.length === 3) {
          const ws = kids.map(k => k.getBoundingClientRect().width);
          const equal = Math.max(...ws) - Math.min(...ws) < 14 && Math.min(...ws) > 160;
          if (equal && !el.closest('.annotated-figure')) triples.push({ cls: String(el.className || el.tagName).slice(0, 60), widths: ws.map(Math.round) });
        }
      }
      if (el.closest('sup,sub')) continue; // superscript affiliation / exponent markers are not body copy
      const txt = [...el.childNodes].filter(x => x.nodeType === 3 && x.nodeValue.trim()).map(x => x.nodeValue.trim()).join('');
      if (txt.length > 1 && (cs.color !== 'rgba(0, 0, 0, 0)') && parseFloat(cs.fontSize) < 15.5) tiny.push({ txt: txt.slice(0, 24), px: parseFloat(cs.fontSize) });
    }
    const clone = slide.cloneNode(true);
    clone.querySelectorAll('.chapter-rail,.foot,.template-banner,.fig-overlay,.katex-mathml').forEach(e => e.remove());
    const chars = clone.textContent.replace(/\s+/g, '').length;
    for (const el of slide.querySelectorAll('b,strong')) {
      if (excluded(el)) continue;
      const cs = getComputedStyle(el), r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1 || cs.visibility === 'hidden') continue;
      // v2.1: inline emphasis must be chromatic (the template's vermilion), not ink bold alone.
      if (cs.color !== 'rgb(180, 35, 24)') emphasisIssues.push({ text: el.textContent.trim().slice(0, 30), color: cs.color });
    }
    return {
      n: Number(slide.dataset.n), archetype: slide.dataset.archetype || 'prose', chars,
      rail: !!slide.querySelector('.chapter-rail'), cards: cards.length, cardExamples: cards.slice(0, 3),
      ruleBoxes: ruleBoxes.length, triples: triples.length, tiny: tiny.slice(0, 6),
      annotated: !!slide.querySelector('.annotated-figure'), marks: slide.querySelectorAll('.fig-mark').length,
      emphasisIssues,
    };
  }));
  await page.close();
}
await browser.close();
let failed = 0;
const fail = msg => { failed++; console.log('FAIL', msg); };
const warn = msg => console.log('WARN', msg);
const runs = []; let run = 1;
for (let i = 1; i <= rows.length; i++) {
  if (i < rows.length && rows[i].archetype === rows[i - 1].archetype) run++;
  else { runs.push({ start: i - run + 1, end: i, archetype: rows[i - 1].archetype, len: run }); run = 1; }
}
const counts = {}; rows.forEach(r => counts[r.archetype] = (counts[r.archetype] || 0) + 1);
const tripleSlides = rows.filter(r => r.triples > 0).length;
for (const r of rows) {
  const flags = [];
  const isCover = r.archetype === 'cover';
  if (!isCover && !r.rail) flags.push('missing outline rail');
  if (isCover && r.rail) flags.push('cover must not contain an outline rail');
  if (r.cards) flags.push(`${r.cards} card-like panel(s)`);
      if (r.tiny.length) flags.push(`${r.tiny.length} tiny text sample(s): ${r.tiny.map(x => `${x.px}px ${x.txt}`).join(' | ')}`);
      if (r.emphasisIssues.length) flags.push(`${r.emphasisIssues.length} non-red bold emphasis`);
  if (r.chars > 1150 && !['abstract-verbatim', 'reference', 'appendix-table'].includes(r.archetype)) flags.push(`dense text: ${r.chars} non-space chars`);
  console.log(`P${String(r.n).padStart(2, '0')} [${r.archetype.padEnd(18)}] chars=${String(r.chars).padStart(4)} cards=${r.cards} ruleBoxes=${r.ruleBoxes} triple=${r.triples}${r.annotated ? ` marks=${r.marks}` : ''}${flags.length ? '  <-- ' + flags.join('; ') : ''}`);
  if (!isCover && !r.rail) fail(`P${r.n}: chapter rail missing`);
  if (isCover && r.rail) fail(`P${r.n}: cover must not contain a chapter rail`);
  if (r.cards) fail(`P${r.n}: ${r.cards} card-like panel(s): ${JSON.stringify(r.cardExamples)}`);
  if (r.tiny.length) fail(`P${r.n}: body text below 15.5px: ${JSON.stringify(r.tiny)}`);
  if (r.emphasisIssues.length) fail(`P${r.n}: bold emphasis is not vermilion red: ${JSON.stringify(r.emphasisIssues)}`);
  if (r.chars > 1450 && !['abstract-verbatim', 'reference', 'appendix-table'].includes(r.archetype)) fail(`P${r.n}: text volume ${r.chars} exceeds hard budget`);
  else if (r.chars > 1150 && !['abstract-verbatim', 'reference', 'appendix-table'].includes(r.archetype)) warn(`P${r.n}: dense text ${r.chars}; split or cut rather than shrinking type`);
}
for (const g of runs) if (g.len >= 5) fail(`slides ${g.start}-${g.end}: ${g.len} consecutive pages use '${g.archetype}'`);
else if (g.len >= 3) warn(`slides ${g.start}-${g.end}: ${g.len} consecutive pages use '${g.archetype}'`);
const maxShare = Math.max(...Object.values(counts)) / rows.length;
if (maxShare > 0.6) fail(`one archetype occupies ${(maxShare * 100).toFixed(0)}% of the deck`);
if (tripleSlides > Math.max(1, Math.ceil(rows.length * 0.4))) fail(`equal-width three-column scaffolds on ${tripleSlides}/${rows.length} slides`);
const totalCards = rows.reduce((a, r) => a + r.cards, 0);
const totalRules = rows.reduce((a, r) => a + r.ruleBoxes, 0);
console.log(`Archetypes: ${JSON.stringify(counts)}; longest run: ${Math.max(...runs.map(g => g.len))}; three-column slides: ${tripleSlides}/${rows.length}; rule-boxes total: ${totalRules}; cards total: ${totalCards}`);
if (failed) { console.error(`DESIGN AUDIT FAILED: ${failed} finding(s)`); process.exit(1); }
console.log(`DESIGN AUDIT PASSED: ${rows.length} slides`);
