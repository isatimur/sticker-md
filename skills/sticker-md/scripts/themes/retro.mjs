// retro: 1970s. Fat display type, tone-on-colour racing stripes that follow the shape.

const mustard = '#f6c453';
const orange = '#e8792b';

export default {
  id: 'retro',
  label: 'Retro 70s',
  mood: 'fat script type, racing stripes, mustard, teal and plum',
  fonts: ['Shrikhand', 'Josefin+Sans:wght@600;700'],
  cw: 0.72,
  lh: 1.08,
  upper: false,
  sub: { upper: true, ls: 0.14 },
  boxScale: 0.86,
  palette: {
    pink: { fill: '#e5708f', text: '#fff3dc', stripes: [mustard, orange, '#6b2a14'] },
    red: { fill: '#c93a2c', text: '#ffe9b8', stripes: [mustard, '#f0944a', '#5a1a10'] },
    orange: { fill: orange, text: '#3b1d0e', stripes: [mustard, '#fbe0a0', '#6b2a14'] },
    yellow: { fill: '#f1b91c', text: '#4a2410', stripes: [orange, '#c93a2c', '#6b2a14'] },
    green: { fill: '#6f8f3a', text: '#fbf0cf', stripes: [mustard, orange, '#2f3d14'] },
    blue: { fill: '#2b7f93', text: '#fdf1d0', stripes: [mustard, orange, '#14404c'] },
    purple: { fill: '#6b3b78', text: '#ffe6a8', stripes: [mustard, '#e5708f', '#3a1844'] },
    ink: { fill: '#3a2218', text: '#f6c453', stripes: [mustard, orange, '#c93a2c'] },
  },
  css: `
.theme-retro{--backing:#dde8e3}
.theme-retro .ln{font-family:"Shrikhand","Chonburi","Cooper Black","Bookman Old Style",Georgia,serif;font-weight:400;letter-spacing:.01em}
.theme-retro .sub{font-family:"Josefin Sans","Gill Sans","Century Gothic",system-ui,sans-serif;font-weight:700;letter-spacing:.14em;text-transform:uppercase}
`,
  art({ outline, w, h, c, shape }) {
    const m = Math.min(w, h);
    const bands = shape === 'star' ? 1 : m >= 34 ? 3 : m >= 22 ? 2 : 1;
    let out = `<path d="${outline(0)}" fill="${c.fill}" stroke="${c.stripes[2]}" stroke-opacity=".7" stroke-width=".5"/>`;
    for (let k = 0; k < bands; k++) {
      out += `<path d="${outline(-(1.25 + k * 1.3))}" fill="none" stroke="${c.stripes[k]}" stroke-width=".85" stroke-linejoin="round"/>`;
    }
    return out;
  },
};
