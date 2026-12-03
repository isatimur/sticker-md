// Render a sticker document to one self-contained, print-ready HTML file,
// and to cut-line SVG files for cutting machines.
//
// Each sheet is one page. Each sticker is a positioned box with an SVG shape
// behind it and live text on top, so right-to-left and CJK text work.
// A cut-line layer sits on each sheet; a checkbox (no script) shows it.
// A small inline script shrinks text that does not fit (data-fit on <html>).

import { esc, langDir, textDir } from './text.mjs';
import { PAPERS, DEFAULT_PAPER } from './papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';
import { outline } from './shapes.mjs';
import { swatch } from './color.mjs';
import { DEFAULTS, RANGE, num, expand, pack, typeset } from './layout.mjs';

export const CUT_COLOR = '#ff1a8c';

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#cfd2d8;min-height:100vh;font:14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1c1d21}
.cut-toggle{position:fixed;left:0;top:0;width:1px;height:1px;opacity:0}
.bar{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:8px 20px;align-items:center;justify-content:space-between;padding:12px 20px;background:#1c1d21;color:#fff}
.bar strong{font-weight:650}
.bar span{color:#b9bcc4;margin-inline-start:10px}
.bar label{display:inline-flex;gap:10px;align-items:center;cursor:pointer;font-weight:600}
.bar label::before{content:"";width:18px;height:18px;border-radius:5px;border:2px solid #fff;background:transparent}
.cut-toggle:checked + .bar label::before{background:${CUT_COLOR};border-color:${CUT_COLOR};box-shadow:inset 0 0 0 3px #1c1d21}
.cut-toggle:focus-visible + .bar label{outline:3px solid ${CUT_COLOR};outline-offset:4px;border-radius:4px}
.sheets{display:flex;flex-direction:column;align-items:center;gap:28px;padding:28px 16px 48px}
.sheet{position:relative;flex:none;width:var(--w);height:var(--h);background:var(--backing,#fff);box-shadow:0 1px 2px rgba(0,0,0,.1),0 16px 40px rgba(0,0,0,.2);direction:ltr;overflow:hidden}
.sticker{position:absolute}
.art{position:absolute;overflow:visible;pointer-events:none}
.content{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:calc(var(--fs,2mm) * .12)}
.content.row{flex-direction:row;gap:calc(var(--ic,2mm) * .2)}
.ic{display:block;flex:none;height:1em;font-size:var(--ic);line-height:1;color:var(--ink);font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Segoe UI Symbol",sans-serif}
.txt{display:flex;flex-direction:column;align-items:stretch;align-self:stretch;min-width:0;max-width:100%}
.row .txt{flex:1 1 0;align-self:center}
.ln{display:block;width:100%;white-space:nowrap;color:var(--ink);font-size:calc(var(--fs) * var(--s,1));line-height:var(--lh,1.05)}
.sub{display:block;width:100%;white-space:nowrap;color:var(--ink);font-size:calc(var(--fs2) * var(--s,1));line-height:1.25;margin-top:.18em}
.cutlines{position:absolute;left:0;top:0;width:100%;height:100%;display:none;pointer-events:none}
.cutlines path{fill:none;stroke:${CUT_COLOR};stroke-width:.4;stroke-linejoin:round}
.cut-toggle:checked ~ .sheets .cutlines,.show-cuts .cutlines{display:block}
.preview{display:flex;flex-direction:column;align-items:center;gap:12px}
.preview .sheet{zoom:.5}
.preview figcaption{font:600 14px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1c1d21}
.preview figcaption span{color:#4b4f58;font-weight:400}
.previews{display:flex;flex-wrap:wrap;gap:36px;justify-content:center;align-items:flex-start;padding:36px 16px}
@media screen and (max-width:860px){.sheet{zoom:.88}}
@media screen and (max-width:640px){.sheet{zoom:.62}.bar{padding:10px 14px}}
@media screen and (max-width:430px){.sheet{zoom:.46}}
@media screen and (prefers-color-scheme:dark){.sheet{box-shadow:0 1px 2px rgba(0,0,0,.4),0 16px 40px rgba(0,0,0,.5)}}
@media screen{.art{filter:drop-shadow(0 .5mm .8mm rgba(0,0,0,.28))}}
@media print{
  html,body{background:#fff;width:var(--page-w)}
  .bar,.cut-toggle{display:none}
  .sheets,.previews{display:block;padding:0}
  .sheet{zoom:1;box-shadow:none;background:#fff;break-after:page;page-break-after:always}
  .sheet:last-child{break-after:auto;page-break-after:auto}
}`;

// Shrink the text of any sticker whose words do not fit, in small steps.
// Runs again after web fonts load and before printing.
const FIT_SCRIPT = `(function(){function bad(c){var o=c.querySelectorAll('.ln,.sub');for(var i=0;i<o.length;i++){if(o[i].scrollWidth>o[i].clientWidth+0.5)return true}var x=c.querySelector('.txt');if(!x)return false;var ic=c.querySelector('.ic');var u=x.offsetHeight;if(ic&&!c.classList.contains('row'))u+=ic.offsetHeight+(parseFloat(getComputedStyle(c).rowGap)||0);return u>c.clientHeight+0.5}
function fit(){var n=0;document.querySelectorAll('.sticker').forEach(function(s){var c=s.querySelector('.content');if(!c)return;var k=1;s.style.setProperty('--s','1');while(bad(c)&&k>0.5){k=Math.round((k-0.04)*100)/100;s.style.setProperty('--s',String(k))}s.setAttribute('data-scale',String(k));if(bad(c))n++});document.documentElement.setAttribute('data-fit',n?'overflow':'ok')}
fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);addEventListener('load',fit);addEventListener('beforeprint',fit)})();`;

const f2 = (n) => String(Math.round(n * 100) / 100);
const mm = (n) => `${f2(n)}mm`;

function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function pickPaper(id) {
  const paper = PAPERS[id];
  if (!paper) throw new Error(`unknown paper "${id}"; use one of: ${Object.keys(PAPERS).join(', ')}`);
  return paper;
}

function fontLink(themes) {
  const families = [...new Set(themes.flatMap((t) => t.fonts || []))];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

/** Settings from the document, clamped to safe ranges. */
export function settings(doc) {
  return {
    offset: num(doc.offset, DEFAULTS.offset, RANGE.offset),
    gap: num(doc.gap, DEFAULTS.gap, RANGE.gap),
    margin: num(doc.margin, DEFAULTS.margin, RANGE.margin),
  };
}

/** Pack the document onto sheets. Does not depend on the theme. */
export function plan(doc, paperId) {
  const s = settings(doc);
  const items = expand(doc, { palette: {} });
  return { ...s, sheets: pack(items, paperId, s), count: items.length };
}

function stickerHtml(item, theme, cfg, uid) {
  const { shape, w, h, seed } = item;
  const m = cfg.offset + 2.4;
  const c = swatch(theme, item.color, item.index);
  const t = typeset(item, theme);
  const d = (grow) => outline(shape, w, h, grow, seed);
  const art = theme.art({ id: uid, outline: d, w, h, c, index: item.index, shape, seed });
  const box = t.box;
  const bx = w / 2 + box.dx - box.w / 2;
  const by = h / 2 + box.dy - box.h / 2;
  const dir = textDir(`${item.text}`) === 'auto' ? 'auto' : textDir(item.text);
  const lines = t.main.map((l) => `<span class="ln" dir="auto">${esc(l)}</span>`).join('');
  const subs = t.subs.map((l) => `<span class="sub" dir="auto">${esc(l)}</span>`).join('');
  const txt = lines || subs ? `<span class="txt">${lines}${subs}</span>` : '';
  const ic = t.icon ? `<span class="ic" dir="auto">${esc(t.icon)}</span>` : '';
  return (
    `<div class="sticker shape-${shape}" style="left:${mm(item.x - w / 2)};top:${mm(item.y - h / 2)};width:${mm(w)};height:${mm(h)};--ink:${c.text}">` +
    `<svg class="art" aria-hidden="true" focusable="false" viewBox="${f2(-w / 2 - m)} ${f2(-h / 2 - m)} ${f2(w + 2 * m)} ${f2(h + 2 * m)}" style="left:${mm(-m)};top:${mm(-m)};width:${mm(w + 2 * m)};height:${mm(h + 2 * m)}">` +
    `<path class="edge" d="${d(cfg.offset)}" fill="#fff"/>${art}</svg>` +
    `<div class="content${t.row ? ' row' : ''}" dir="${dir}" style="left:${mm(bx)};top:${mm(by)};width:${mm(box.w)};height:${mm(box.h)};--fs:${mm(t.fs)};--fs2:${mm(t.fs2)};--ic:${mm(t.ic)}">${ic}${txt}</div>` +
    `</div>`
  );
}

function cutPath(item, offset) {
  return `<path transform="translate(${f2(item.x)} ${f2(item.y)})" d="${outline(item.shape, item.w, item.h, offset, item.seed)}"/>`;
}

function sheetHtml(sheet, theme, paper, cfg, key, label) {
  const stickers = sheet.items.map((it, i) => stickerHtml(it, theme, cfg, `${key}-${i}`)).join('\n');
  const cuts = sheet.items.map((it) => cutPath(it, cfg.offset)).join('');
  return `<section class="sheet theme-${theme.id}" aria-label="${esc(label)}" style="--w:${paper.w}mm;--h:${paper.h}mm;--lh:${theme.lh}">
${stickers}
<svg class="cutlines" aria-hidden="true" focusable="false" viewBox="0 0 ${paper.w} ${paper.h}">${cuts}</svg>
</section>`;
}

function page({ doc, themes, paper, body, webfonts, cutlines, bar }) {
  const lang = doc.lang || 'en';
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${langDir(lang)}" data-fit="pending"${cutlines ? ' class="show-cuts"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(doc.title)}</title>
${webfonts ? fontLink(themes) : ''}
<style>
@page{size:${paper.w}mm ${paper.h}mm;margin:0}
:root{--page-w:${paper.w}mm;--page-h:${paper.h}mm}
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
</style>
</head>
<body>
${bar}
${body}
<script>${FIT_SCRIPT}</script>
</body>
</html>
`;
}

/** Render the sticker sheets in one theme. Options override the document. */
export function renderSheet(doc, { theme, paper, webfonts = true, cutlines } = {}) {
  const t = pickTheme(theme || doc.theme || DEFAULT_THEME);
  const paperId = paper || doc.paper || DEFAULT_PAPER;
  const p = pickPaper(paperId);
  const { sheets, count, ...cfg } = plan(doc, paperId);
  const show = cutlines === undefined ? doc.cutlines === true : Boolean(cutlines);
  const body = `<main class="sheets">\n${sheets
    .map((s, i) => sheetHtml(s, t, p, cfg, `${t.id}${i}`, `Sheet ${i + 1} of ${sheets.length}`))
    .join('\n')}\n</main>`;
  const bar =
    `<input type="checkbox" id="cuts" class="cut-toggle"${show ? ' checked' : ''}>` +
    `<header class="bar"><div><strong>${esc(doc.title)}</strong><span>${count} sticker${count === 1 ? '' : 's'} · ${sheets.length} sheet${sheets.length === 1 ? '' : 's'} · ${esc(p.label)}</span></div>` +
    `<label for="cuts">Show cut lines</label></header>`;
  return page({ doc, themes: [t], paper: p, body, webfonts, cutlines: false, bar });
}

/** Render the first sheet in several themes side by side, for the user to pick one. */
export function renderPreview(doc, { themes = THEME_IDS, paper, webfonts = true, cutlines } = {}) {
  const list = themes.map(pickTheme);
  const paperId = paper || doc.paper || DEFAULT_PAPER;
  const p = pickPaper(paperId);
  const { sheets, ...cfg } = plan(doc, paperId);
  const show = cutlines === undefined ? doc.cutlines === true : Boolean(cutlines);
  const body = `<main class="previews">\n${list
    .map(
      (t) =>
        `<figure class="preview">${sheetHtml(sheets[0], t, p, cfg, `${t.id}p`, `${t.label} preview`)}<figcaption>${esc(t.id)} <span>· ${esc(t.label)}</span></figcaption></figure>`,
    )
    .join('\n')}\n</main>`;
  return page({ doc, themes: list, paper: p, body, webfonts, cutlines: show, bar: '' });
}

/**
 * Cut-line SVGs for a cutting machine: one file per sheet, real size in
 * millimetres, only the cut paths. Import it at 100% over the printed sheet.
 */
export function renderCutlines(doc, { paper } = {}) {
  const paperId = paper || doc.paper || DEFAULT_PAPER;
  const p = pickPaper(paperId);
  const { sheets, ...cfg } = plan(doc, paperId);
  return sheets.map((sheet, n) => {
    const paths = sheet.items
      .map((it, i) => cutPath(it, cfg.offset).replace('<path ', `<path id="sticker-${n + 1}-${i + 1}" `))
      .join('\n  ');
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${p.w}mm" height="${p.h}mm" viewBox="0 0 ${p.w} ${p.h}">
<title>${esc(doc.title)}: cut lines, sheet ${n + 1} of ${sheets.length}</title>
<g id="cut-lines" fill="none" stroke="#ff0000" stroke-width="0.1" stroke-linejoin="round">
  ${paths}
</g>
</svg>
`;
  });
}
