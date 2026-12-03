// planner: minimal. Muted fills, a fine ink line, a dot grid, and a refined italic serif
// paired with small tracked sans capitals.

const ink = '#26303b';

export default {
  id: 'planner',
  label: 'Planner minimal',
  mood: 'muted fills, hairline ink border, dot grid, italic serif',
  fonts: ['Instrument+Serif:ital@0;1', 'Figtree:wght@600;700'],
  cw: 0.4,
  lh: 1.05,
  upper: false,
  sub: { upper: true, ls: 0.2 },
  fsMax: 0.95,
  palette: {
    pink: { fill: '#f4d6d2', text: '#5b3030' },
    red: { fill: '#efb9af', text: '#60251d' },
    orange: { fill: '#f3dcc0', text: '#5d3d16' },
    yellow: { fill: '#f4eab4', text: '#5a4e12' },
    green: { fill: '#d3e5d3', text: '#2f4f35' },
    blue: { fill: '#d0e1ef', text: '#264663' },
    purple: { fill: '#ddd8ee', text: '#40386c' },
    ink: { fill: '#2a3441', text: '#ffffff' },
  },
  css: `
.theme-planner{--backing:#eef0f2}
.theme-planner .ln{font-family:"Instrument Serif","Cormorant Garamond","Iowan Old Style",Georgia,serif;font-style:italic;font-weight:400;letter-spacing:0}
.theme-planner .sub{font-family:"Figtree","Avenir Next","Helvetica Neue",system-ui,sans-serif;font-weight:700;letter-spacing:.2em;text-transform:uppercase}
`,
  art({ id, outline, c }) {
    const line = c.fill === '#2a3441' ? '#ffffff' : ink;
    return (
      `<defs>` +
      `<clipPath id="${id}c"><path d="${outline(0)}"/></clipPath>` +
      `<pattern id="${id}p" patternUnits="userSpaceOnUse" width="2.4" height="2.4"><circle cx="1.2" cy="1.2" r=".17" fill="${line}" fill-opacity=".28"/></pattern>` +
      `</defs>` +
      `<path d="${outline(0)}" fill="${c.fill}"/>` +
      `<rect x="-200" y="-200" width="400" height="400" fill="url(#${id}p)" clip-path="url(#${id}c)"/>` +
      `<path d="${outline(0)}" fill="none" stroke="${line}" stroke-width=".3" stroke-linejoin="round"/>` +
      `<path d="${outline(-1.1)}" fill="none" stroke="${line}" stroke-opacity=".5" stroke-width=".16"/>`
    );
  },
};
