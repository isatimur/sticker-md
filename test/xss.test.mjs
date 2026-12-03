// Every piece of user text must reach the page escaped. Three layers:
//   1. known attack strings in every field, theme and paper;
//   2. the markup of an attack document has the same tags as a harmless twin;
//   3. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderSheet, renderPreview, renderCutlines } from '../skills/sticker-md/scripts/lib/render.mjs';
import { THEME_IDS } from '../skills/sticker-md/scripts/themes/index.mjs';
import { PAPER_IDS } from '../skills/sticker-md/scripts/lib/papers.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '</div><b onmouseover=alert(1)>bold</b>',
  '&lt;script&gt; already escaped &amp; stays text',
];

/** The tag names in a page. Text that is escaped adds none. */
const tags = (html) => [...html.matchAll(/<([a-z][a-z0-9]*)/gi)].map((m) => m[1].toLowerCase());
const tagSet = (html) => [...new Set(tags(html))].sort();

/** The only <script> is the fit script; no tag carries an on* handler or a javascript: URL. */
function assertSafe(html, label) {
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    const bare = tag.replace(/"[^"]*"/g, '""');
    assert.doesNotMatch(bare, /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
    assert.doesNotMatch(tag, /javascript:/i, `${label}: javascript: URL in a tag`);
  }
  assert.doesNotMatch(html, /<(img|iframe|b|object|embed|link rel="import")\b/i, `${label}: injected tag`);
}

/** An attack document and its harmless twin: same shape, plain text. */
const pair = (attack, field) => {
  const make = (v) => ({
    title: field === 'title' ? v : 'Title',
    stickers: [
      { shape: 'pill', size: 50, text: field === 'text' ? `${v}\nsub` : 'Hi\nsub', icon: field === 'icon' ? v : 'x' },
      { shape: 'star', size: 30, text: 'Star' },
    ],
  });
  return [make(attack), make('plain')];
};

test('attack strings in every field, theme and paper are escaped', () => {
  for (const attack of ATTACKS) {
    for (const field of ['title', 'text', 'icon']) {
      const [evil, plain] = pair(attack, field);
      for (const theme of THEME_IDS) {
        for (const paper of PAPER_IDS) {
          const label = `${field}/${theme}/${paper}: ${attack}`;
          const html = renderSheet(evil, { theme, paper });
          assertSafe(html, label);
          assert.deepEqual(tagSet(html), tagSet(renderSheet(plain, { theme, paper })), `${label}: same tag names as a plain twin`);
        }
      }
    }
  }
});

test('hostile colours and numbers never reach a style or attribute', () => {
  const doc = {
    title: 'T',
    offset: '1;x',
    gap: '</style>',
    margin: { a: 1 },
    stickers: [
      { text: 'x', color: 'red;background:url(//evil)', size: '40;x', height: '</svg>', shape: '"><script>', count: '3;x' },
      { text: 'y', color: '"><script>alert(1)</script>' },
    ],
  };
  for (const theme of THEME_IDS) {
    const html = renderSheet(doc, { theme });
    assertSafe(html, theme);
    assert.doesNotMatch(html, /evil|url\(\/\//);
  }
});

test('the lang attribute cannot break out of its quotes', () => {
  const html = renderSheet({ title: 'T', lang: 'en" onload="alert(1)', stickers: [{ text: 'x' }] });
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assertSafe(html, 'lang');
});

test('preview, toolbar and cut-line files escape too', () => {
  const doc = { title: ATTACKS[0], stickers: [{ text: ATTACKS[1], icon: ATTACKS[2] }, { shape: 'pill', text: ATTACKS[3] }] };
  assertSafe(renderPreview(doc), 'preview');
  assertSafe(renderSheet(doc, { cutlines: true }), 'toolbar');
  for (const svg of renderCutlines(doc)) {
    assert.doesNotMatch(svg, /<script|onerror|onload/i);
    assert.equal(tags(svg).includes('script'), false);
  }
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '\n', '- ', 'مرحبا', 'שלום', '種', '🌱', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261203;
  const CASES = 300;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  const shapes = ['circle', 'rounded', 'pill', 'star', 'badge', 'diecut'];
  for (let i = 0; i < CASES; i++) {
    const doc = {
      title: text(10),
      stickers: [
        { shape: shapes[i % shapes.length], size: 40, text: text(14), icon: text(3) },
        { shape: shapes[(i + 3) % shapes.length], size: 30, text: text(8) },
      ],
    };
    const theme = THEME_IDS[i % THEME_IDS.length];
    try {
      const html = renderSheet(doc, { theme });
      assertSafe(html, `case ${i}`);
      const plain = { title: 'x', stickers: [{ shape: doc.stickers[0].shape, size: 40, text: 'a', icon: 'b' }, { shape: doc.stickers[1].shape, size: 30, text: 'a' }] };
      // Text lines and sub-lines add spans, but never any other tag name.
      const allowed = new Set(tags(renderSheet(plain, { theme })).concat(['span']));
      for (const t of tags(html)) assert.ok(allowed.has(t), `unexpected <${t}>`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});
