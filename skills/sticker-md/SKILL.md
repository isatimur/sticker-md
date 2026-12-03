---
name: sticker-md
description: Turn a short JSON file into sticker sheets ready to print and cut, on A4 or US Letter, as one HTML file the user prints or saves as PDF, plus cut-line SVG for cutting machines. Use when the user wants stickers, a sticker sheet, labels with shapes, planner stickers, reward stickers, brand or band stickers, or conference stickers, in circle, rounded, pill, star, badge or die-cut shapes.
license: MIT
metadata:
  author: isatimur
  version: "0.1.0"
  homepage: https://isatimur.github.io/sticker-md/
  repository: https://github.com/isatimur/sticker-md
---

# sticker-md

Turn the user's idea into a set of stickers: shapes, short text, emoji or symbol icons, and colours. The engine packs mixed sizes onto A4 or US Letter sheets. The output is one HTML file the user prints, plus an optional cut-line SVG for a cutting machine.

## Run the engine

The engine is one zero-dependency Node script in this skill's folder. It needs Node 20 or newer.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/sticker-md.mjs" help
```

If `${CLAUDE_SKILL_DIR}` is empty in your agent, use the folder that holds this SKILL.md: `node "<skill-folder>/scripts/sticker-md.mjs" help`. Keep the quotes. In a clone of the repository, `node cli/sticker-md.mjs` runs the same engine.

Below, `ENGINE` stands for the full path to `scripts/sticker-md.mjs`.

## Rules

- **Never invent facts.** Use only the names, dates and slogans the user gives. Ask for what is missing.
- **Keep the user's words.** Fix spelling. Do not add claims or slogans the user did not write.
- **Keep the user's files.** Do not overwrite or delete their JSON.
- Keep text short: a headline of one to four words reads best. Put detail in a small second line.
- Write the stickers in the user's language. Set `lang` so Arabic, Hebrew, Persian and Urdu read right to left.

## Workflow

### 1. Collect the details

Ask in one message for what you do not have yet: what the stickers are for, the words on each, how many of each, and the paper (A4 or US Letter). Offer to suggest sizes and shapes.

If the user says "no questions", take the defaults: theme `kawaii`, paper `a4`, offset 1.5 mm. Say which defaults you took.

### 2. Write the JSON

Write `stickers.json` next to the user's files. Every field is in [references/schema.md](references/schema.md).

```json
{
  "title": "Reward stickers",
  "theme": "kawaii",
  "paper": "a4",
  "stickers": [
    { "shape": "star", "size": 44, "text": "Great job!", "color": "yellow", "count": 3 },
    { "shape": "pill", "size": 50, "height": 14, "text": "Helpful", "icon": "🤝", "color": "green", "count": 3 },
    { "shape": "circle", "size": 22, "icon": "🌟", "count": 8 }
  ]
}
```

Sizes are millimetres. Use `count` to repeat a sticker. Small circles of 20 to 30 mm hold one icon. Pills of 40 to 80 mm hold one line. Stars and badges of 40 mm or more hold two or three words.

### 3. Validate

```bash
node "ENGINE" validate stickers.json
```

Fix every error and run it again. Read the warnings: a warning means text will print below 6 pt.

### 4. Show the themes

Skip this step when the user named a theme. Otherwise pick the three themes that suit the mood (see [references/themes.md](references/themes.md)), render them side by side, and ask the user to pick one.

```bash
node "ENGINE" preview stickers.json --themes kawaii,retro,holo --out previews.html
```

Open the file: `open` on macOS, `xdg-open` on Linux, `start` on Windows.

### 5. Render and open

```bash
node "ENGINE" render stickers.json --theme retro --out sheets.html
```

Open `sheets.html`. The page has a "Show cut lines" checkbox. Add `--cutlines` to start with the layer on.

To print: margins "None", "Background graphics" on, scale 100%. `node "ENGINE" pdf sheets.html --out sheets.pdf` writes a PDF when Playwright is installed. If it is not, tell the user to print from the browser.

### 6. Cut lines for a machine

When the user has a cutting machine, write the cut paths:

```bash
node "ENGINE" cutlines stickers.json --out cuts.svg
```

This writes a real-size SVG per sheet (`cuts-1.svg`, `cuts-2.svg` when there are several). Each path is one sticker's cut line. Tell the user to import it at 100% size over the printed sheet in their cutting software. Do not promise a particular machine or software works; say only that software which opens SVG files can use it. The `offset` field sets the white border between art and cut line.

## Report back

Tell the user the output paths, the theme, the paper, how many sheets, and any warnings. Keep it short.

## Troubleshooting

- **Text prints small.** The sticker is small or the text long. Raise `size` or cut words.
- **A sticker does not fit.** Lower its `size`, or lower `margin` or `offset`.
- **More sheets than expected.** Check the `count` values.
- **Fonts look plain offline.** Themes load Google Fonts. Without a network they fall back to local fonts. `--no-webfonts` skips the font link on purpose.
- **Emoji look different on paper.** Emoji come from the user's system font. The print uses the same glyphs the screen shows.
