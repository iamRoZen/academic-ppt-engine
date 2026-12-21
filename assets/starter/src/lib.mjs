import katex from 'katex';
import { BRANDING, DEFAULT_FOOTER } from './config.mjs';

export function tex(expr, opts = {}) {
  const { display = false, size = null, cls = '' } = opts;
  const html = katex.renderToString(expr, { displayMode: display, throwOnError: false, strict: 'ignore', trust: false });
  const style = size ? ` style="font-size:${size}px"` : '';
  return `<span class="tex-box ${cls}"${style}>${html}</span>`;
}

export function img(src, { w = null, h = null, cls = 'plate', style = '', alt = '' } = {}) {
  let s = '';
  if (w) s += `width:${w}px;`;
  if (h) s += `height:${h}px;`;
  s += style;
  return `<img src="${src}" alt="${alt}" class="${cls}" style="${s}">`;
}

export function fig(src, caption, opts = {}) {
  const { w = null, h = null, cls = 'plate', style = '', id = '' } = opts;
  return `<figure ${id ? `id="${id}"` : ''} style="margin:0;display:block;">${img(src, { w, h, cls, style })}${caption ? `<figcaption class="cap">${caption}</figcaption>` : ''}</figure>`;
}

let _auto = 0;
let _total = 0;
export function beginDeck(total) { _auto = 0; _total = total; }

export function foot(n, { dark = false, left = DEFAULT_FOOTER } = {}) {
  return `<div class="foot"><div>${left}</div><div class="folio">${String(n).padStart(2, '0')} <span style="font-size:15px;opacity:.72">/ ${String(_total).padStart(2, '0')}</span></div></div>`;
}

function bannerChrome(titleHtml) {
  const logos = BRANDING.logos.map(l => `<img src="${l.src}" alt="${l.alt || ''}" style="position:absolute;left:${l.left}px;top:${l.top}px;width:${l.width}px;height:${l.height}px;object-fit:fill;">`).join('');
  return `<header class="template-banner" aria-label="${BRANDING.ariaLabel}" style="background:${BRANDING.bannerColor}"><div class="banner-title">${titleHtml}</div>${logos}</header>`;
}

/**
 * Every slide gets a footer. A normal slide's <h2 class="headline"> is lifted into the banner.
 * `meta.archetype` records the visual grammar (read/debrief, profile, figure-study, …) so the
 * quality audit can detect a deck that repeats one card layout on every page.
 */
export function slide(n, cls, body, footOpts = {}, bannerTitle = null, meta = {}) {
  n = ++_auto; // final order is the builders array in build.mjs
  const dark = /\bdark\b|\bterracotta\b|\bteal-dark\b/.test(cls);
  let finalCls = cls;
  let title = bannerTitle;
  // A headline always moves into the banner. When a caller supplies an explicit
  // bannerTitle, an in-body <h2 class="headline"> is still removed to avoid a duplicate.
  const hm = body.match(/<h2 class="headline[^"]*"[^>]*>([\s\S]*?)<\/h2>/);
  if (hm) { if (title === null) title = hm[1].trim(); body = body.replace(hm[0], ''); }
  if (title !== null) finalCls = `${cls} has-banner`.trim();
  const banner = title !== null ? bannerChrome(title) : '';
  const archetype = meta.archetype || (/\bcover\b/.test(cls) ? 'cover' : /\bstatement\b/.test(cls) ? 'statement' : 'prose');
  return `<section class="slide ${finalCls}" id="s${String(n).padStart(2, '0')}" data-n="${n}" data-archetype="${archetype}">${banner}${body}${foot(n, { dark, ...footOpts })}</section>`;
}

export const A = 'assets/panels/';
export const O = 'assets/orig/';
