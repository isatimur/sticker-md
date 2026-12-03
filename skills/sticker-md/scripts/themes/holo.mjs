// holo: a holographic look made of gradients: a rainbow base, a diagonal sheen,
// a bright rim and sparkles. Wide geometric type in deep violet-navy.
import { sparkle, r2 } from './util.mjs';

const text = '#1b1636';

export default {
  id: 'holo',
  label: 'Holographic gradient',
  mood: 'iridescent gradient, diagonal sheen, bright rim, wide geometric type',
  fonts: ['Unbounded:wght@600;800', 'Space+Grotesk:wght@500;700'],
  cw: 0.78,
  lh: 1.1,
  upper: false,
  sub: { upper: true, ls: 0.06 },
  boxScale: 0.94,
  palette: {
    pink: { fill: '#ff8fd0', text },
    red: { fill: '#ff7a8a', text },
    orange: { fill: '#ffa35c', text },
    yellow: { fill: '#ffe36e', text },
    green: { fill: '#6ee7b0', text },
    blue: { fill: '#6cb8ff', text },
    purple: { fill: '#a98bff', text },
    ink: { fill: '#2c2a4a', text: '#ffffff', stops: ['#262a5e', '#5b3a8f', '#1f6f8f', '#6a3a9f', '#2a2f6a'] },
  },
  css: `
.theme-holo{--backing:#17142b}
.theme-holo .ln{font-family:"Unbounded","Syne","Avenir Next","Century Gothic",system-ui,sans-serif;font-weight:800;letter-spacing:-.01em}
.theme-holo .sub{font-family:"Space Grotesk","Avenir Next",system-ui,sans-serif;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
`,
  art({ id, outline, w, h, c, index, shape }) {
    const a = (index * 37) % 90;
    const stops = c.stops.map((s, i) => `<stop offset="${i * 25}%" stop-color="${s}"/>`).join('');
    const rim = [...c.stops].reverse().map((s, i) => `<stop offset="${i * 25}%" stop-color="${s}"/>`).join('');
    const m = Math.min(w, h);
    return (
      `<defs>` +
      `<linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="${r2(-w / 2)}" y1="${r2(-h / 2)}" x2="${r2(w / 2)}" y2="${r2(h / 2)}" gradientTransform="rotate(${a} 0 0)">${stops}</linearGradient>` +
      `<linearGradient id="${id}s" gradientUnits="userSpaceOnUse" x1="${r2(-w / 2)}" y1="${r2(h / 2)}" x2="${r2(w / 2)}" y2="${r2(-h / 2)}">` +
      `<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".34" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".7"/><stop offset=".66" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
      `<linearGradient id="${id}r" gradientUnits="userSpaceOnUse" x1="${r2(-w / 2)}" y1="${r2(-h / 2)}" x2="${r2(w / 2)}" y2="${r2(h / 2)}">${rim}</linearGradient>` +
      `</defs>` +
      `<path d="${outline(0)}" fill="url(#${id}g)"/>` +
      `<path d="${outline(0)}" fill="url(#${id}s)"/>` +
      `<path d="${outline(-0.2)}" fill="none" stroke="url(#${id}r)" stroke-width=".6"/>` +
      `<path d="${outline(-1.2)}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".3"/>` +
      (m < 20 || shape === 'star' ? '' : sparkle(-w * 0.3, -h * 0.28, m * 0.07 + 0.5, '#fff', 0.95) + sparkle(w * 0.31, h * 0.3, m * 0.045 + 0.4, '#fff', 0.8))
    );
  },
};
