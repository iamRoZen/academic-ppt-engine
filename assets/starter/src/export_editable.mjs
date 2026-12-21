// Native paragraph-level editable PPTX export.
// Chromium renders only the visual layer (images, rules, fills, KaTeX). Every ordinary title,
// paragraph and label is rebuilt as one real PowerPoint text box per semantic block via PptxGenJS.
import { chromium } from 'playwright-core';
import { findChromium } from './browser.mjs';
import pptxgen from 'pptxgenjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import notes from './notes.mjs';
import { DECK_TITLE } from './config.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const arg = (name, def) => { const i = process.argv.indexOf('--' + name); return i >= 0 ? process.argv[i + 1] : def; };
const base = arg('base', 'deck-output');
const only = arg('only', '') ? new Set(arg('only', '').split(',').map(Number)) : null;
const TOTAL = Object.keys(notes).length;
const outDir = path.join(root, '_preview', 'editable_bg');
fs.mkdirSync(outDir, { recursive: true });
const executablePath = findChromium();
const browser = await chromium.launch({ executablePath, headless: true, args: ['--allow-file-access-from-files', '--disable-web-security', '--font-render-hinting=none'] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 });
const data = {};

for (let n = 1; n <= TOTAL; n++) {
  if (only && !only.has(n)) continue;
  const page = await ctx.newPage();
  await page.goto(pathToFileURL(path.join(root, 'dist', 'deck.html')).href + `?render=1&slide=${String(n).padStart(2, '0')}`, { waitUntil: 'load' });
  await page.evaluate(async () => { await window.__ready; await document.fonts.ready; });

  data[n] = await page.evaluate(() => {
    const slide = document.querySelector('.slide.active');
    const sr = slide.getBoundingClientRect();
    const FLEX = new Set(['flex', 'grid', 'inline-flex', 'inline-grid']);
    const colorHex = cs => {
      const m = cs.color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      return m ? [1, 2, 3].map(i => Number(m[i]).toString(16).padStart(2, '0')).join('').toUpperCase() : '12233D';
    };
    // A semantic block is a normal block box, a flex/grid item, or the banner title (whose inline
    // emphasis sits in a flex row but belongs to one editable paragraph).
    function boundaryOf(node) {
      let el = node.parentElement;
      if (!el) return null;
      const banner = el.closest('.banner-title');
      if (banner) return banner;
      while (el && el !== slide) {
        const cs = getComputedStyle(el), d = cs.display;
        if (FLEX.has(d)) return el;
        const p = el.parentElement, pd = p ? getComputedStyle(p).display : '';
        if (FLEX.has(pd)) return el;
        if (!d.startsWith('inline') || d === 'inline-block' || d === 'inline-table') return el;
        el = p;
      }
      return null;
    }
    const records = new Map(), order = [];
    function rec(el) {
      let r = records.get(el);
      if (!r) { r = { el, runs: [] }; records.set(el, r); order.push(r); }
      return r;
    }
    function styleOf(el) {
      const cs = getComputedStyle(el);
      const weight = cs.fontWeight === 'bold' ? 700 : parseInt(cs.fontWeight, 10) || 400;
      return {
        face: cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(), size: parseFloat(cs.fontSize), color: colorHex(cs),
        bold: weight >= 600, italic: cs.fontStyle === 'italic' || cs.fontStyle === 'oblique',
        spacing: (cs.letterSpacing && cs.letterSpacing !== 'normal') ? parseFloat(cs.letterSpacing) : 0,
        sup: el.tagName === 'SUP' || cs.verticalAlign === 'super', sub: el.tagName === 'SUB' || cs.verticalAlign === 'sub',
        underline: (cs.textDecorationLine || '').includes('underline'),
      };
    }
    // Walk text nodes and <br> in DOM order; assign each to its semantic block.
    const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let node, firstGlyph = new Map();
    while ((node = walker.nextNode())) {
      if (node.nodeType === 1 && node.tagName !== 'BR') continue;
      if (node.nodeType === 1) {
        const b = boundaryOf(node);
        if (b) rec(b).runs.push({ text: '\n', style: styleOf(node.parentElement || b) });
        continue;
      }
      if (!node.nodeValue || !node.nodeValue.trim()) continue;
      const el = node.parentElement;
      if (!el || el.closest('.katex') || el.closest('[data-visual-text]')) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
      const b = boundaryOf(node);
      if (!b) continue;
      const r = rec(b);
      // Collapse ordinary whitespace but keep explicit NBSP as a real, non-collapsible gap
      // between superscripts / inline labels in PowerPoint.
      let txt = node.nodeValue.replace(/[^\S\u00a0]+/g, ' ');
      // CSS margins on inline emphasis spans create visible word gaps; rich-text runs need real spaces.
      if (cs.display.startsWith('inline')) {
        const ml = parseFloat(cs.marginLeft) || 0, mr = parseFloat(cs.marginRight) || 0;
        if (ml > 0.5) txt = '\u00a0'.repeat(Math.max(1, Math.round(ml / (parseFloat(cs.fontSize) * 0.28)))) + txt;
        if (mr > 0.5) txt = txt + '\u00a0'.repeat(Math.max(1, Math.round(mr / (parseFloat(cs.fontSize) * 0.28))));
      }
      const link = el.closest('[data-slide-link]');
      r.runs.push({ text: txt, style: styleOf(el), ...(link ? { link: Number(link.dataset.slideLink) } : {}) });
      if (!firstGlyph.has(b)) {
        const raw = node.nodeValue, i = raw.search(/\S/);
        if (i >= 0) { const rg = document.createRange(); rg.setStart(node, i); rg.setEnd(node, i + 1); firstGlyph.set(b, rg.getBoundingClientRect()); }
      }
    }
    const out = [];
    for (const r of order) {
      const el = r.el;
      // A block that mixes ordinary prose with inline KaTeX stays in the visual layer as one unit.
      const hasMath = !!el.querySelector('.katex');
      if (hasMath && r.runs.some(x => x.text.trim())) { el.dataset.nativeSkip = '1'; continue; }
      // Normalize whitespace across run boundaries and trim paragraph edges.
      let runs = r.runs;
      for (let i = 1; i < runs.length; i++) {
        if (runs[i - 1].text.endsWith(' ') && runs[i].text.startsWith(' ')) runs[i].text = runs[i].text.slice(1);
      }
      while (runs.length && !runs[0].text.trim()) runs.shift();
      while (runs.length && !runs[runs.length - 1].text.trim()) runs.pop();
      if (runs.length) { runs[0].text = runs[0].text.replace(/^ +/, ''); runs[runs.length - 1].text = runs[runs.length - 1].text.replace(/ +$/, ''); }
      runs = runs.filter(x => x.text.length);
      if (!runs.some(x => x.text.trim())) continue;
      const cs = getComputedStyle(el), rect = el.getBoundingClientRect();
      const pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0;
      const bl = parseFloat(cs.borderLeftWidth) || 0, br = parseFloat(cs.borderRightWidth) || 0;
      const fg = firstGlyph.get(el);
      if (!fg) continue;
      const x = rect.left + bl + pl - sr.left, y = fg.top - sr.top;
      const w = Math.max(1, rect.width - bl - br - pl - pr);
      if (x < -2 || x > 1602 || y < -2 || y > 902 || w < 1) continue;
      const align = ['center', 'right', 'justify'].includes(cs.textAlign) ? cs.textAlign : 'left';
      const lineH = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
      const single = el.classList.contains('banner-title') || rect.height <= lineH * 1.55;
      // LibreOffice/PowerPoint font advances run slightly wider than Chromium. Single-line labels get
      // generous invisible slack so they never wrap; multi-line paragraphs get 2% breathing room.
      const fs = parseFloat(cs.fontSize);
      let slack = single ? Math.max(220, fs * 10) : (fs <= 19 ? Math.max(100, rect.width * 0.14) : Math.max(8, rect.width * 0.02));
      if (align === 'left') slack = Math.min(slack, Math.max(0, 1592 - x - w));
      let xx = x, ww = w;
      if (align === 'left') ww += slack;
      else if (align === 'center') { xx -= slack / 2; ww += slack; }
      else { xx -= slack; ww += slack; }
      out.push({ x: xx, y, w: ww, h: rect.height, align, lineSpacing: Math.round(lineH * 0.6 * 100) / 100, runs });
    }
    return out;
  });

  // Remove ordinary text glyphs; blocks with mixed inline math keep their raster text.
  await page.evaluate(() => {
    const slide = document.querySelector('.slide.active');
    const FLEX = new Set(['flex', 'grid', 'inline-flex', 'inline-grid']);
    function boundaryOf(node) {
      let el = node.parentElement;
      if (!el) return null;
      const banner = el.closest('.banner-title'); if (banner) return banner;
      while (el && el !== slide) {
        const cs = getComputedStyle(el), d = cs.display;
        if (FLEX.has(d)) return el;
        const p = el.parentElement, pd = p ? getComputedStyle(p).display : '';
        if (FLEX.has(pd)) return el;
        if (!d.startsWith('inline') || d === 'inline-block' || d === 'inline-table') return el;
        el = p;
      }
      return null;
    }
    const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
    const parents = new Set(); let node;
    while ((node = walker.nextNode())) {
      if (!node.nodeValue || !node.nodeValue.trim()) continue;
      const el = node.parentElement; if (!el || el.closest('.katex') || el.closest('[data-visual-text]')) continue;
      const b = boundaryOf(node); if (!b || b.dataset.nativeSkip === '1') continue;
      parents.add(el);
    }
    for (const el of parents) { el.style.setProperty('color', 'transparent', 'important'); el.style.setProperty('-webkit-text-fill-color', 'transparent', 'important'); }
  });
  const el = await page.$('.slide.active');
  await el.screenshot({ path: path.join(outDir, `s${String(n).padStart(2, '0')}.png`) });
  console.log(`[${String(n).padStart(2, '0')}] semantic native text blocks: ${data[n].length}`);
  await page.close();
}
await browser.close();
fs.writeFileSync(path.join(outDir, 'paragraph_boxes.json'), JSON.stringify(data));

if (!only) {
  const pptx = new pptxgen();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.title = DECK_TITLE;
  pptx.subject = 'Academic deck built with the self-built HTML → PPTX engine';
  pptx.author = 'Presenter';
  pptx.company = '';
  pptx.lang = 'zh-CN';
  pptx.theme = { headFontFace: 'Microsoft YaHei', bodyFontFace: 'Microsoft YaHei', lang: 'zh-CN' };
  pptx.defineLayout({ name: 'CUSTOM_16x9', width: 13.333, height: 7.5 });
  pptx.layout = 'CUSTOM_16x9';
  pptx.revision = '1';
  let boxes = 0;
  for (let n = 1; n <= TOTAL; n++) {
    const s = pptx.addSlide();
    s.background = { color: 'FFFFFF' };
    s.addImage({ path: path.join(outDir, `s${String(n).padStart(2, '0')}.png`), x: 0, y: 0, w: 13.333, h: 7.5, altText: `视觉底层：图、线、底色与公式（P${n}）` });
    for (const b of data[n]) {
      const x = b.x / 120, y = b.y / 120, w = b.w / 120 + 0.025, h = b.h / 120 + 0.10;
      const runs = [];
      for (const r of b.runs) {
        if (r.text === '\n') { if (runs.length) runs[runs.length - 1].options.breakLine = true; continue; }
        runs.push({
          text: r.text,
          options: {
            fontFace: r.style.face, fontSize: Math.round(r.style.size * 0.6 * 100) / 100, color: r.style.color,
            bold: r.style.bold, italic: r.style.italic, underline: r.style.underline ? { color: r.style.color } : undefined,
            charSpacing: r.style.spacing ? Math.round(r.style.spacing * 0.6 * 100) / 100 : undefined,
            superscript: r.style.sup || undefined, subscript: r.style.sub || undefined,
          },
        });
      }
      const first = b.runs[0].style;
      s.addText(runs, {
        x, y, w, h, fontFace: first.face, fontSize: Math.round(first.size * 0.6 * 100) / 100, color: first.color,
        margin: 0, fit: 'none', wrap: true, valign: 'top', align: b.align, isTextBox: true,
        lineSpacing: b.lineSpacing, paraSpaceAfter: 0, paraSpaceBefore: 0,
      });
      // Internal navigation: keep the visible text styled like the editorial rail (no browser-blue
      // underline). A transparent, borderless click target above the text carries the slide jump.
      const linkTarget = b.runs.find(r => r.link)?.link;
      if (linkTarget) {
        s.addShape(pptx.ShapeType.rect, {
          x, y, w, h, fill: { color: 'FFFFFF', transparency: 100 }, line: { color: 'FFFFFF', transparency: 100 },
          hyperlink: { slide: linkTarget, tooltip: `跳转到第 ${linkTarget} 页` },
        });
      }
      boxes++;
    }
    if (notes[n]) s.addNotes(notes[n]);
  }
  const out = path.join(root, base + '.pptx');
  await pptx.writeFile({ fileName: out });
  console.log('Editable PPTX written', out, fs.statSync(out).size, 'semantic text boxes', boxes);
}
