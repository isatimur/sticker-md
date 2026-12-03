# sticker-md

[![CI](https://github.com/isatimur/sticker-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/sticker-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/sticker-md)](https://github.com/isatimur/sticker-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-0c5a49)](https://isatimur.github.io/sticker-md/)

Turn a short JSON file into sticker sheets ready to print and cut.

![Two sheets of stickers: pastel reward stickers and loud band stickers](site/og.png)

sticker-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/sticker-md/

## What it does

- Turns a short JSON file into print-ready sheets on A4 or US Letter.
- Draws six shapes: circle, rounded rectangle, pill, star, badge and die-cut blob.
- Packs stickers of mixed sizes onto as many sheets as needed.
- Adds a cut-line layer you can show, hide, or save as a real-size SVG for cutting software.
- Ships five themes, each with its own type and style.
- Escapes all user text, and handles emoji, right-to-left and CJK text.
- Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF export.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/sticker-md
/plugin install sticker-md@sticker-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/sticker-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/sticker-md render stickers.json --out sheet.html
```

## Ask your agent

> Make twelve reward stickers for my kids. Stars, a few badges, and small emoji dots. Soft pastel look.

The skill will:

1. Ask for the details it does not have yet.
2. Write a small JSON file.
3. Validate it and fix every problem it finds.
4. Show your set in three themes, so you can pick one.
5. Render the sheets and open them for you to print.
6. Write cut-line SVG files if you have a cutting machine.

The skill never invents names, dates or slogans.

## Themes

| | |
| --- | --- |
| ![Kawaii](site/shots/theme-kawaii.jpg) **kawaii**: pastel, stitched edge | ![Retro](site/shots/theme-retro.jpg) **retro**: 70s racing stripes |
| ![Holo](site/shots/theme-holo.jpg) **holo**: gradient, sheen | ![Street](site/shots/theme-street.jpg) **street**: outline, hard shadow |
| ![Planner](site/shots/theme-planner.jpg) **planner**: muted, dot grid | |

More in [skills/sticker-md/references/themes.md](skills/sticker-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/sticker-md.mjs <command>`.

```text
sticker-md validate <stickers.json>
sticker-md render   <stickers.json> [--theme kawaii|retro|holo|street|planner] [--paper a4|letter] [--cutlines] [--out sheet.html]
sticker-md preview  <stickers.json> [--themes a,b,c] [--out previews.html]
sticker-md cutlines <stickers.json> [--out cuts.svg]
sticker-md pdf      <sheet.html> [--out sheet.pdf]    # only when Playwright is installed
sticker-md themes
```

The input format is in [skills/sticker-md/references/schema.md](skills/sticker-md/references/schema.md) and [schema/sticker-md.schema.json](schema/sticker-md.schema.json). The five examples in [examples/](examples/) are fictional.

## Develop

```bash
npm test             # engine, XSS, CLI and repo tests (node --test, no dependencies)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x paper prints one sheet per page (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
