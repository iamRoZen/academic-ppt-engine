// Export final deliverables: vector PDF (Chromium print) + PPTX (PptxGenJS, 3200×1800 slide renders + speaker notes).
import { chromium } from 'playwright-core';
import { findChromium } from './browser.mjs';
import pptxgen from 'pptxgenjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import notes from './notes.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const arg = (name, def) => { const i = process.argv.indexOf('--' + name); return i >= 0 ? process.argv[i + 1] : def; };
const mode = arg('mode', 'pdf');
const base = arg('base', 'deck-output');
const TOTAL = Object.keys(notes).length;
const pngDir = path.join(root, '_preview', 'png');
const executablePath = findChromium();

if (mode === 'all' || mode === 'pdf') {
  const browser = await chromium.launch({ executablePath, headless: true, args: ['--allow-file-access-from-files', '--disable-web-security'] });
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(pathToFileURL(path.join(root, 'dist', 'deck_print.html')).href, { waitUntil: 'load' });
  await page.evaluate(async () => {
    await Promise.all([...document.images].map(i => i.complete ? Promise.resolve() : new Promise(r => { i.onload = i.onerror = r; })));
    await document.fonts.ready;
  });
  await page.waitForTimeout(300);
  // wide 16.667in × 9.375in = 1600×900 CSS px at 96 dpi, vector text & formulas
  const pdfPath = path.join(root, base + '.pdf');
  await page.pdf({ path: pdfPath, width: '16.6667in', height: '9.375in', printBackground: true, preferCSSPageSize: false, margin: { top: 0, right: 0, bottom: 0, left: 0 }, scale: 1 });
  console.log('PDF written', pdfPath, fs.statSync(pdfPath).size);
  await browser.close();
}

// Legacy image-only branch. Disabled for final delivery; use export_editable.mjs for native editable text.
if (mode === 'legacy-raster-pptx') {
  const pptx = new pptxgen();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.title = '学术汇报｜论文分析 / 研究进展';
  pptx.subject = 'Academic deck built with the self-built HTML → PPTX engine';
  pptx.author = 'Presenter';
  pptx.company = '';
  pptx.lang = 'zh-CN';
  pptx.theme = { headFontFace: 'Microsoft YaHei', bodyFontFace: 'Microsoft YaHei', lang: 'zh-CN' };
  pptx.defineLayout({ name: 'CUSTOM_16x9', width: 13.333, height: 7.5 });
  pptx.layout = 'CUSTOM_16x9';
  pptx.revision = '1';
  for (let n = 1; n <= TOTAL; n++) {
    const s = pptx.addSlide();
    s.background = { color: 'FFFFFF' };
    const png = path.join(pngDir, `s${String(n).padStart(2, '0')}.png`);
    if (!fs.existsSync(png)) throw new Error('Missing render ' + png);
    s.addImage({ path: png, x: 0, y: 0, w: 13.333, h: 7.5 });
    if (notes[n]) s.addNotes(notes[n]);
  }
  const pptxPath = path.join(root, base + '.pptx');
  await pptx.writeFile({ fileName: pptxPath });
  console.log('PPTX written', pptxPath, fs.statSync(pptxPath).size);
}

if (mode === 'all' || mode === 'notes') {
  const lines = ['# 讲稿｜学术汇报', '', '> 配套：[' + base + '.pptx](<' + base + '.pptx>)｜[' + base + '.pdf](<' + base + '.pdf>)', `> 共 ${TOTAL} 页；每页备注已同步写入 PPTX。`, ''];
  for (let n = 1; n <= TOTAL; n++) { lines.push(`## P${String(n).padStart(2, '0')}\n\n${notes[n] || ''}\n`); }
  fs.writeFileSync(path.join(root, '讲稿.md'), lines.join('\n'), 'utf8');
  console.log('notes written');
}
