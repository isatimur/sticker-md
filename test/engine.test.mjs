// Engine tests: validation, shapes, packing, rendering, cut lines, direction, schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, LIMITS, REQUIRED, MAX_STICKERS } from '../skills/sticker-md/scripts/lib/validate.mjs';
import { renderSheet, renderPreview, renderCutlines, plan } from '../skills/sticker-md/scripts/lib/render.mjs';
import { esc, textDir, langDir } from '../skills/sticker-md/scripts/lib/text.mjs';
import { PAPERS, PAPER_IDS } from '../skills/sticker-md/scripts/lib/papers.mjs';
import { THEMES, THEME_IDS } from '../skills/sticker-md/scripts/themes/index.mjs';
import { SHAPES, outline } from '../skills/sticker-md/scripts/lib/shapes.mjs';
import { COLOR_NAMES, swatch } from '../skills/sticker-md/scripts/lib/color.mjs';
import { RANGE, expand, pack, typeset } from '../skills/sticker-md/scripts/lib/layout.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const examples = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json'));
const load = (f) => JSON.parse(fs.readFileSync(path.join(root, 'examples', f), 'utf8'));
const base = { title: 'Set', stickers: [{ shape: 'circle', text: 'Hi', icon: '🌟', size: 30 }] };
const mixed = {
  title: 'Mixed',
  stickers: [
    { shape: 'circle', text: 'A', size: 40 },
    { shape: 'pill', text: 'Pill', size: 50, height: 12, count: 3 },
    { shape: 'star', text: 'S', size: 30 },
    { shape: 'rounded', text: 'R', size: 25, count: 4 },
  ],
};

test('there are at least five examples, and every example is valid', () => {
  assert.ok(examples.length >= 5);
  for (const f of examples) {
    const { errors, warnings } = validate(load(f));
    assert.deepEqual(errors, [], f);
    assert.deepEqual(warnings, [], `${f}: ${warnings.join('; ')}`);
  }
});

test('validate: required fields, unknown fields, limits, enums', () => {
  assert.deepEqual(validate(base), { errors: [], warnings: [] });
  assert.match(validate({ stickers: base.stickers }).errors.join(), /"title" is required/);
  assert.match(validate({ title: 'x' }).errors.join(), /"stickers" is required/);
  assert.match(validate({ title: 'x', stickers: [] }).errors.join(), /"stickers" is required/);
  assert.match(validate({ ...base, colour: 'red' }).errors.join(), /unknown field "colour"/);
  assert.match(validate({ ...base, title: 'x'.repeat(81) }).errors.join(), /81 characters; the limit is 80/);
  assert.match(validate({ ...base, theme: 'neon' }).errors.join(), /"theme" is "neon"/);
  assert.match(validate({ ...base, paper: 'a3' }).errors.join(), /"paper" is "a3"/);
  assert.match(validate({ ...base, lang: 'english!' }).errors.join(), /"lang"/);
  assert.match(validate({ ...base, offset: 50 }).errors.join(), /"offset" is 50; use a value from 0 to 6/);
  assert.match(validate({ ...base, cutlines: 'yes' }).errors.join(), /"cutlines" must be true or false/);
  assert.match(validate([]).errors.join(), /one JSON object/);
  assert.match(validate(null).errors.join(), /one JSON object/);
});

test('validate: sticker fields name the sticker and say how to fix it', () => {
  const bad = (s) => validate({ title: 'T', stickers: [s] }).errors.join();
  assert.match(bad({ shape: 'hexagon', text: 'x' }), /stickers\[0\]\.shape is "hexagon"; use one of: circle/);
  assert.match(bad({ text: 'x', size: 2 }), /stickers\[0\]\.size is 2/);
  assert.match(bad({ text: 'x', count: 1.5 }), /whole number/);
  assert.match(bad({ text: 'x', count: 500 }), /count is 500/);
  assert.match(bad({ text: 'x', color: 'red;x' }), /color is "red;x"; use a name/);
  assert.match(bad({ text: 'x', color: '#12' }), /color/);
  assert.match(bad({ text: 'x'.repeat(61) }), /61 characters; the limit is 60/);
  assert.match(bad({ icon: '🌟'.repeat(13) }), /icon has 13 characters/);
  assert.match(bad({ text: 'a\nb\nc\nd' }), /more than 3 lines/);
  assert.match(bad({ shape: 'circle' }), /needs "text", "icon", or both/);
  assert.match(bad({ text: 'x', extra: 1 }), /unknown field "extra"/);
  assert.match(bad({ text: 5 }), /text must be text/);
  assert.match(bad('circle'), /must be an object/);
  assert.match(bad({ text: 'x', size: 200 }), /size is 200/);
  assert.match(validate({ title: 'T', stickers: Array.from({ length: MAX_STICKERS + 1 }, () => ({ text: 'x' })) }).errors.join(), /limit is 60/);
});

test('validate: a sticker too big for the sheet is an error; tiny text is a warning', () => {
  const big = validate({ title: 'T', paper: 'letter', margin: 30, stickers: [{ text: 'x', size: 180, height: 180 }] });
  assert.match(big.errors.join(), /does not fit a US Letter sheet/);
  const tiny = validate({ title: 'T', stickers: [{ shape: 'circle', size: 12, text: 'A rather long label here' }] });
  assert.deepEqual(tiny.errors, []);
  assert.match(tiny.warnings.join(), /will print its text at about/);
});

test('limits count characters, not UTF-16 units', () => {
  assert.deepEqual(validate({ title: 'T', stickers: [{ icon: '🌱'.repeat(12) }] }).errors, []);
  assert.equal(validate({ title: 'T', stickers: [{ icon: '🌱'.repeat(13) }] }).errors.length, 1);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/sticker-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/sticker-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/sticker-md.schema.json to skills/sticker-md/schema.json');
  const schema = JSON.parse(a);
  const item = schema.properties.stickers.items.properties;
  assert.deepEqual(schema.properties.theme.enum, THEME_IDS);
  assert.deepEqual(schema.properties.paper.enum, PAPER_IDS);
  assert.deepEqual(item.shape.enum, SHAPES);
  assert.deepEqual(item.color.oneOf[0].enum, COLOR_NAMES);
  assert.deepEqual(schema.required, REQUIRED);
  assert.equal(schema.properties.title.maxLength, LIMITS.title);
  assert.equal(item.text.maxLength, LIMITS.text);
  assert.equal(item.icon.maxLength, LIMITS.icon);
  assert.equal(schema.properties.stickers.maxItems, MAX_STICKERS);
  assert.deepEqual([item.size.minimum, item.size.maximum], RANGE.size);
  assert.deepEqual([item.height.minimum, item.height.maximum], RANGE.size);
  assert.deepEqual([item.count.minimum, item.count.maximum], RANGE.count);
  for (const k of ['offset', 'gap', 'margin']) {
    assert.deepEqual([schema.properties[k].minimum, schema.properties[k].maximum], RANGE[k], k);
  }
});

/** Bounding box of the numbers in a polygon path. */
function bbox(d) {
  const n = d.match(/-?\d+(\.\d+)?/g).map(Number);
  const xs = n.filter((_, i) => i % 2 === 0);
  const ys = n.filter((_, i) => i % 2 === 1);
  return { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}

test('shapes: every shape gives a closed path, and the offset grows it on every side', () => {
  for (const shape of SHAPES) {
    const d0 = outline(shape, 40, shape === 'pill' ? 12 : 40, 0, 3);
    assert.match(d0, /^M/);
    assert.match(d0, /Z$/);
    assert.doesNotMatch(d0, /NaN|undefined/);
  }
  for (const shape of ['star', 'badge', 'diecut']) {
    const a = bbox(outline(shape, 40, 40, 0, 5));
    const b = bbox(outline(shape, 40, 40, 2, 5));
    assert.ok(b.w > a.w + 3 && b.w < a.w + 4.5, `${shape} width ${a.w} -> ${b.w}`);
    assert.ok(b.h > a.h + 3 && b.h < a.h + 4.5, `${shape} height ${a.h} -> ${b.h}`);
  }
  assert.match(outline('circle', 40, 40, 2), /^M-22 0A22 22/);
  assert.match(outline('pill', 40, 12, 1.5), /A7\.5 7\.5/);
  assert.notEqual(outline('diecut', 40, 40, 0, 1), outline('diecut', 40, 40, 0, 2), 'each seed has its own wobble');
});

test('layout: copies expand, defaults fill in, and bad numbers fall back', () => {
  const items = expand({ stickers: [{ shape: 'pill', size: 40, count: 3, text: 'a' }, { text: 'b', size: 'wide' }] });
  assert.equal(items.length, 4);
  assert.equal(items[0].h, 12);
  assert.equal(items[3].w, 36);
  assert.equal(items[3].shape, 'circle');
});

test('layout: packing keeps every sticker inside the margins and apart', () => {
  for (const paper of PAPER_IDS) {
    const { sheets, offset, gap, margin } = plan(mixed, paper);
    const p = PAPERS[paper];
    for (const sheet of sheets) {
      const boxes = sheet.items.map((it) => ({ l: it.x - it.w / 2 - offset, r: it.x + it.w / 2 + offset, t: it.y - it.h / 2 - offset, b: it.y + it.h / 2 + offset }));
      for (const [i, a] of boxes.entries()) {
        assert.ok(a.l >= margin - 1e-6 && a.r <= p.w - margin + 1e-6 && a.t >= margin - 1e-6 && a.b <= p.h - margin + 1e-6, `${paper}: inside the margins`);
        for (const b of boxes.slice(i + 1)) {
          const apart = a.r + gap <= b.l + 1e-6 || b.r + gap <= a.l + 1e-6 || a.b + gap <= b.t + 1e-6 || b.b + gap <= a.t + 1e-6;
          assert.ok(apart, `${paper}: stickers keep ${gap} mm apart`);
        }
      }
    }
  }
});

test('layout: too many stickers spill onto more sheets, and an oversize sticker throws', () => {
  const many = { title: 'M', stickers: [{ shape: 'rounded', size: 90, height: 120, text: 'x', count: 6 }] };
  assert.equal(plan(many, 'a4').sheets.length, 2);
  const total = plan(many, 'a4').sheets.reduce((a, s) => a + s.items.length, 0);
  assert.equal(total, 6);
  assert.throws(() => pack(expand({ stickers: [{ size: 180, text: 'x' }] }), 'a4', { offset: 1.5, gap: 3, margin: 30 }), /does not fit a A4 sheet/);
});

test('layout: text fits the content box, and a long headline wraps to more lines', () => {
  const theme = THEMES.kawaii;
  const short = typeset({ shape: 'circle', w: 40, h: 40, text: 'Hi', icon: '' }, theme);
  const long = typeset({ shape: 'circle', w: 40, h: 40, text: 'Super duper reader of books', icon: '' }, theme);
  assert.equal(short.main.length, 1);
  assert.ok(long.main.length >= 2);
  assert.ok(short.fs > long.fs);
  const row = typeset({ shape: 'pill', w: 50, h: 15, text: 'Monday', icon: '📅' }, theme);
  assert.equal(row.row, true);
  const cjk = typeset({ shape: 'circle', w: 40, h: 40, text: '週末の種の交換会', icon: '' }, theme);
  assert.ok(cjk.main.length >= 1 && cjk.fs > 0);
});

test('render: one section per sheet, the right page size, theme CSS, fit script', () => {
  for (const theme of THEME_IDS) {
    for (const paper of PAPER_IDS) {
      const html = renderSheet(mixed, { theme, paper });
      const p = PAPERS[paper];
      assert.match(html, new RegExp(`@page\\{size:${p.w}mm ${p.h}mm;margin:0\\}`));
      assert.equal((html.match(/<section class="sheet /g) || []).length, plan(mixed, paper).sheets.length);
      assert.equal((html.match(/<div class="sticker /g) || []).length, 9);
      assert.match(html, new RegExp(`theme-${theme}`));
      assert.match(html, /data-fit="pending"/);
      assert.match(html, /<title>Mixed<\/title>/);
    }
  }
});

test('render: options override the document; unknown theme and paper throw', () => {
  assert.match(renderSheet({ ...base, theme: 'holo' }), /theme-holo/);
  assert.match(renderSheet({ ...base, theme: 'holo' }, { theme: 'retro' }), /class="sheet theme-retro"/);
  assert.throws(() => renderSheet(base, { theme: 'neon' }), /unknown theme/);
  assert.throws(() => renderSheet(base, { paper: 'a3' }), /unknown paper/);
  assert.doesNotMatch(renderSheet(base, { webfonts: false }), /fonts\.googleapis/);
  assert.match(renderSheet(base), /fonts\.googleapis/);
});

test('render: the cut-line layer is there, one path per sticker, and the toggle starts off', () => {
  const html = renderSheet(mixed);
  const layer = html.match(/<svg class="cutlines"[^>]*>(.*?)<\/svg>/s)[1];
  assert.equal((layer.match(/<path /g) || []).length, 9);
  assert.match(html, /<input type="checkbox" id="cuts" class="cut-toggle">/);
  assert.match(renderSheet(mixed, { cutlines: true }), /class="cut-toggle" checked>/);
  assert.match(renderSheet({ ...mixed, cutlines: true }), /class="cut-toggle" checked>/);
  assert.match(renderSheet({ ...mixed, cutlines: true }, { cutlines: false }), /class="cut-toggle">/);
  assert.match(html, /<label for="cuts">Show cut lines<\/label>/);
});

test('cut lines: one SVG per sheet, real size in mm, the offset moves the line out', () => {
  const [svg] = renderCutlines(base, { paper: 'letter' });
  assert.match(svg, /width="215\.9mm" height="279\.4mm" viewBox="0 0 215\.9 279\.4"/);
  assert.match(svg, /<path id="sticker-1-1" transform="translate\(/);
  const r = (offset) => Number(renderCutlines({ ...base, offset }, { paper: 'a4' })[0].match(/A([\d.]+) /)[1]);
  assert.equal(r(0), 15);
  assert.equal(r(2.5), 17.5);
  const many = { title: 'M', stickers: [{ shape: 'rounded', size: 90, height: 120, text: 'x', count: 6 }] };
  assert.equal(renderCutlines(many, { paper: 'a4' }).length, plan(many, 'a4').sheets.length);
  assert.match(renderCutlines({ ...base, title: '<b>&' })[0], /<title>&lt;b&gt;&amp;: cut lines/);
});

test('preview: one sheet per theme, with labels', () => {
  const html = renderPreview(base);
  assert.equal((html.match(/<figure class="preview">/g) || []).length, THEME_IDS.length);
  for (const id of THEME_IDS) assert.match(html, new RegExp(`${id} <span>· ${esc(THEMES[id].label)}`));
  assert.equal((renderPreview(base, { themes: ['holo', 'retro', 'planner'] }).match(/<figure/g) || []).length, 3);
});

test('colours: names resolve per theme, hex values pass, anything else falls back', () => {
  for (const theme of Object.values(THEMES)) {
    for (const name of COLOR_NAMES) {
      const c = swatch(theme, name, 0);
      for (const k of ['fill', 'text', 'accent', 'light']) assert.match(c[k], /^#[0-9a-f]{6}$/, `${theme.id}.${name}.${k}`);
      assert.equal(c.stops.length, 5);
      assert.equal(c.stripes.length, 3);
    }
  }
  assert.equal(swatch(THEMES.kawaii, '#FF8800', 0).fill, '#ff8800');
  assert.equal(swatch(THEMES.kawaii, '#ffffff', 0).text, '#17181b', 'dark text on a light colour');
  assert.equal(swatch(THEMES.kawaii, '#000000', 0).text, '#ffffff', 'light text on a dark colour');
  assert.equal(swatch(THEMES.kawaii, 'red;x', 2).fill, THEMES.kawaii.palette.orange.fill);
  assert.equal(swatch(THEMES.kawaii, undefined, 8).fill, THEMES.kawaii.palette.pink.fill, 'colours cycle');
  const html = renderSheet({ title: 'T', stickers: [{ text: 'x', color: 'red;background:url(x)' }] });
  assert.doesNotMatch(html, /url\(x\)/);
});

test('right-to-left and non-Latin text', () => {
  assert.equal(textDir('مرحبا'), 'rtl');
  assert.equal(textDir('שלום'), 'rtl');
  assert.equal(textDir('123 hello'), 'ltr');
  assert.equal(textDir('123'), 'auto');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('fa-IR'), 'rtl');
  assert.equal(langDir('pt-BR'), 'ltr');
  const doc = { title: 'ملصقات السبت', lang: 'ar', stickers: [{ shape: 'pill', size: 50, text: 'مرحبا بالجميع', icon: '🌱' }] };
  assert.deepEqual(validate(doc).errors, []);
  const html = renderSheet(doc);
  assert.match(html, /<html lang="ar" dir="rtl"/);
  assert.match(html, /<div class="content row" dir="rtl"/);
  assert.match(html, /<span class="ln" dir="auto">مرحبا بالجميع<\/span>/);
  const he = renderSheet({ title: 'T', stickers: [{ text: 'שלום עולם' }] });
  assert.match(he, /<div class="content" dir="rtl"/);
  for (const text of ['週末の種の交換会', 'Привет, мир', 'Crème brûlée à São Tomé', '안녕하세요 친구들']) {
    const out = renderSheet({ title: 'T', stickers: [{ text, size: 40 }] });
    assert.match(out, new RegExp(text.split(' ')[0].slice(0, 2)));
    assert.deepEqual(validate({ title: 'T', stickers: [{ text, size: 40 }] }).errors, []);
  }
});

test('every theme has an id, label, mood, fonts, a full palette, art and scoped CSS', () => {
  for (const [id, t] of Object.entries(THEMES)) {
    assert.equal(t.id, id);
    for (const k of ['label', 'mood', 'css']) assert.equal(typeof t[k], 'string', `${id}.${k}`);
    assert.ok(Array.isArray(t.fonts) && t.fonts.length === 2, `${id}: a display and a second font`);
    assert.equal(typeof t.art, 'function');
    assert.ok(t.cw > 0.3 && t.lh >= 1);
    for (const name of COLOR_NAMES) assert.match(t.palette[name].fill, /^#[0-9a-f]{6}$/i, `${id}.${name}`);
    for (const rule of t.css.split('}').map((r) => r.trim()).filter(Boolean)) {
      assert.match(rule, new RegExp(`^\\.theme-${id}`), `${id}: scope every rule to .theme-${id}: ${rule.slice(0, 60)}`);
    }
  }
});
