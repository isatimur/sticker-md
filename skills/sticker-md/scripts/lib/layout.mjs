// Layout: size each sticker, fit its text, and pack mixed sizes onto sheets.

import { SHAPES, defaultHeight, contentBox } from './shapes.mjs';
import { PAPERS } from './papers.mjs';

export const DEFAULTS = { offset: 1.5, gap: 3, margin: 10 };
export const RANGE = { size: [8, 180], offset: [0, 6], gap: [0, 20], margin: [4, 30], count: [1, 100] };

const WIDE = /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\ufe30-\ufe4f\uff00-\uffef\u{1f000}-\u{1faff}\u2600-\u27bf\u2b00-\u2bff]/u;

/** A number inside a range, or the fallback when it is not a number. */
export function num(value, fallback, [lo, hi]) {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.min(hi, Math.max(lo, n));
}

/** Width of text in em for a theme. Wide characters (CJK, emoji) count as one em. */
export function emWidth(text, theme) {
  let sum = 0;
  for (const ch of String(text)) {
    if (WIDE.test(ch)) sum += 1;
    else if (/\s/.test(ch)) sum += 0.28;
    else if (/\d/.test(ch)) sum += theme.cw * 1.05;
    else if (/\p{Lu}/u.test(ch) || (theme.upper && /\p{L}/u.test(ch))) sum += theme.cw * (theme.upper ? 1 : 1.2);
    else if (/[.,;:!'|iIl]/.test(ch)) sum += theme.cw * 0.5;
    else sum += theme.cw;
  }
  return sum;
}

/** Width in em of a small sub-line: second font, optional capitals and letter spacing. */
export function subWidth(text, theme) {
  const s = theme.sub || {};
  let sum = 0;
  for (const ch of String(text)) {
    if (WIDE.test(ch)) sum += 1;
    else if (/\s/.test(ch)) sum += 0.3 + (s.ls || 0);
    else sum += (s.upper ? 0.72 : 0.58) + (s.ls || 0);
  }
  return sum;
}

/** Split text into n balanced lines, breaking at spaces (or between wide characters). */
function wrap(text, n, theme) {
  if (n === 1) return [text];
  const wide = [...text].some((c) => WIDE.test(c));
  const tokens = /\s/.test(text) ? text.split(/\s+/).filter(Boolean) : wide ? [...text] : [text];
  if (tokens.length < n) return null;
  const joiner = /\s/.test(text) ? ' ' : '';
  const total = emWidth(text, theme);
  const lines = [];
  let cur = [];
  for (const token of tokens) {
    const next = [...cur, token].join(joiner);
    const target = total / n;
    if (cur.length && lines.length < n - 1 && emWidth(next, theme) > target * 1.08) {
      lines.push(cur.join(joiner));
      cur = [token];
    } else cur.push(token);
  }
  lines.push(cur.join(joiner));
  return lines.length === n ? lines : null;
}

/**
 * Fit a sticker's text and icon into its shape.
 * Returns the content box and font sizes in mm. The first text line is the
 * headline (display font); later lines are small sub-lines (second font).
 */
export function typeset(sticker, theme) {
  const { shape, w, h } = sticker;
  const raw = contentBox(shape, w, h);
  const k = theme.boxScale || 1;
  const box = { w: raw.w * k, h: raw.h * k, dx: raw.dx, dy: raw.dy };
  const text = String(sticker.text || '').replace(/\r\n?/g, '\n');
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const main = lines[0] || '';
  const subs = lines.slice(1, 3);
  const icon = String(sticker.icon || '');
  const row = Boolean(icon && main) && w / h >= 1.9;
  const gap = Math.min(box.w, box.h) * 0.04;

  let ic = 0;
  let tw = box.w;
  let th = box.h;
  if (icon && main) {
    if (row) {
      ic = Math.min(box.h * 0.92, box.w * 0.34);
      tw = box.w - ic - gap * 2;
    } else {
      ic = Math.min(box.h * (subs.length ? 0.38 : 0.46), box.w * 0.62);
      th = box.h - ic - gap;
    }
  } else if (icon) {
    ic = Math.min(box.w, box.h) * 0.92;
  }

  let best = { fs: 0, fs2: 0, lines: [] };
  if (main) {
    const lh = theme.lh;
    const subUnits = Math.max(0, ...subs.map((s) => subWidth(s, theme))) / 0.9;
    for (let n = 1; n <= 3; n++) {
      const ls = wrap(main, n, theme);
      if (!ls) continue;
      const units = Math.max(...ls.map((l) => emWidth(l, theme)));
      let fs = Math.min(tw / units, (row ? box.h : th) * (theme.fsMax || 0.62), Math.min(w, h) * (shape === 'pill' ? 0.52 : 0.36));
      for (let pass = 0; pass < 2; pass++) {
        const fs2 = subs.length ? Math.min(fs * 0.5, tw / subUnits) : 0;
        const need = n * fs * lh + subs.length * fs2 * 1.25;
        if (need > th) fs *= th / need;
      }
      const fs2 = subs.length ? Math.min(fs * 0.5, tw / subUnits) : 0;
      if (fs > best.fs * 1.04) best = { fs, fs2, lines: ls };
    }
  }
  return { box, row, ic, tw, th, main: best.lines, subs, fs: best.fs, fs2: best.fs2, icon };
}

const ptOf = (mm) => (mm * 72) / 25.4;

/** Smallest headline size in pt for a sticker, to warn about unreadable text. */
export function headlinePt(sticker, theme) {
  const t = typeset(sticker, theme);
  return t.fs ? ptOf(t.fs) : Infinity;
}

/** Fill in size, shape and colour for every sticker, and repeat copies. */
export function expand(doc, theme) {
  const out = [];
  const list = Array.isArray(doc.stickers) ? doc.stickers : [];
  list.forEach((s, index) => {
    if (!s || typeof s !== 'object') return;
    const shape = SHAPES.includes(s.shape) ? s.shape : 'circle';
    const w = num(s.size, 36, RANGE.size);
    const h = num(s.height, defaultHeight(shape, w), RANGE.size);
    const count = Math.round(num(s.count, 1, RANGE.count));
    for (let copy = 0; copy < count; copy++) {
      out.push({
        shape,
        w,
        h,
        text: typeof s.text === 'string' ? s.text : '',
        icon: typeof s.icon === 'string' ? s.icon : '',
        color: s.color,
        index,
        copy,
        seed: index * 7 + copy * 3 + 1,
      });
    }
  });
  return out;
}

/**
 * Pack stickers onto sheets: first-fit decreasing height on shelves.
 * Each row is centred, and each sheet's block is centred vertically.
 * Returns an array of sheets; each holds items with x, y (centre) in mm.
 */
export function pack(items, paperId, { offset, gap, margin }) {
  const paper = PAPERS[paperId];
  const areaW = paper.w - 2 * margin;
  const areaH = paper.h - 2 * margin;
  const foot = (it) => ({ fw: it.w + 2 * offset, fh: it.h + 2 * offset });
  const order = items
    .map((it, i) => ({ it, i, ...foot(it) }))
    .sort((a, b) => b.fh - a.fh || b.fw - a.fw || a.i - b.i);
  const sheets = [];
  for (const entry of order) {
    if (entry.fw > areaW + 1e-6 || entry.fh > areaH + 1e-6) {
      throw new Error(`a ${entry.it.w} by ${entry.it.h} mm sticker does not fit a ${paper.label} sheet with ${margin} mm margins; reduce its size`);
    }
    let placed = false;
    for (const sheet of sheets) {
      for (const shelf of sheet.shelves) {
        if (entry.fh <= shelf.h + 1e-6 && shelf.used + (shelf.items.length ? gap : 0) + entry.fw <= areaW + 1e-6) {
          shelf.used += (shelf.items.length ? gap : 0) + entry.fw;
          shelf.items.push(entry);
          placed = true;
          break;
        }
      }
      if (placed) break;
      const usedH = sheet.shelves.reduce((a, s) => a + s.h, 0) + gap * sheet.shelves.length;
      if (usedH + entry.fh <= areaH + 1e-6) {
        sheet.shelves.push({ h: entry.fh, used: entry.fw, items: [entry] });
        placed = true;
        break;
      }
    }
    if (!placed) sheets.push({ shelves: [{ h: entry.fh, used: entry.fw, items: [entry] }] });
  }
  return sheets.map((sheet) => {
    const blockH = sheet.shelves.reduce((a, s) => a + s.h, 0) + gap * (sheet.shelves.length - 1);
    let y = margin + (areaH - blockH) / 2;
    const placed = [];
    for (const shelf of sheet.shelves) {
      let x = margin + (areaW - shelf.used) / 2;
      for (const { it, fw } of shelf.items) {
        placed.push({ ...it, x: x + fw / 2, y: y + shelf.h / 2 });
        x += fw + gap;
      }
      y += shelf.h + gap;
    }
    placed.sort((a, b) => a.index - b.index || a.copy - b.copy);
    return { items: placed, fill: sheet.shelves.reduce((a, s) => a + s.items.reduce((b, e) => b + e.fw * e.fh, 0), 0) / (paper.w * paper.h) };
  });
}
