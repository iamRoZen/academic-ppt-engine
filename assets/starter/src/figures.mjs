// Draw on the paper, not around it. Coordinates are percentages of the displayed figure.
// The overlay is deliberately marked data-visual-text: it stays in the raster visual layer
// of editable PPTX (crisp in vector PDF), while captions and reading notes remain native text.
let _figUid = 0;

export function annotatedFigure({
  src, alt = '', width, height, style = '', className = '', marks = [], caption = '',
}) {
  const uid = ++_figUid;
  const tone = (m, fallback = 'red') => m.tone || fallback;
  const overlays = marks.map((m, i) => {
    const t = tone(m);
    const rect = m.rect
      ? `<span class="fig-focus tone-${t}" style="left:${m.rect.x}%;top:${m.rect.y}%;width:${m.rect.w}%;height:${m.rect.h}%"></span>`
      : '';
    let leader = '';
    if (m.leader) {
      const x1 = (m.leader.x1 / 100) * width, y1 = (m.leader.y1 / 100) * height;
      const x2 = (m.leader.x2 / 100) * width, y2 = (m.leader.y2 / 100) * height;
      leader = `<svg class="fig-leader tone-${t}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true"><defs><marker id="fig-arrow-${uid}" markerWidth="9" markerHeight="9" refX="7.5" refY="4.5" orient="auto"><path d="M0,0 L9,4.5 L0,9 z" fill="currentColor"/></marker></defs><path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" marker-end="url(#fig-arrow-${uid})"/></svg>`;
    }
    return `${rect}${leader}<span class="fig-mark tone-${t}" style="left:${m.x}%;top:${m.y}%">${m.n ?? i + 1}</span>`;
  }).join('');
  return `<figure class="annotated-figure ${className}" style="display:block;position:relative;width:${width}px;${style}">
  <div class="fig-stage" style="position:relative;width:${width}px;height:${height}px;overflow:hidden">
    <img src="${src}" alt="${alt}" style="display:block;width:${width}px;height:${height}px;object-fit:fill">
    <div class="fig-overlay" data-visual-text="1" aria-hidden="true">${overlays}</div>
  </div>
  ${caption ? `<figcaption class="cap fig-cap">${caption}</figcaption>` : ''}
</figure>`;
}
