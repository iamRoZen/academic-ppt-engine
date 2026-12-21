// Chapter tree shown in the left rail on every slide and in the interactive HTML deck.
// Replace this with the actual paper / report sections. `slide` is the 1-based card that the
// child link jumps to. Keep chapter order identical to the paper (or the agreed report order).
export const OUTLINE = [
  { id: 'open', label: '开卷', children: [
    { label: '封面', slide: 1 },
  ] },
  { id: 'read', label: '精读', children: [
    { label: '版式与指标', slide: 2 },
  ] },
  { id: 'progress', label: '进展', children: [
    { label: '周报页', slide: 3 },
  ] },
];
