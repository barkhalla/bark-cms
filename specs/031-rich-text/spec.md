# Feature Specification: Writing Markdown as formatted text

**Feature Branch**: `031-rich-text`

**Created**: 2026-12-11

**Status**: Draft · planned for **0.2.0**

**Input**: eldestape rewrites its articles in a branch so they don't read like AI. The articles are 200–340 lines of Markdown with about 420 bold markers, 280 quote lines, 125 headings, `[^n]` references to a "Fuentes" field and `[TK: …]` gaps, and Bark shows them in a 14-row text box. "Is this a good case for ProseMirror?" Yes, if a saved article comes back byte for byte as it was written. "This will be v0.2.0."

## Decisions

- **`markdown` fields get a formatted editor, built on ProseMirror.** Bold looks bold, a quote looks like a quote, a heading like a heading. The file stays Markdown.
- **Nothing changes that the person didn't change.** Opening and saving without edits writes the same bytes. Each block keeps the text it was read from. Only the blocks someone edited are written out again, and in the style the file already uses (`**` or `__`, `*` or `_`, `-` or `*` for lists). Where a file mixes styles, Bark's own style is used: `**bold**`, `*italic*`, `-`. This keeps a branch's diff down to the sentences that changed.
- **What it shows as formatted text:** paragraphs, headings (levels 2–4), bold, italic, links, quotes, bullet and numbered lists, footnote references (`[^2]`) and horizontal rules.
- **Everything else stays as source.** HTML, tables, code blocks and anything Bark doesn't know show as a gray block of Markdown, edited as plain text and kept exactly as written.
- **Footnote references stay intact.** `[^2]` shows as a small raised "2" and is saved as `[^2]`, never escaped to `\[^2\]`.
- **Placeholders stand out.** `[TK: …]` is highlighted, so the gaps in a draft are visible while writing.
- **Typing and pasting:**
  - Ctrl/Cmd+B, I and K work.
  - Typing `## `, `> `, `- ` or `1. ` at the start of a line turns it into a heading, quote or list.
  - Pasting from Google Docs, Word or a web page keeps bold, italic, links, headings, lists and quotes, and drops colors, fonts and empty styling.
- **The toolbar** has bold, italic, link, heading, quote, both lists and "Markdown". It stays visible at the top of the field while the text scrolls.
- **Long texts:** the editor grows with its content, like the rest of the page, and has no box that scrolls by itself.
- **"Markdown" switches to the plain text box** and back. The choice is remembered in the browser.
- **Without JavaScript:** the plain text box, as today.
- **Turning it off:** `editor: plain` on a field keeps the text box for everyone.
- **Loading:** the editor's code loads only on pages that have a markdown field.
- **Translated and themed:** it follows feature 029's three languages and feature 015's themes (Classic, Soft, light, dark), and works on phones.
- **`bark check` lists files the editor would rewrite.** Before a site turns the editor on, the command names any file that wouldn't come back unchanged, with the line. It should be none.

## User Scenarios & Testing *(mandatory)*

1. **Given** any article, **When** it is opened and saved without changes, **Then** the file is byte for byte the same.
2. **When** one word in one paragraph is made bold, **Then** the commit changes only that line.
3. **Given** `[^2]` and `[TK: dato]` in the text, **Then** they show as a raised 2 and a highlighted gap, and are saved as written.
4. **Given** a table or an HTML block, **Then** it shows as source, and edits to it are saved exactly as typed.
5. **When** text with bold, a link and a list is pasted from a web page, **Then** those survive and its styling doesn't.
6. **When** "Markdown" is pressed, **Then** the plain text box shows the same text. Edits there show in the formatted editor when switching back.
7. **Without JavaScript**, **Then** the text box is shown and saving works as before.
8. **Given** `editor: plain`, **Then** the text box is shown.

Tests:
- **Round trip:** built-in examples of every construct above, read and written back unchanged. The same test runs over a site's own content with `BARK_ROUNDTRIP=<folder>`, so eldestape's 18 articles gate the release without being copied into this repository.
- **Features:** `features/rich-text.feature` and `features/ui-rich-text.feature`.

## To confirm with Manuel

- **Source titles:** should the raised "2" show the source's title from the "Fuentes" field (`Title | https://…` per line)? That is eldestape's own convention, so it would need a setting on the field, for example `footnotes: fuentes`.
- **`[TK]` in "To do":** should the first page (feature 030) list articles that still have `[TK]` gaps and aren't drafts, as eldestape's build check does?
- **Images:** pictures from the media library inside the text, or later?
