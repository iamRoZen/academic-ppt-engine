#!/usr/bin/env node
// Validate the structured handoff between paper reading and deck production.
// Usage: node tools/audit_handoff.mjs [projectRoot] [--handoff dossier/handoff.json] [--strict]
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] || '.');
const hi = process.argv.indexOf('--handoff');
const handoffPath = path.resolve(root, hi >= 0 ? process.argv[hi + 1] : 'handoff.json');
const strict = process.argv.includes('--strict');
const errors = [], warnings = [];
const err = m => errors.push(m), warn = m => warnings.push(m);
const nonempty = v => typeof v === 'string' ? v.trim().length > 0 : Array.isArray(v) ? v.length > 0 : v != null;
let h;
try { h = JSON.parse(fs.readFileSync(handoffPath, 'utf8')); } catch (e) { console.error(`HANDOFF AUDIT FAILED: cannot read ${handoffPath}: ${e.message}`); process.exit(1); }
const p = h.paper || {};
if (h.schema_version !== '1.0') err('schema_version must be "1.0"');
for (const k of ['title', 'authors', 'affiliations', 'journal', 'abstract', 'sections', 'figures', 'terms', 'materials']) if (!nonempty(p[k])) err(`paper.${k} is required`);
if (p.title && (!nonempty(p.title.original) || !nonempty(p.title.lang))) err('paper.title requires original + lang');

const affIds = new Set((p.affiliations || []).map(a => a.id));
const seenAuthors = new Set();
for (const [i, a] of (p.authors || []).entries()) {
  if (!Number.isInteger(a.order) || a.order < 1) err(`authors[${i}].order must be a positive integer`);
  if (seenAuthors.has(a.order)) err(`authors[${i}].order duplicates ${a.order}`); seenAuthors.add(a.order);
  if (!nonempty(a.name)) err(`authors[${i}].name missing`);
  if (!Array.isArray(a.roles) || !a.roles.length) warn(`authors[${i}] ${a.name}: no verified contribution role`);
  for (const id of a.affiliations || []) if (!affIds.has(id)) err(`authors[${i}] ${a.name}: unknown affiliation ${id}`);
  if (!Array.isArray(a.affiliations) || !a.affiliations.length) err(`authors[${i}] ${a.name}: affiliations required`);
}
if (p.authors?.length && !p.authors.some(a => a.corresponding)) warn('no corresponding author marked');
const teamInChina = (p.authors || []).some(a => (a.affiliations || []).some(id => /China|中国|医学院|大学.*附属|医院|Shanghai|Beijing|Sichuan|Zhejiang/i.test((p.affiliations || []).find(x => x.id === id)?.country + ' ' + (p.affiliations || []).find(x => x.id === id)?.name || '')));
if (teamInChina && !(p.authors || []).some(a => nonempty(a.name_zh))) warn('Chinese-team study: no verified Chinese names (name_zh) in handoff');
if (p.journal) for (const k of ['name', 'year', 'identifier', 'version', 'article_type']) if (!nonempty(p.journal[k])) err(`journal.${k} required`);
if (p.journal && p.journal.version === 'preprint') warn('preprint: keep version / peer-review status visible on the first content slide');
if (!nonempty(p.abstract?.verbatim_paragraphs)) err('abstract.verbatim_paragraphs required');
if (!nonempty(p.abstract?.translation_paragraphs)) warn('abstract translation missing; default literature deck needs original + translation unless user opts out');
if (!nonempty(p.abstract?.source_locator)) err('abstract.source_locator required');

const secIds = new Set(); let lastSec = 0;
for (const [i, s] of (p.sections || []).entries()) {
  if (!nonempty(s.id) || secIds.has(s.id)) err(`sections[${i}] missing/duplicate id`); secIds.add(s.id);
  if (!Number.isInteger(s.order) || s.order <= lastSec) err(`sections[${i}] order must increase strictly`); lastSec = s.order || lastSec;
  if (!nonempty(s.title_original) || !nonempty(s.source_locator)) err(`sections[${i}] needs title_original + source_locator`);
  if (!(s.level >= 1)) err(`sections[${i}] needs level >= 1`);
}
const figIds = new Set(); let lastFig = 0;
for (const [i, f] of (p.figures || []).entries()) {
  if (!nonempty(f.id) || figIds.has(f.id)) err(`figures[${i}] missing/duplicate id`); figIds.add(f.id);
  if (!Number.isInteger(f.order) || f.order <= lastFig) err(`figures[${i}] order must follow first-citation order`); lastFig = f.order || lastFig;
  if (!secIds.has(f.section_id)) err(`figures[${i}] ${f.id}: unknown section_id ${f.section_id}`);
  if (!nonempty(f.asset)) err(`figures[${i}] ${f.id}: asset required`);
  else if (!fs.existsSync(path.resolve(root, f.asset))) err(`figures[${i}] ${f.id}: asset not found: ${f.asset}`);
  for (const k of ['id', 'source_locator', 'original_caption']) if (!nonempty(f[k])) err(`figures[${i}] ${f.id}: ${k} required`);
  for (const k of ['question', 'why', 'method', 'measure']) if (!nonempty(f.experiment?.[k])) err(`figures[${i}] ${f.id}: experiment.${k} required`);
  if (!nonempty(f.observations)) err(`figures[${i}] ${f.id}: observations required`);
  for (const [j, an] of (f.annotations || []).entries()) {
    if (an.n == null || !an.meaning) err(`figures[${i}] annotation[${j}] needs n + meaning`);
    if (!(an.x >= 0 && an.x <= 100 && an.y >= 0 && an.y <= 100)) err(`figures[${i}] annotation[${j}] x/y must be 0–100 percentages`);
  }
  for (const [j, panel] of (f.panels || []).entries()) if (panel.asset && !fs.existsSync(path.resolve(root, panel.asset))) err(`figures[${i}] panel[${j}] asset missing: ${panel.asset}`);
}
if (!figIds.size) warn('no figures/tables mapped; a full paper reading deck normally needs at least one');
for (const [i, t] of (p.terms || []).entries()) {
  for (const k of ['term', 'definition', 'first_seen']) if (!nonempty(t[k])) err(`terms[${i}].${k} required`);
  if (!nonempty(t.explain_at)) err(`terms[${i}] ${t.term}: explain_at required (inline at first need; glossary pages are optional)`);
}
for (const kind of ['related', 'used']) if (!Array.isArray(p.materials?.[kind])) err(`materials.${kind} must be an array`);
for (const [i, m] of (p.materials?.related || []).entries()) {
  if (!nonempty(m.name) || !nonempty(m.relation) || !nonempty(m.what_it_adds)) err(`materials.related[${i}] needs name, relation, what_it_adds`);
  if (!nonempty(m.read_status)) err(`materials.related[${i}] missing read_status`);
  if (['metadata_only', 'not_accessible'].includes(m.read_status)) warn(`related material not read beyond metadata: ${m.name}; do not present it as explanatory evidence`);
}
for (const [i, m] of (p.materials?.used || []).entries()) if (!nonempty(m.name) || !nonempty(m.use) || !nonempty(m.availability)) err(`materials.used[${i}] needs name, use, availability`);
if (!(p.literature_context || []).length) warn('literature_context empty: fine for a protocol/methods deck, incomplete for a journal-club literature report');
for (const [i, l] of (p.literature_context || []).entries()) if (!nonempty(l.citation) || !nonempty(l.what_was_read) || !nonempty(l.connection)) err(`literature_context[${i}] needs citation, what_was_read, connection`);

console.log(`Handoff: ${handoffPath}`);
console.log(`Authors ${p.authors?.length || 0}; affiliations ${p.affiliations?.length || 0}; sections ${p.sections?.length || 0}; figures ${p.figures?.length || 0}; terms ${p.terms?.length || 0}; related materials ${p.materials?.related?.length || 0}; used materials ${p.materials?.used?.length || 0}`);
for (const w of warnings) console.log('WARN', w);
for (const e of errors) console.log('ERROR', e);
if (errors.length || (strict && warnings.length)) { console.error(`HANDOFF AUDIT FAILED: ${errors.length} error(s), ${warnings.length} warning(s)`); process.exit(1); }
console.log(`HANDOFF AUDIT PASSED with ${warnings.length} warning(s)`);
