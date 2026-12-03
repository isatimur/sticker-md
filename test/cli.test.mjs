// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/sticker-md/scripts/sticker-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'sticker-md.mjs');
const ENGINE = path.join(root, 'skills', 'sticker-md', 'scripts', 'sticker-md.mjs');
const example = path.join(root, 'examples', 'cafe-brand.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sticker-md-cli-'));
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};
const tiny = { title: 'T', stickers: [{ text: 'Hi', size: 30 }] };

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.match(r.stdout, /cutlines/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.equal(list.length, 5);
  assert.ok(list.every((t) => t.id && t.label && t.mood));
});

test('validate: ok exits 0; a bad file exits 1 and lists every problem', () => {
  const ok = run(['validate', example]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid/);
  const bad = run(['validate', write('bad.json', { title: '', stickers: [{ text: 'x', shape: 'cube' }], theme: 'neon', extra: 1 })]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /4 problems/);
  assert.match(bad.stderr, /stickers\[0\]\.shape is "cube"/);
  const broken = run(['validate', write('broken.json', '{ "title": ')]);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /not valid JSON/);
  assert.match(run(['validate', 'missing.json']).stderr, /no such file/);
  const bom = run(['validate', write('bom.json', String.fromCharCode(0xfeff) + JSON.stringify(tiny))]);
  assert.equal(bom.status, 0, bom.stderr);
});

test('validate prints warnings and still exits 0', () => {
  const r = run(['validate', write('warn.json', { title: 'T', stickers: [{ size: 12, text: 'A rather long label here' }] })]);
  assert.equal(r.status, 0);
  assert.match(r.stderr, /warning: stickers\[0\]/);
});

test('render writes the HTML file; theme, paper and cutlines flags apply', () => {
  const out = path.join(tmp, 'out', 'sheet.html');
  const r = run(['render', example, '--theme', 'holo', '--paper', 'letter', '--cutlines', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /14 stickers on 1 sheet, theme holo, paper US Letter/);
  const html = fs.readFileSync(out, 'utf8');
  assert.match(html, /class="sheet theme-holo"/);
  assert.match(html, /@page\{size:215.9mm 279.4mm/);
  assert.match(html, /class="cut-toggle" checked>/);
});

test('render defaults the output next to the input file', () => {
  const input = write('note.json', tiny);
  assert.equal(run(['render', input]).status, 0);
  assert.ok(fs.existsSync(path.join(tmp, 'note.html')));
  assert.ok(fs.existsSync(input), 'keeps the input');
});

test('preview renders the chosen themes', () => {
  const out = path.join(tmp, 'prev.html');
  const r = run(['preview', example, '--themes', 'retro,holo,planner', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure/g) || []).length, 3);
});

test('cutlines writes real-size SVG, one file per sheet', () => {
  const one = path.join(tmp, 'cuts.svg');
  const r = run(['cutlines', example, '--out', one]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(fs.readFileSync(one, 'utf8'), /width="210mm" height="297mm"/);
  const big = write('big.json', { title: 'B', stickers: [{ shape: 'rounded', size: 90, height: 120, text: 'x', count: 6 }] });
  const many = run(['cutlines', big, '--out', path.join(tmp, 'many.svg')]);
  assert.equal(many.status, 0, many.stderr);
  assert.ok(fs.existsSync(path.join(tmp, 'many-1.svg')) && fs.existsSync(path.join(tmp, 'many-2.svg')));
  assert.match(many.stdout, /sheet 2 of 2/);
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', example, '--theme', 'neon']).status, 2);
  assert.equal(run(['render', example, '--paper', 'a6']).status, 2);
  assert.equal(run(['render', example, '--paper']).status, 2);
  assert.equal(run(['cutlines']).status, 2);
  assert.equal(run(['pdf']).status, 2);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});
