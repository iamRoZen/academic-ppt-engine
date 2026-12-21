import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { beginDeck } from './lib.mjs';
import { builders } from './slides.mjs';
import { OUTLINE as configuredOutline } from './outline.mjs';
import { DECK_TITLE } from './config.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
fs.mkdirSync(dist, { recursive: true });
if (!fs.existsSync(path.join(dist, 'katex'))) fs.cpSync(path.join(root, 'node_modules', 'katex', 'dist'), path.join(dist, 'katex'), { recursive: true });
fs.cpSync(path.join(root, 'assets'), path.join(dist, 'assets'), { recursive: true });

const TOTAL = builders.length;
beginDeck(TOTAL);
const rawSlides = builders.map(fn => fn());
const OUTLINE = configuredOutline?.length ? configuredOutline : [{ id: 'deck', label: '本次汇报', children: rawSlides.map((_, i) => ({ label: `第 ${i + 1} 页`, slide: i + 1 })) }];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pad = n => String(n).padStart(2, '0');

function outlineHtml(n) {
  const chapters = OUTLINE.map((ch, ci) => {
    const current = ch.children.some(c => c.slide === n);
    const links = ch.children.map(c => `<li><a class="outline-link${c.slide === n ? ' is-active' : ''}" href="#s${pad(c.slide)}" data-slide-link="${c.slide}"${c.slide === n ? ' aria-current="page"' : ''}>${esc(c.label)}</a></li>`).join('');
    return `<li class="outline-chapter${current ? ' is-current' : ''}" data-chapter="${esc(ch.id)}"><button class="outline-toggle" type="button" aria-expanded="true"><span class="outline-caret" aria-hidden="true"></span><span class="outline-num">${esc(ch.num || pad(ci))}</span><span class="outline-label">${esc(ch.label)}</span></button><ol class="outline-children">${links}</ol></li>`;
  }).join('');
  const pct = Math.round((n / TOTAL) * 100);
  return `<nav class="chapter-rail" aria-label="章节目录"><div class="rail-kicker"><span>目录</span><span class="rail-kicker-en">CONTENTS</span></div><div class="outline-scroll"><ol class="outline-tree">${chapters}</ol></div><div class="rail-progress"><div class="rail-progress-top"><span>阅读进度</span><span>${pad(n)} / ${pad(TOTAL)}</span></div><div class="rail-progress-track"><span style="width:${pct}%"></span></div></div></nav>`;
}
// The cover never carries a table of contents. Interior cards keep a static outline for
// single-page render/PPTX/PDF; the normal interactive reader hides these and uses one global rail.
const slides = rawSlides.map((html, i) => i === 0 ? html : html.replace('</section>', `${outlineHtml(i + 1)}</section>`));
const globalOutline = outlineHtml(1).replace('<nav class="chapter-rail"', '<nav id="outline-global" class="chapter-rail global-rail"');

const css = fs.readFileSync(path.join(__dirname, 'style.css'), 'utf8');
const runtime = `
<script>
(function(){
  const q = new URLSearchParams(location.search);
  const slides = [...document.querySelectorAll('.slide')];
  if(q.get('render') === '1'){
    document.body.classList.add('render');
    document.body.classList.remove('reading-deck');
    const want = (q.get('slide') || '1').padStart(2, '0');
    const el = document.getElementById('s' + want) || slides[0];
    el.classList.add('active');
    window.__ready = Promise.all([...el.querySelectorAll('img')].map(i => i.complete ? Promise.resolve() : new Promise(r => { i.onload = r; i.onerror = r; })))
      .then(() => document.fonts.ready).then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    return;
  }

  // Continuous reading mode: all cards are in normal document flow, the outline is one global
  // sticky rail, and the chapter tree independently centers the active child (clamped at ends).
  const rail = document.getElementById('outline-global');
  const scroller = rail.querySelector('.outline-scroll');
  const chapters = [...rail.querySelectorAll('.outline-chapter')];
  const savedState = {};
  let activeN = 0;
  const pad = n => String(n).padStart(2, '0');
  const title = ${JSON.stringify(DECK_TITLE)};

  function applyActive(n){
    rail.querySelectorAll('.outline-link').forEach(a => {
      const on = Number(a.dataset.slideLink) === n;
      a.classList.toggle('is-active', on);
      if(on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    chapters.forEach(li => {
      const cur = [...li.querySelectorAll('.outline-link')].some(a => Number(a.dataset.slideLink) === n);
      li.classList.toggle('is-current', cur);
      const expanded = savedState[li.dataset.chapter] === undefined ? cur : savedState[li.dataset.chapter];
      li.classList.toggle('is-collapsed', !expanded);
      li.querySelector('.outline-toggle').setAttribute('aria-expanded', String(expanded));
    });
    const top = rail.querySelector('.rail-progress-top span:last-child');
    if(top) top.textContent = pad(n) + ' / ' + pad(slides.length);
    const fill = rail.querySelector('.rail-progress-track > span');
    if(fill) fill.style.width = Math.round(n / slides.length * 100) + '%';
  }

  function centerActive(behavior){
    const link = rail.querySelector('.outline-link.is-active');
    if(!link) return;
    const sr = scroller.getBoundingClientRect();
    const lr = link.getBoundingClientRect();
    const linkTop = lr.top - sr.top + scroller.scrollTop;
    const wanted = linkTop - (scroller.clientHeight - lr.height) / 2;
    const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    const next = Math.max(0, Math.min(max, wanted));
    scroller.scrollTo({ top: next, behavior: behavior || 'smooth' });
  }

  function setActive(n, behavior){
    n = Math.max(1, Math.min(slides.length, n));
    if(n === activeN) return;
    activeN = n;
    document.body.dataset.activeSlide = String(n);
    document.body.classList.toggle('is-cover-active', n === 1);
    slides.forEach(s => s.classList.toggle('is-reading-current', Number(s.dataset.n) === n));
    applyActive(n);
    centerActive(behavior || 'smooth');
    history.replaceState(null, '', '#' + n);
    document.title = title + ' · ' + pad(n) + ' / ' + pad(slides.length);
  }

  function measureActive(){
    const mid = window.innerHeight / 2;
    let best = 1, bestD = Infinity;
    for(const s of slides){
      const r = s.getBoundingClientRect();
      if(r.top <= mid && r.bottom >= mid) return Number(s.dataset.n);
      const d = Math.abs((r.top + r.bottom) / 2 - mid);
      if(d < bestD){ bestD = d; best = Number(s.dataset.n); }
    }
    return best;
  }

  let ticking = false;
  function onScroll(){
    if(ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; const n = measureActive(); if(n !== activeN) setActive(n, 'smooth'); });
  }

  function go(n, behavior){
    n = Math.max(1, Math.min(slides.length, n));
    const s = slides[n - 1];
    if(n === 1) window.scrollTo({ top: 0, behavior: behavior || 'smooth' });
    else s.scrollIntoView({ behavior: behavior || 'smooth', block: 'center', inline: 'nearest' });
    // Re-clicking the already-active child (or resizing the rail) should still bring that
    // child back to the TOC centre instead of leaving it at an old scroll offset.
    if(n === activeN) centerActive(behavior || 'smooth');
  }

  rail.querySelectorAll('.outline-toggle').forEach(btn => btn.addEventListener('click', () => {
    const li = btn.closest('.outline-chapter');
    const id = li.dataset.chapter;
    const expanded = li.classList.contains('is-collapsed');
    savedState[id] = expanded;
    li.classList.toggle('is-collapsed', !expanded);
    btn.setAttribute('aria-expanded', String(expanded));
  }));
  rail.querySelectorAll('[data-slide-link]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    go(Number(a.dataset.slideLink));
  }));

  addEventListener('keydown', e => {
    if(e.target && e.target.closest && e.target.closest('input,textarea,select')) return;
    if(e.key === ' ' && e.target && e.target.closest && e.target.closest('button,a')) return;
    if(['ArrowRight','ArrowDown','PageDown',' '].includes(e.key)){ e.preventDefault(); go(activeN + 1); }
    if(['ArrowLeft','ArrowUp','PageUp'].includes(e.key)){ e.preventDefault(); go(activeN - 1); }
    if(e.key === 'Home'){ e.preventDefault(); go(1); }
    if(e.key === 'End'){ e.preventDefault(); go(slides.length); }
  });
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { onScroll(); requestAnimationFrame(() => centerActive('auto')); });
  scroller.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
  scroller.addEventListener('touchmove', e => e.stopPropagation(), { passive: true });

  const requested = Math.max(1, parseInt((location.hash || '#1').slice(1), 10) || 1);
  if(requested > 1){ go(requested, 'auto'); setActive(requested, 'auto'); }
  else setActive(1, 'auto');
  // After an initial hash scroll, settle the active card once layout and scroll position agree.
  requestAnimationFrame(() => { onScroll(); const link = rail.querySelector('.outline-link.is-active'); if(link){ const sr = scroller.getBoundingClientRect(), lr = link.getBoundingClientRect(); if(lr.top < sr.top || lr.bottom > sr.bottom) centerActive('auto'); } });
})();
</script>`;

const safeTitle = esc(DECK_TITLE);
const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=1600">
<title>${safeTitle}</title>
<link rel="stylesheet" href="katex/katex.min.css"><style>${css}</style></head>
<body class="reading-deck">
<div id="cover-wrap">${slides[0]}</div>
<div id="reader">
${globalOutline}
<main id="stage">
${slides.slice(1).join('\n')}
</main>
</div>
${runtime}</body></html>`;
fs.writeFileSync(path.join(dist, 'deck.html'), html);

const printExtra = `
@page{size:1600px 900px;margin:0}
html,body{background:#fff !important;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
body{padding:0 !important;}
#stage{display:block !important;padding:0 !important;gap:0 !important;}
.slide{display:block !important;break-after:page;page-break-after:always;}
.slide:last-child{break-after:auto;page-break-after:auto;}
`;
// Static print deck: every interior card owns its expanded rail snapshot; the cover has none.
const printHtml = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>${safeTitle} · print</title><link rel="stylesheet" href="katex/katex.min.css"><style>${css}${printExtra}</style></head><body><main id="stage">${slides.join('\n')}</main></body></html>`;
fs.writeFileSync(path.join(dist, 'deck_print.html'), printHtml);
console.log('built', slides.length, 'slides ->', path.join(dist, 'deck.html'));
