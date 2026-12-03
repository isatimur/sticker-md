// Colour helpers. A sticker colour is a palette name or a #rrggbb value.
// Everything that reaches a style or an SVG attribute passes through here,
// so it is always a clean hex string.

export const COLOR_NAMES = ['pink', 'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'ink'];
export const HEX = /^#[0-9a-fA-F]{6}$/;

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]) {
  return '#' + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
}

/** Blend colour a toward colour b by t (0 to 1). */
export function mix(a, b, t) {
  const [x, y] = [hexToRgb(a), hexToRgb(b)];
  return rgbToHex(x.map((v, i) => v + (y[i] - v) * t));
}

/** Relative luminance, 0 (black) to 1 (white). */
export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function rgbToHsl(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
}

export function hslToHex(h, s, l) {
  const hh = (((h % 360) + 360) % 360) / 360;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t) => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return rgbToHex([f(hh + 1 / 3) * 255, f(hh) * 255, f(hh - 1 / 3) * 255]);
}

/**
 * Resolve a sticker colour for a theme into a full swatch:
 * fill, text, accent (a darker fill), and five rainbow stops for gradient themes.
 * A theme palette entry may override any of these.
 */
export function swatch(theme, value, index) {
  const names = COLOR_NAMES;
  let base;
  if (typeof value === 'string' && HEX.test(value)) base = { fill: value.toLowerCase() };
  else if (typeof value === 'string' && theme.palette[value]) base = theme.palette[value];
  else base = theme.palette[names[index % names.length]];
  const fill = base.fill;
  const [h, s, l] = rgbToHsl(fill);
  const text = base.text || (luminance(fill) > 0.42 ? '#17181b' : '#ffffff');
  return {
    fill,
    text,
    accent: base.accent || mix(fill, '#000000', 0.2),
    light: base.light || mix(fill, '#ffffff', 0.55),
    stops:
      base.stops ||
      [-70, -30, 10, 55, 100].map((d, i) => hslToHex(h + d, clamp(0.55 + s * 0.4, 0.55, 0.95), 0.74 + (i % 2) * 0.05)),
    stripes: base.stripes || [mix(fill, '#ffffff', 0.5), mix(fill, '#000000', 0.18), mix(fill, '#000000', 0.5)],
  };
}
