// Validate a sticker document. Zero dependencies: this mirrors schema/sticker-md.schema.json,
// and test/engine.test.mjs keeps the two in step.

import { THEME_IDS, THEMES, DEFAULT_THEME } from '../themes/index.mjs';
import { PAPER_IDS, PAPERS, DEFAULT_PAPER } from './papers.mjs';
import { SHAPES } from './shapes.mjs';
import { COLOR_NAMES, HEX } from './color.mjs';
import { charCount } from './text.mjs';
import { DEFAULTS, RANGE, expand, pack, headlinePt } from './layout.mjs';

export const LIMITS = { title: 80, text: 60, icon: 12 };
export const REQUIRED = ['title', 'stickers'];
export const MAX_STICKERS = 60;
export const MAX_TOTAL = 300;
const FIELDS = ['$schema', 'title', 'stickers', 'theme', 'paper', 'lang', 'offset', 'gap', 'margin', 'cutlines'];
const STICKER_FIELDS = ['shape', 'text', 'icon', 'size', 'height', 'color', 'count'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const MIN_PT = 6;

function numberIn(value, [lo, hi], where, errors, { integer = false } = {}) {
  if (typeof value !== 'number' || !Number.isFinite(value)) errors.push(`${where} must be a number`);
  else if (integer && !Number.isInteger(value)) errors.push(`${where} must be a whole number`);
  else if (value < lo || value > hi) errors.push(`${where} is ${value}; use a value from ${lo} to ${hi}`);
}

/** Check a document. Returns { errors, warnings }; errors block rendering. */
export function validate(doc) {
  const errors = [];
  const warnings = [];
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    return { errors: ['the file must hold one JSON object'], warnings };
  }
  for (const key of Object.keys(doc)) {
    if (!FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${FIELDS.slice(1).join(', ')})`);
  }
  if (typeof doc.title !== 'string' || doc.title.trim() === '') errors.push('"title" is required and must be non-empty text');
  for (const key of ['$schema', 'theme', 'paper', 'lang']) {
    if (doc[key] !== undefined && typeof doc[key] !== 'string') errors.push(`"${key}" must be text`);
  }
  if (typeof doc.title === 'string' && charCount(doc.title) > LIMITS.title) {
    errors.push(`"title" has ${charCount(doc.title)} characters; the limit is ${LIMITS.title}`);
  }
  if (typeof doc.theme === 'string' && !THEME_IDS.includes(doc.theme)) {
    errors.push(`"theme" is "${doc.theme}"; use one of: ${THEME_IDS.join(', ')}`);
  }
  if (typeof doc.paper === 'string' && !PAPER_IDS.includes(doc.paper)) {
    errors.push(`"paper" is "${doc.paper}"; use one of: ${PAPER_IDS.join(', ')}`);
  }
  if (typeof doc.lang === 'string' && !LANG.test(doc.lang)) {
    errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "pt-BR" or "ar"`);
  }
  for (const key of ['offset', 'gap', 'margin']) {
    if (doc[key] !== undefined) numberIn(doc[key], RANGE[key], `"${key}"`, errors);
  }
  if (doc.cutlines !== undefined && typeof doc.cutlines !== 'boolean') errors.push('"cutlines" must be true or false');

  if (!Array.isArray(doc.stickers) || doc.stickers.length === 0) {
    errors.push('"stickers" is required and must be a list with at least one sticker');
    return { errors, warnings };
  }
  if (doc.stickers.length > MAX_STICKERS) errors.push(`"stickers" has ${doc.stickers.length} entries; the limit is ${MAX_STICKERS}. Use "count" to repeat a sticker.`);
  doc.stickers.forEach((s, i) => {
    const at = `stickers[${i}]`;
    if (!s || typeof s !== 'object' || Array.isArray(s)) {
      errors.push(`${at} must be an object`);
      return;
    }
    for (const key of Object.keys(s)) {
      if (!STICKER_FIELDS.includes(key)) errors.push(`${at}: unknown field "${key}" (allowed: ${STICKER_FIELDS.join(', ')})`);
    }
    if (s.shape !== undefined && !SHAPES.includes(s.shape)) errors.push(`${at}.shape is "${s.shape}"; use one of: ${SHAPES.join(', ')}`);
    for (const key of ['text', 'icon']) {
      if (s[key] !== undefined && typeof s[key] !== 'string') errors.push(`${at}.${key} must be text`);
      else if (typeof s[key] === 'string' && charCount(s[key]) > LIMITS[key]) {
        errors.push(`${at}.${key} has ${charCount(s[key])} characters; the limit is ${LIMITS[key]}`);
      }
    }
    if (typeof s.text === 'string' && s.text.split('\n').filter((l) => l.trim()).length > 3) {
      errors.push(`${at}.text has more than 3 lines; use one headline and up to two small lines`);
    }
    if ((typeof s.text !== 'string' || s.text.trim() === '') && (typeof s.icon !== 'string' || s.icon.trim() === '')) {
      errors.push(`${at} needs "text", "icon", or both`);
    }
    if (s.size !== undefined) numberIn(s.size, RANGE.size, `${at}.size`, errors);
    if (s.height !== undefined) numberIn(s.height, RANGE.size, `${at}.height`, errors);
    if (s.count !== undefined) numberIn(s.count, RANGE.count, `${at}.count`, errors, { integer: true });
    if (s.color !== undefined && !(typeof s.color === 'string' && (COLOR_NAMES.includes(s.color) || HEX.test(s.color)))) {
      errors.push(`${at}.color is ${JSON.stringify(s.color)}; use a name (${COLOR_NAMES.join(', ')}) or a hex colour such as "#ffcc00"`);
    }
  });
  if (errors.length) return { errors, warnings };

  // Layout checks need a valid document.
  const items = expand(doc);
  if (items.length > MAX_TOTAL) errors.push(`the sheet set holds ${items.length} stickers with copies; the limit is ${MAX_TOTAL}`);
  const paperId = doc.paper || DEFAULT_PAPER;
  const offset = doc.offset ?? DEFAULTS.offset;
  const gap = doc.gap ?? DEFAULTS.gap;
  const margin = doc.margin ?? DEFAULTS.margin;
  const paper = PAPERS[paperId];
  const areaW = paper.w - 2 * margin;
  const areaH = paper.h - 2 * margin;
  doc.stickers.forEach((s, i) => {
    const it = items.find((x) => x.index === i);
    if (it && (it.w + 2 * offset > areaW || it.h + 2 * offset > areaH)) {
      errors.push(`stickers[${i}] is ${it.w} by ${it.h} mm; with the offset and margins it does not fit a ${paper.label} sheet. Reduce its size.`);
    }
  });
  if (errors.length) return { errors, warnings };

  const theme = THEMES[doc.theme || DEFAULT_THEME];
  doc.stickers.forEach((s, i) => {
    const it = items.find((x) => x.index === i);
    const pt = headlinePt(it, theme);
    if (Number.isFinite(pt) && pt < MIN_PT) {
      warnings.push(`stickers[${i}] ("${String(s.text).split('\n')[0].slice(0, 24)}") will print its text at about ${pt.toFixed(1)} pt. Use a bigger size or fewer words.`);
    }
  });
  const sheets = pack(items, paperId, { offset, gap, margin });
  if (sheets.length > 6) warnings.push(`the set needs ${sheets.length} sheets of ${paper.label}. Check "count" values.`);
  return { errors, warnings };
}
