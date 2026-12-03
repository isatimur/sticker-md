# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-03

First release.

### Added

- Agent skill `sticker-md` for Claude Code, Cursor, Codex and other agents. The skill asks for missing details, writes a JSON file, validates it, shows theme previews, renders the sheets and writes cut lines.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `preview`, `cutlines`, `pdf` and `themes`.
- Six shapes: circle, rounded rectangle, pill, star, badge and die-cut blob.
- Sheets on A4 and US Letter, with mixed sizes packed onto as many pages as needed.
- A cut-line layer with an outline offset: a checkbox on the page, a `--cutlines` flag, and real-size SVG files for cutting software.
- Five themes: `kawaii`, `retro`, `holo`, `street` and `planner`.
- Five fictional examples.
- Right-to-left pages for Arabic, Hebrew, Persian and Urdu. Emoji and CJK text work. All user text is escaped.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/sticker-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/sticker-md/releases/tag/v0.1.0
