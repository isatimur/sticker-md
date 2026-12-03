// Sticker shapes. Every outline is an SVG path in millimetres, centred on (0, 0).
// outline(shape, w, h, grow, seed) grows the shape by `grow` mm on every side
// (a negative value shrinks it). The cut line is the outline grown by the offset.

export const SHAPES = ['circle', 'rounded', 'pill', 'star', 'badge', 'diecut'];

const r2 = (n) => {
  const v = Math.round(n * 100) / 100;
  return Object.is(v, -0) ? 0 : v;
};

/** Default height for a width, per shape. */
export function defaultHeight(shape, w) {
  if (shape === 'pill') return Math.max(7, Math.round(w * 0.3 * 2) / 2);
  return w;
}

/** The area inside the shape where text and icon sit, as fractions of w and h. */
export function contentBox(shape, w, h) {
  const table = {
    circle: [0.72, 0.72, 0, 0],
    rounded: [0.84, 0.8, 0, 0],
    pill: [0.82, 0.62, 0, 0],
    star: [0.46, 0.42, 0, 0.06],
    badge: [0.7, 0.7, 0, 0],
    diecut: [0.68, 0.66, 0, 0],
  };
  const [fw, fh, dx, dy] = table[shape] || table.rounded;
  return { w: w * fw, h: h * fh, dx: w * dx, dy: h * dy };
}

const TAU = Math.PI * 2;

/** Radius (0 to 1) of a polar shape at angle t. */
function radius(shape, t, seed, w) {
  if (shape === 'star') {
    const s = (1 + Math.cos(5 * (t + Math.PI / 2))) / 2;
    return 0.56 + 0.44 * s ** 1.05;
  }
  if (shape === 'badge') {
    const n = Math.max(8, Math.min(16, Math.round(w / 4.5)));
    return 0.955 + 0.045 * Math.cos(n * t);
  }
  // diecut: a soft, hand-cut blob. The seed gives each sticker its own wobble.
  const p = (k) => (((seed * 0.6180339 + k * 0.7071) % 1) + 1) * TAU;
  const raw = (a) => 1 + 0.05 * Math.cos(2 * a + p(1)) + 0.035 * Math.cos(3 * a + p(2)) + 0.022 * Math.cos(5 * a + p(3));
  let max = 0;
  for (let i = 0; i < 72; i++) max = Math.max(max, raw((i / 72) * TAU));
  return raw(t) / max;
}

function polarPath(shape, w, h, grow, seed) {
  const N = 144;
  const pts = [];
  for (let i = 0; i < N; i++) {
    const t = (i / N) * TAU;
    const r = radius(shape, t, seed, w);
    pts.push([(w / 2) * r * Math.cos(t), (h / 2) * r * Math.sin(t)]);
  }
  const out = pts.map((p, i) => {
    const a = pts[(i - 1 + N) % N];
    const b = pts[(i + 1) % N];
    const tx = b[0] - a[0];
    const ty = b[1] - a[1];
    const len = Math.hypot(tx, ty) || 1;
    return [p[0] + (grow * ty) / len, p[1] - (grow * tx) / len];
  });
  return 'M' + out.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L') + 'Z';
}

function rectPath(w, h, rad) {
  const hw = w / 2;
  const hh = h / 2;
  const r = Math.max(0, Math.min(rad, hw, hh));
  return (
    `M${r2(-hw + r)} ${r2(-hh)}H${r2(hw - r)}A${r2(r)} ${r2(r)} 0 0 1 ${r2(hw)} ${r2(-hh + r)}` +
    `V${r2(hh - r)}A${r2(r)} ${r2(r)} 0 0 1 ${r2(hw - r)} ${r2(hh)}H${r2(-hw + r)}` +
    `A${r2(r)} ${r2(r)} 0 0 1 ${r2(-hw)} ${r2(hh - r)}V${r2(-hh + r)}A${r2(r)} ${r2(r)} 0 0 1 ${r2(-hw + r)} ${r2(-hh)}Z`
  );
}

/** SVG path data for a shape of w by h mm, grown by `grow` mm. */
export function outline(shape, w, h, grow = 0, seed = 0) {
  const W = Math.max(0.5, w + 2 * grow);
  const H = Math.max(0.5, h + 2 * grow);
  switch (shape) {
    case 'circle': {
      const rx = W / 2;
      const ry = H / 2;
      return `M${r2(-rx)} 0A${r2(rx)} ${r2(ry)} 0 1 0 ${r2(rx)} 0A${r2(rx)} ${r2(ry)} 0 1 0 ${r2(-rx)} 0Z`;
    }
    case 'rounded':
      return rectPath(W, H, Math.min(w, h) * 0.2 + grow);
    case 'pill':
      return rectPath(W, H, Math.min(W, H) / 2);
    default:
      return polarPath(shape, w, h, grow, seed);
  }
}
