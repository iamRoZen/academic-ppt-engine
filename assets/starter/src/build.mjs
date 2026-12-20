import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { beginDeck } from './lib.mjs';
import { builders } from './slides.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
fs.mkdirSync(dist, { recursive: true });
if (!fs.existsSync(path.join(dist, 'katex'))) fs.cpSync(path.join(root, 'node_modules', 'katex', 'dist'), path.join(dist, 'katex'), { recursive: true });
fs.cpSync(path.join(root, 'assets'), path.join(dist, 'assets'), { recursive: true });

const TOTAL = builders.length;
beginDeck(TOTAL);
const slides = builders.map(fn => fn());
const css = fs.readFileSync(path.join(__dirname, 'style.css'), 'utf8');
const runtime = `
<script>
(function(){
  const q = new URLSearchParams(location.search);
  const slides=[...document.querySelectorAll('.slide')];
  if(q.get('render') === '1'){
    document.body.classList.add('render');
    const want=(q.get('slide')||'1').padStart(2,'0');
    const el=document.getElementById('s'+want)||slides[0];
    el.classList.add('active');
    window.__ready = Promise.all([...el.querySelectorAll('img')].map(i=>i.complete?Promise.resolve():new Promise(r=>{i.onload=r;i.onerror=r;})))
      .then(()=>document.fonts.ready).then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  } else {
    let idx=0;
    function show(i){ idx=Math.max(0,Math.min(slides.length-1,i)); slides.forEach((s,j)=>s.style.display=j===idx?'block':'none'); history.replaceState(null,'','#'+(idx+1)); }
    addEventListener('keydown',e=>{if(['ArrowRight','ArrowDown','PageDown',' '].includes(e.key)){e.preventDefault();show(idx+1);} if(['ArrowLeft','ArrowUp','PageUp'].includes(e.key)){e.preventDefault();show(idx-1);} if(e.key==='Home')show(0); if(e.key==='End')show(slides.length-1);});
    if(location.hash) idx=Math.max(0,parseInt(location.hash.slice(1))-1||0);
    show(idx);
  }
})();
</script>`;

const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=1600">
<title>Academic deck</title>
<link rel="stylesheet" href="katex/katex.min.css"><style>${css}</style></head>
<body><main id="stage">
${slides.join('\n')}
</main>${runtime}</body></html>`;
fs.writeFileSync(path.join(dist, 'deck.html'), html);

const printExtra = `
@page{size:1600px 900px;margin:0}
html,body{background:#fff !important;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
body{padding:0 !important;}
#stage{display:block !important;padding:0 !important;gap:0 !important;}
.slide{display:block !important;break-after:page;page-break-after:always;}
.slide:last-child{break-after:auto;page-break-after:auto;}
`;
const printHtml = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>Academic deck · print</title><link rel="stylesheet" href="katex/katex.min.css"><style>${css}${printExtra}</style></head><body><main id="stage">${slides.join('\n')}</main></body></html>`;
fs.writeFileSync(path.join(dist, 'deck_print.html'), printHtml);
console.log('built', slides.length, 'slides ->', path.join(dist, 'deck.html'));
