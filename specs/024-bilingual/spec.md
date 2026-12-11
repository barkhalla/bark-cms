# Feature Specification: Pages in several languages

**Feature Branch**: `024-bilingual`

**Created**: 2026-12-11

**Status**: Implemented (single pages); a folder per language for entries is for later

**Input**: "what is the best way to handle bilingual pages in a cms? what could we do for bark-cms?", then the canvas boards "Bilingual sites" (Sidebar, Panes, Phone, Dark): "it is great, let's go with that one too". First site: a client's Astro portfolio with `src/i18n/en.json` and `de.json`.

## Decisions

- The languages are named once: `i18n: { locales: [en, de], default: en }`. The default is the source the others are translated from.
- `{locale}` in a single page's `file` makes one page out of a file per language. The site's own i18n setup stays as it is; Bark only edits its files.
- One form holds every language, as a group per language (`en.HERO`, `de.HERO`), so checking, saving, uploads and the add/move buttons work as for any group.
- `translate: false` marks a value that is the same in every language. It is edited once, in the default language, and written to every file.
- Missing = written in the default language, empty in another. Missing texts are marked on the field, counted in the sidebar and in the language tab, and never stop a save. **Copy from English** fills the field (in the page with JavaScript, through the server without), and nothing is translated by a machine.
- Side by side (the default language and one other) when there is room and no list of entries beside the page; otherwise one language at a time with the default language's text under each field. Every language stays in the form either way, so a save sends all of them.
- A save is one commit with only the files that changed. A language whose file doesn't exist and has nothing written gets no file.

## User Scenarios & Testing *(mandatory)*

1. **Given** `en.json` and `de.json` with a text missing in German, **When** the page opens, **Then** both languages show side by side, the field says "Missing in Deutsch", and the sidebar says `DE 1`.
2. **When** the editor presses **Copy from English** and saves, **Then** `de.json` has the text and `en.json` is untouched, in one commit.
3. **Given** a field with `translate: false`, **When** it is changed, **Then** every file has the new value.
4. **When** **Only what's missing** is on, **Then** only missing fields show, with a count of the rest.
5. **On a phone**, one language shows at a time; switching keeps what was typed.
6. **Given** a site with `en.json` and `de.json`, **When** `bark init` runs, **Then** the config has `i18n` and one page with `{locale}`.

## Requirements *(mandatory)*

- **FR-2401** `i18n.locales` has at least two language codes (`en`, `de`, `pt-BR`), each once; `default` is one of them. A page file with `{locale}` without `i18n` is refused with a message.
- **FR-2402** Languages are shown by their own name (English, Deutsch), from the browser's and server's language data.
- **FR-2403** `bark check` and the media usage scan read every language's file.
- **FR-2404** After a save, the page opens on the same language and filter.
- **FR-2405** `{locale}` in a collection's `folder` is refused for now: "a folder per language isn't supported yet".

Tests: `features/bilingual.feature`, `features/ui-bilingual.feature`, and the first scenario of `features/cli-init.feature`.
