// Render self-built HTML deck → 2× PNG slides (3200 × 1800).
// Usage: node src/render.mjs [--only 1,2,3] [--out _preview/png] [--scale 2]
import { chromium } from 'playwright-core';
import { findChromium } from './browser.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
function arg(name, def) {
  const i = args.indexOf('--' + name);
  return i >= 0 ? args[i + 1] : def;
}
const scale = Number(arg('scale', '2'));
const outDir = path.resolve(root, arg('out', '_preview/png'));
fs.mkdirSync(outDir, { recursive: true });
const html = fs.readFileSync(path.join(root, 'dist', 'deck.html'), 'utf8');
const ids = [...html.matchAll(/<section class="slide [^"]*" id="s(\d+)"/g)].map(m => Number(m[1]));
let only = null;
if (arg('only', null)) only = new Set(arg('only', '').split(',').map(Number));
const todo = only ? ids.filter(n => only.has(n)) : ids;

const executablePath = findChromium();
const browser = await chromium.launch({ executablePath, headless: true, args: ['--allow-file-access-from-files', '--disable-web-security', '--font-render-hinting=none'] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: scale });
for (const n of todo) {
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const url = pathToFileURL(path.join(root, 'dist', 'deck.html')).href + `?render=1&slide=${String(n).padStart(2, '0')}`;
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(async () => { await window.__ready; await document.fonts.ready; });
  const el = await page.$('.slide.active');
  const file = path.join(outDir, `s${String(n).padStart(2, '0')}.png`);
  await el.screenshot({ path: file });
  const overflow = await page.evaluate(() => {
    const s = document.querySelector('.slide.active');
    const r = s.getBoundingClientRect();
    const bad = [];
    for (const el of s.querySelectorAll('*')) {
      const b = el.getBoundingClientRect();
      if (b.width === 0 || b.height === 0) continue;
      const cs = getComputedStyle(el);
      if (cs.position === 'absolute' && cs.overflow === 'visible') {
        // only inspect text-bearing leaf-ish items
      }
      if (el.scrollWidth > el.clientWidth + 2 && cs.overflow === 'visible' && el.clientWidth > 0) {
        bad.push({ tag: el.tagName, cls: el.className && el.className.toString().slice(0, 40), txt: (el.innerText || '').slice(0, 32), sw: el.scrollWidth, cw: el.clientWidth });
      }
      if (b.right > r.right + 1.5 || b.bottom > r.bottom + 1.5 || b.left < r.left - 1.5 || b.top < r.top - 1.5) {
        if (el.tagName !== 'svg' && !(el.closest('svg'))) bad.push({ tag: el.tagName, cls: (el.className && el.className.toString().slice(0, 40)) || '', txt: (el.innerText || '').slice(0, 30), edge: [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)] });
      }
    }
    return bad;
  });
  console.log(`[${String(n).padStart(2, '0')}] ${file}${errors.length ? '  JS_ERR=' + errors.join('|') : ''}${overflow.length ? '\n  OVERFLOW: ' + JSON.stringify(overflow.slice(0, 6)) : ''}`);
  await page.close();
}
await browser.close();
