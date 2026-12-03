// street: bold streetwear. Heavy black outline, a hard offset shadow, halftone dots,
// loud acid colours and tall condensed capitals.
import { r2 } from './util.mjs';

const black = '#0d0d0d';

export default {
  id: 'street',
  label: 'Bold streetwear',
  mood: 'black outline, hard shadow, halftone, acid colours, tall capitals',
  fonts: ['Anton', 'Space+Mono:wght@700'],
  cw: 0.47,
  lh: 1,
  upper: true,
  sub: { upper: true, ls: 0.04 },
  boxScale: 0.94,
  palette: {
    pink: { fill: '#ff3d9a', text: black },
    red: { fill: '#ff3b30', text: '#ffffff' },
    orange: { fill: '#ff7a00', text: black },
    yellow: { fill: '#ffe500', text: black },
    green: { fill: '#c6ff00', text: black },
    blue: { fill: '#2f5bff', text: '#ffffff' },
    purple: { fill: '#8b3dff', text: '#ffffff' },
    ink: { fill: black, text: '#c6ff00', accent: '#c6ff00' },
  },
  css: `
.theme-street{--backing:#d8d8d2}
.theme-street .ln{font-family:"Anton","Bebas Neue","Impact","Haettenschweiler","Arial Narrow Bold",sans-serif;font-weight:400;text-transform:uppercase;letter-spacing:.02em}
.theme-street .sub{font-family:"Space Mono","SF Mono",ui-monospace,Menlo,monospace;font-weight:700;text-transform:uppercase;letter-spacing:.04em}
`,
  art({ id, outline, w, h, c }) {
    const dots = c.fill === black ? '#c6ff00' : black;
    const dotOpacity = c.fill === black ? 0.5 : 0.3;
    return (
      `<defs>` +
      `<clipPath id="${id}c"><path d="${outline(0)}"/></clipPath>` +
      `<pattern id="${id}p" patternUnits="userSpaceOnUse" width="1.7" height="1.7" patternTransform="rotate(32)"><circle cx=".85" cy=".85" r=".4" fill="${dots}" fill-opacity="${dotOpacity}"/></pattern>` +
      `<linearGradient id="${id}f" gradientUnits="userSpaceOnUse" x1="${r2(w * 0.5)}" y1="${r2(h * 0.5)}" x2="${r2(-w * 0.1)}" y2="${r2(-h * 0.1)}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>` +
      `<mask id="${id}m" maskUnits="userSpaceOnUse" x="${r2(-w)}" y="${r2(-h)}" width="${r2(w * 2)}" height="${r2(h * 2)}"><rect x="${r2(-w)}" y="${r2(-h)}" width="${r2(w * 2)}" height="${r2(h * 2)}" fill="url(#${id}f)"/></mask>` +
      `</defs>` +
      `<path d="${outline(0)}" transform="translate(.9 .9)" fill="${black}"/>` +
      `<path d="${outline(0)}" fill="${c.fill}" stroke="${black}" stroke-width=".9" stroke-linejoin="round"/>` +
      `<g clip-path="url(#${id}c)"><rect x="${r2(-w)}" y="${r2(-h)}" width="${r2(w * 2)}" height="${r2(h * 2)}" fill="url(#${id}p)" mask="url(#${id}m)"/></g>` +
      `<path d="${outline(-1.35)}" fill="none" stroke="${c.fill === black ? '#c6ff00' : black}" stroke-width=".32"/>`
    );
  },
};
