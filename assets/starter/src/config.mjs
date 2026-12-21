// Project branding. Keep one active preset. For another school, supply official logo files
// (do not scrape or redraw), place them in assets/media/, then edit logos/colors here and in style.css.
export const BRANDING = {
  id: 'fudan-shanghai-medical',
  ariaLabel: '复旦大学上海医学院模板蓝横幅',
  bannerColor: '#072C61',
  logos: [
    // Left: Fudan University red round emblem. Right: Shanghai Medical College red shield.
    { src: 'assets/media/logo_fudan_round.png', alt: '复旦大学校徽', left: 1371.5, top: 3.5, width: 108.08, height: 105.2 },
    { src: 'assets/media/logo_shield.png', alt: '复旦大学上海医学院院徽', left: 1481.5, top: -15.1, width: 118.45, height: 141.24 },
  ],
};

export const DEFAULT_FOOTER = 'Author et al. · <i>Journal / Conference</i> · Year';

// Shown in the browser tab. Keep it a short factual paper / report title.
export const DECK_TITLE = 'Academic deck';
