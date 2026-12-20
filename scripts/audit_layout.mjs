#!/usr/bin/env node
// Usage (from a scaffolded deck project): node tools/audit_layout.mjs [projectRoot]
// Requires the project's node_modules (playwright-core). Exit code 1 on any layout finding.
import { chromium } from 'playwright-core';
import { findChromium } from '../src/browser.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(process.argv[2] || '.');
const exe = findChromium();
const html = fs.readFileSync(path.join(root, 'dist', 'deck.html'), 'utf8');
const ids = [...html.matchAll(/<section class="slide [^"]*" id="s(\d+)"/g)].map(m => Number(m[1]));
if (!ids.length) { console.error('No slides found in dist/deck.html; run npm run build first.'); process.exit(1); }
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--allow-file-access-from-files', '--disable-web-security', '--font-render-hinting=none'] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
let failed = 0;
for (const n of ids) {
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(pathToFileURL(path.join(root, 'dist', 'deck.html')).href + `?render=1&slide=${String(n).padStart(2, '0')}`, { waitUntil: 'load' });
  await page.evaluate(async () => { await window.__ready; await document.fonts.ready; });
  const bad = await page.evaluate(() => {
    const s = document.querySelector('.slide.active');
    const sr = s.getBoundingClientRect();
    const out = [];
    const banner = s.querySelector('.template-banner');
    if (!banner) out.push(['NO_BANNER', 'every slide needs the branded top banner']);
    else {
      if (getComputedStyle(banner).backgroundColor === 'rgba(0, 0, 0, 0)') out.push(['BANNER_TRANSPARENT', 'set bannerColor in src/config.mjs']);
      if (!banner.querySelector('img')) out.push(['NO_LOGO', 'banner needs at least one school logo']);
      const bt = banner.querySelector('.banner-title');
      if (bt && bt.scrollWidth > bt.clientWidth + 1) out.push(['TITLE_OVERFLOW', bt.innerText.slice(0, 60), bt.scrollWidth, bt.clientWidth]);
    }
    if (getComputedStyle(s).backgroundColor !== 'rgb(255, 255, 255)') out.push(['NOT_WHITE_BODY', getComputedStyle(s).backgroundColor]);
    const foot = s.querySelector('.foot');
    if (!foot) out.push(['NO_FOOTER', 'use slide() helper or add .foot']);
    else {
      const fr = foot.getBoundingClientRect();
      for (const el of s.querySelectorAll('*')) {
        if (el === foot || foot.contains(el) || el.contains(foot) || el.closest('svg') || el.closest('.katex') || el.closest('.template-banner')) continue;
        if (![...el.childNodes].some(t => t.nodeType === 3 && t.nodeValue.trim())) continue;
        const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
        const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
        const ix = Math.max(0, Math.min(r.right, fr.right) - Math.max(r.left, fr.left));
        const iy = Math.max(0, Math.min(r.bottom, fr.bottom) - Math.max(r.top, fr.top));
        if (ix * iy > 6) out.push(['FOOTER_OVERLAP', el.tagName + '.' + el.className, (el.innerText || '').slice(0, 55), Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom), Math.round(fr.top)]);
        if (r.bottom > sr.bottom - 3) out.push(['BOTTOM_EDGE', el.tagName + '.' + el.className, (el.innerText || '').slice(0, 50), Math.round(r.bottom)]);
      }
    }
    for (const el of s.querySelectorAll('*')) {
      if (el.closest('svg') || el.closest('.template-banner')) continue;
      const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
      if (r.right > sr.right + 1.5 || r.left < sr.left - 1.5 || r.bottom > sr.bottom + 1.5 || r.top < sr.top - 1.5) {
        if (el.closest('.katex')) continue;
        out.push(['OUT_OF_SLIDE', el.tagName + '.' + el.className, (el.innerText || '').slice(0, 40), [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]]);
      }
    }
    return out;
  });
  if (errors.length) { failed++; console.log('s' + String(n).padStart(2, '0'), 'JS_ERROR', errors.join(' | ')); }
  if (bad.length) { failed++; console.log('s' + String(n).padStart(2, '0'), JSON.stringify(bad.slice(0, 12))); }
  await page.close();
}
await browser.close();
if (failed) { console.error(`LAYOUT AUDIT FAILED: ${failed} slide(s)`); process.exit(1); }
console.log(`LAYOUT AUDIT PASSED: ${ids.length} slides, no footer overlap / off-slide text / missing banner`);
