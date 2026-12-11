# Feature Specification: Short Markdown texts

**Feature Branch**: `033-inline-markdown`

**Created**: 2026-12-11

**Status**: Built · **0.3.2**

**Input**: Kseniia's portfolio has texts with HTML typed by hand: `<strong>` in her introduction, `<strong>New:</strong>` in a badge, and `<p>` around each paragraph of "About". The formatted editor (feature 031) suits "About". The introduction and the badge sit inside a `<p>` or `<span>` on the site, so a heading, a list or a second paragraph there would break the layout. "Add first the short-text mode to Bark."

## Decisions

- **`inline: true` on a markdown field** makes it one paragraph of bold, italic and links.
  - **The toolbar** has bold, italic, link and "Markdown". Footnotes are left out too.
  - **Typing:** Enter and Shift+Enter add nothing. Typing `## `, `> `, `- ` or `1. ` stays text.
  - **Pasting:** paragraphs, headings and lists come in as one line, joined with spaces. Bold, italic and links survive.
  - **The editor** is as short as its text, and the text box without JavaScript has 3 rows.
- **On other field types,** `inline: true` is a configuration error.
- **`bark check`** notes short texts that already have more than one paragraph, or a heading or a list.
- **Fixed on the way:**
  - **Markdown fields in JSON and YAML pages** opened empty. The form read them from a body these pages don't have, so saving would have emptied them. They now read and save their own key.
  - **Aseprite uploads** (asked for tre-assets): a file field can hold `.aseprite` and `.ase` files, stored as plain downloads. Before, Bark refused them whatever `accept` said.
  - **Trailing newline:** a text that ended without a newline keeps ending without one when edited, so a JSON value doesn't gain a `\n`.

## User Scenarios & Testing *(mandatory)*

1. **Given** `inline: true`, **Then** the toolbar offers Bold, Italic, Link and Markdown.
2. **When** Enter is pressed and more is typed, **Then** the text stays one line, and the JSON value is saved without a newline.
3. **Given** `inline: true` on a string field, **Then** a configuration error says it is for markdown fields.
4. **Given** a short text with two paragraphs, **Then** `bark check` notes it.

Tests: `features/inline-markdown.feature` and `features/ui-inline-markdown.feature`. The second also covers a markdown field in a JSON page. `features/aseprite-uploads.feature` covers the uploads.
