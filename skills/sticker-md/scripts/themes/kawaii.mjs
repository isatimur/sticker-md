// kawaii: soft pastel stickers, stitched white edges, a glossy shine and a sparkle.
import { sparkle, r2 } from './util.mjs';

export default {
  id: 'kawaii',
  label: 'Kawaii pastel',
  mood: 'soft pastel, stitched edge, glossy shine, round friendly type',
  fonts: ['Fredoka:wght@500;700', 'Nunito:wght@700;800'],
  cw: 0.56,
  lh: 1.05,
  upper: false,
  sub: { upper: false, ls: 0.02 },
  palette: {
    pink: { fill: '#ffc3db', text: '#7c2f5a' },
    red: { fill: '#ff9fac', text: '#7e2635' },
    orange: { fill: '#ffcba3', text: '#7a431b' },
    yellow: { fill: '#fff0a8', text: '#6a5714' },
    green: { fill: '#bcebc8', text: '#2b6847' },
    blue: { fill: '#bcdeff', text: '#27507f' },
    purple: { fill: '#dccbff', text: '#4d3b88' },
    ink: { fill: '#5d567d', text: '#ffffff' },
  },
  css: `
.theme-kawaii{--backing:#f1ebff}
.theme-kawaii .ln{font-family:"Fredoka","Baloo 2","Varela Round","Arial Rounded MT Bold",system-ui,sans-serif;font-weight:700;letter-spacing:.005em}
.theme-kawaii .sub{font-family:"Nunito","Varela Round",system-ui,sans-serif;font-weight:800;letter-spacing:.02em}
`,
  art({ id, outline, w, h, c, shape }) {
    const small = Math.min(w, h) < 20;
    const gloss = `<ellipse cx="${r2(-w * 0.12)}" cy="${r2(-h * 0.33)}" rx="${r2(w * 0.36)}" ry="${r2(h * 0.13)}" transform="rotate(-14 ${r2(-w * 0.12)} ${r2(-h * 0.33)})" fill="#fff" opacity=".45"/>`;
    return (
      `<defs><clipPath id="${id}c"><path d="${outline(0)}"/></clipPath></defs>` +
      `<path d="${outline(0)}" fill="${c.fill}" stroke="${c.accent}" stroke-opacity=".5" stroke-width=".45"/>` +
      `<g clip-path="url(#${id}c)">${gloss}</g>` +
      `<path d="${outline(small ? -1 : -1.55)}" fill="none" stroke="#fff" stroke-width=".5" stroke-dasharray="1.1 1.35" stroke-linecap="round" opacity=".95"/>` +
      (small || shape === 'star' ? '' : sparkle(w * 0.3, -h * 0.27, Math.min(w, h) * 0.07 + 0.6, '#fff', 0.95))
    );
  },
};
