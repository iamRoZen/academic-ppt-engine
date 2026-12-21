#!/usr/bin/env node
// v2.1 browser regression: continuous reading, cover without outline, one global sticky rail,
// active chapter follows scroll, collapsed state + jump + keyboard, and independent long-TOC
// auto-centering clamped at bottom. Static render mode remains single-card.
import { chromium } from 'playwright-core';
import { findChromium } from '../src/browser.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(process.argv[2] || '.');
const html = path.join(root, 'dist', 'deck.html');
if (!fs.existsSync(html)) { console.error('dist/deck.html missing; run npm run build'); process.exit(1); }
const browser = await chromium.launch({ executablePath: findChromium(), headless: true, args: ['--allow-file-access-from-files', '--disable-web-security'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) errors.push(msg); };
const waitActive = async (n, timeout = 5000) => {
  try { await page.waitForFunction(n => document.body.dataset.activeSlide === String(n), n, { timeout }); return true; }
  catch { return false; }
};
try {
  await page.goto(pathToFileURL(html).href, { waitUntil: 'load' });
  await page.waitForTimeout(550);
  const snapshot = () => page.evaluate(() => {
    const rail = document.getElementById('outline-global');
    const scroller = rail.querySelector('.outline-scroll');
    const sr = scroller.getBoundingClientRect(), lr = rail.querySelector('.outline-link.is-active')?.getBoundingClientRect();
    const slides = [...document.querySelectorAll('.slide')];
    const active = document.querySelector('.slide.is-reading-current');
    const ar = active?.getBoundingClientRect();
    return {
      total: slides.length, allVisible: slides.filter(s => getComputedStyle(s).display !== 'none').length,
      active: document.body.dataset.activeSlide, hash: location.hash, title: document.title,
      coverRailInDom: !!document.querySelector('#s01 > .chapter-rail'), interiorRails: document.querySelectorAll('.slide > .chapter-rail').length,
      railDisplay: getComputedStyle(rail).display, railVisibility: getComputedStyle(rail).visibility, railOpacity: Number(getComputedStyle(rail).opacity),
      railPosition: getComputedStyle(rail).position, coverClass: document.body.classList.contains('is-cover-active'),
      activeLinks: [...rail.querySelectorAll('.outline-link.is-active')].map(a => a.textContent.trim()),
      chapters: [...rail.querySelectorAll('.outline-chapter')].map(li => ({ id: li.dataset.chapter, current: li.classList.contains('is-current'), collapsed: li.classList.contains('is-collapsed'), expanded: li.querySelector('.outline-toggle').getAttribute('aria-expanded') })),
      scroller: { top: scroller.scrollTop, max: Math.max(0, scroller.scrollHeight - scroller.clientHeight), client: scroller.clientHeight, scrollHeight: scroller.scrollHeight, activeCenterDelta: lr ? (lr.top + lr.bottom) / 2 - (sr.top + sr.bottom) / 2 : null },
      slideCenterDelta: ar ? (ar.top + ar.bottom) / 2 - innerHeight / 2 : null,
    };
  });
  let st = await snapshot();
  check(st.total >= 3 && st.allVisible === st.total, `continuous reading keeps all ${st.total} cards in document flow`);
  check(st.active === '1' && st.hash === '#1', 'initial active card is the cover');
  check(!st.coverRailInDom, 'cover contains no chapter rail in the DOM');
  check(st.interiorRails === st.total - 1, 'interior cards keep static rail snapshots for PNG/PDF/PPTX');
  check(st.coverClass && st.railVisibility === 'hidden' && st.railOpacity < 0.05, 'global outline is hidden while the cover is active');
  check(st.railPosition === 'sticky' && st.railDisplay === 'flex', 'one global outline is a sticky flex rail');

  const target2 = await page.evaluate(() => {
    const a = document.querySelector('#outline-global .outline-link[data-slide-link="2"]');
    return { text: a.textContent.trim(), chapter: a.closest('.outline-chapter').dataset.chapter };
  });
  await page.keyboard.press('ArrowRight');
  check(await waitActive(2), 'ArrowRight advances from cover to P2');
  await page.waitForTimeout(700);
  st = await snapshot();
  check(st.railVisibility === 'visible' && st.railOpacity > 0.95, 'outline appears after leaving the cover');
  check(st.chapters.find(c => c.current)?.id === target2.chapter && st.activeLinks.includes(target2.text), 'outline follows scroll and highlights current chapter/child');
  check(Math.abs(st.slideCenterDelta) < 20, `P2 settles near viewport center (delta ${st.slideCenterDelta.toFixed(1)}px)`);

  const navState = await page.evaluate(() => {
    const rail = document.getElementById('outline-global');
    // Expand every chapter and shorten the rail to force a genuinely overflowing TOC.
    rail.querySelectorAll('.outline-chapter').forEach(li => {
      const b = li.querySelector(':scope > .outline-toggle');
      if (li.classList.contains('is-collapsed')) b.click();
      else { b.click(); b.click(); } // persist explicit expanded state for every chapter
    });
    rail.style.height = '430px';
    const s = rail.querySelector('.outline-scroll');
    rail.style.minHeight = '0';
    // Shrink first so scrollHeight exposes the natural content height even for a 3-item demo.
    rail.style.height = '240px';
    const treeHeight = s.scrollHeight;
    const overhead = rail.clientHeight - s.clientHeight;
    rail.style.height = Math.max(220, treeHeight - 75 + overhead) + 'px';
    const max = Math.max(0, s.scrollHeight - s.clientHeight);
    // Pick a real link whose smooth-centering target lies strictly inside the scrollable range.
    // Testing an item that naturally clamps at the top would prove the clamp, not centering.
    const sr = s.getBoundingClientRect();
    let mid = null, best = Infinity;
    for (const a of rail.querySelectorAll('.outline-link[data-slide-link]')) {
      const r = a.getBoundingClientRect();
      const linkTop = r.top - sr.top + s.scrollTop;
      const wanted = linkTop - (s.clientHeight - r.height) / 2;
      if (wanted > 4 && wanted < max - 4) {
        const d = Math.abs(wanted - max / 2);
        if (d < best) { best = d; mid = { no: Number(a.dataset.slideLink), text: a.textContent.trim() }; }
      }
    }
    return { allOpen: !rail.querySelector('.outline-chapter.is-collapsed'), max, mid };
  });
  check(navState.allOpen && navState.max > 60, `long-outline fixture overflows and is independently scrollable (${navState.max}px overflow)`);

  if (navState.mid) {
    const middleNo = navState.mid.no;
    const middleText = navState.mid.text;
    const middleLink = page.locator(`#outline-global .outline-link[data-slide-link="${middleNo}"]`);
    await middleLink.click();
    check(await waitActive(middleNo), `outline click navigates to middle card P${middleNo}`);
    await page.waitForTimeout(900);
    st = await snapshot();
    check(st.hash === '#' + middleNo && st.activeLinks.includes(middleText), 'middle target is highlighted and hash updated');
    check(st.scroller.max > 0 && st.scroller.top > 0 && st.scroller.top < st.scroller.max - 2, 'middle active item scrolls rail away from both ends');
    check(Math.abs(st.scroller.activeCenterDelta) < 8, `active child is centered in TOC viewport (delta ${st.scroller.activeCenterDelta.toFixed(1)}px)`);
  } else {
    console.log('SKIP middle-item centering: this tiny smoke outline has no link whose ideal centre lies inside the scroll range; bottom clamp still tested');
  }

  const lastNo = st.total;
  await page.locator(`#outline-global .outline-link[data-slide-link="${lastNo}"]`).click();
  check(await waitActive(lastNo), `outline click navigates to last card P${lastNo}`);
  await page.waitForTimeout(900);
  st = await snapshot();
  check(st.scroller.top >= st.scroller.max - 2 && Math.abs(st.scroller.top - st.scroller.max) <= 2, 'at bottom the long TOC clamps exactly to its bottom (last item remains visible)');

  await page.keyboard.press('ArrowLeft');
  check(await waitActive(lastNo - 1), 'ArrowLeft returns one interior card');
  await page.keyboard.press('ArrowRight');
  check(await waitActive(lastNo), 'ArrowRight moves forward again');

  // Active chapter can be collapsed manually, then expanded again.
  const currentId = st.chapters.find(c => c.current)?.id;
  const currentToggle = page.locator(`#outline-global .outline-chapter[data-chapter="${currentId}"] > .outline-toggle`);
  await currentToggle.click();
  st = await snapshot();
  check(st.chapters.find(c => c.id === currentId).collapsed && st.chapters.find(c => c.id === currentId).expanded === 'false', 'clicking the active chapter collapses its children');
  await currentToggle.click();
  st = await snapshot();
  check(!st.chapters.find(c => c.id === currentId).collapsed && st.chapters.find(c => c.id === currentId).expanded === 'true', 'second click re-expands the chapter');

  await page.keyboard.press('Home');
  check(await waitActive(1), 'Home returns to cover');
  await page.waitForTimeout(450);
  st = await snapshot();
  check(st.coverClass && st.railVisibility === 'hidden', 'outline hides again when cover is active');

  await page.goto(pathToFileURL(html).href + '?render=1&slide=02', { waitUntil: 'load' });
  await page.waitForTimeout(350);
  const rs = await page.evaluate(() => {
    const a = document.querySelector('.slide.active');
    return { id: a?.id, visible: [...document.querySelectorAll('.slide')].filter(s => getComputedStyle(s).display !== 'none').length, railDisplay: getComputedStyle(a.querySelector('.chapter-rail')).display, collapsed: a.querySelectorAll('.outline-chapter.is-collapsed').length, global: getComputedStyle(document.getElementById('outline-global')).display };
  });
  check(rs.id === 's02' && rs.visible === 1 && rs.railDisplay !== 'none' && rs.collapsed === 0 && rs.global === 'none', 'render mode isolates one interior card with its static expanded outline');
  await page.goto(pathToFileURL(html).href + '?render=1&slide=01', { waitUntil: 'load' });
  await page.waitForTimeout(250);
  const c1 = await page.evaluate(() => ({ active: document.querySelector('.slide.active')?.id, rail: !!document.querySelector('.slide.active > .chapter-rail') }));
  check(c1.active === 's01' && !c1.rail, 'cover render also has no outline');
} catch (e) { check(false, 'runtime exception: ' + e.message); }
await browser.close();
if (errors.length) { console.error(`INTERACTIVE AUDIT FAILED: ${errors.length} finding(s)`); process.exit(1); }
console.log('INTERACTIVE AUDIT PASSED');
