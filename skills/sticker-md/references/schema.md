# Sticker JSON

One set is one JSON object. The JSON Schema is in [../schema.json](../schema.json).

## The set

| Field | Required | Type | Limit | What it holds |
| --- | --- | --- | --- | --- |
| `title` | yes | text | 80 characters | The name of the set. It shows on the page toolbar and in the browser tab. It does not print. |
| `stickers` | yes | list | 1 to 60 entries | The stickers. See below. |
| `theme` | no | `kawaii`, `retro`, `holo`, `street` or `planner` | | Default `kawaii`. See [themes.md](themes.md). |
| `paper` | no | `a4` or `letter` | | Default `a4`. Portrait. |
| `offset` | no | number | 0 to 6 mm | White border between the art and the cut line. Default 1.5. |
| `gap` | no | number | 0 to 20 mm | Space between cut lines. Default 3. |
| `margin` | no | number | 4 to 30 mm | Empty margin round the sheet. Default 10. |
| `cutlines` | no | true or false | | Show the cut-line layer when the page opens. Default false. |
| `lang` | no | language tag | | Default `en`. `ar`, `he`, `fa` and `ur` set the page right to left. |
| `$schema` | no | URL | | Lets editors check the file. |

Any other field is an error.

## A sticker

| Field | Type | Limit | What it holds |
| --- | --- | --- | --- |
| `shape` | `circle`, `rounded`, `pill`, `star`, `badge` or `diecut` | | Default `circle`. |
| `text` | text | 60 characters, 3 lines | The first line is the headline. Up to two more lines are small sub-lines in the second font. |
| `icon` | text | 12 characters | An emoji or a symbol such as `✓`. |
| `size` | number | 8 to 180 mm | Width. The diameter of a circle. Default 36. |
| `height` | number | 8 to 180 mm | Height. Default: the width. A pill defaults to about 30 percent of its width. |
| `color` | name or `#rrggbb` | | `pink`, `red`, `orange`, `yellow`, `green`, `blue`, `purple` or `ink`. Each theme paints the names its own way. Without `color`, the colours cycle through the palette. |
| `count` | whole number | 1 to 100 | Copies to print. Default 1. |

A sticker needs `text`, `icon`, or both. Any other field is an error.

## Shapes

- `circle`: round, or an oval when `height` differs from `size`.
- `rounded`: a rectangle with rounded corners.
- `pill`: a rounded bar. With an icon and text and a width at least 1.9 times the height, the icon sits beside the text.
- `star`: a soft five-point star. It holds a short word.
- `badge`: a wavy seal.
- `diecut`: a soft hand-cut blob. Each copy gets its own wobble.

## Layout

The engine packs stickers by height onto as many sheets as needed. Each row is centred. A sticker plus its offset must fit inside the margins, or `validate` fails. `validate` warns when text would print below 6 pt.

## Cut lines

The cut line is each shape grown by `offset`. `render --cutlines` shows it on the page. `cutlines` writes it as a real-size SVG, one file per sheet.

## Example

```json
{
  "title": "Little Lantern Café stickers",
  "theme": "retro",
  "paper": "a4",
  "offset": 1.8,
  "stickers": [
    { "shape": "circle", "size": 80, "text": "Little Lantern\nCoffee and toast", "icon": "☕", "color": "orange" },
    { "shape": "pill", "size": 62, "height": 17, "text": "Bring a mug", "icon": "🫖", "color": "blue" },
    { "shape": "circle", "size": 35, "icon": "☕", "color": "ink", "count": 3 }
  ]
}
```
