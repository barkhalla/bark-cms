# Feature Specification: Entries in several languages

**Feature Branch**: `059-multilingual-entries`

**Created**: 2026-12-17

**Status**: Implemented

**Input**: Issue #66. Pages in several languages (024) only worked for single pages, so a bilingual blog couldn't be edited in Bark. Manuel's decisions (2026-12-17): a folder per language and a file per language first, the same slug in every language, `{locale}` in the path with the `i18n` block pages already use. From the options board (claude.ai canvas "Bark · posts in several languages (#66)"): **L1** a badge only where a language is missing, **E2** tabs with every field missing and Copy from English, **D1** one Delete with a choice. Released as 0.5.0 (Manuel, 2026-12-17).

## Decisions

- Two layouts, both written with `{locale}`:
  - a folder per language: `folder: posts/{locale}` → `posts/en/hello.md`, `posts/de/hello.md`;
  - the language in the file's name: `folder: posts` with `slug: "{{slug}}.{locale}"` → `posts/hello.en.md`. `{locale}` goes once, at the end of the slug, after a dot; the rest is the usual slug pattern (043).
- The languages are the site's `i18n: { locales, default }`. `{locale}` without it is refused, as for pages.
- An entry is its slug: the files with the same slug in each language are one entry. One file per language; one file holding every language comes later, and so does a slug of its own per language.
- **The list (L1)**: one row per entry, read from the default language's file (else the first language it has). A language it has no file in shows as a badge, "DE missing", which the list's filter (032) can show alone. The sidebar counts them per language, "Journal DE 3", as for pages.
- **The editor (E2)**: an entry opens as a translated page does (024): a group per language in one form; Missing in Deutsch, Copy from English and Only what's missing work the same. The default language opens first; the address keeps the language after a save or a switch.
- **Saving**: one commit with only the files that changed. A language with no file and nothing written gets no file; nor does the default language of an entry written only in another one.
- **New entries** are written in the default language. The other languages are added by opening the entry. A slug any language uses is taken.
- **Deleting (D1)**: one Delete. When the entry is in more than one language, a choice comes first: "Only Deutsch" (each language but the default) or "English and Deutsch" (every language). The current language is chosen when it can go alone. Deleting one language stays on the entry and says so.
- `translate: false` works as for pages: edited once, in the default language, written to every file.
- `bark check` reads every language's files and notes an entry not written in a language yet ("posts/hello: not written in de yet"); a note, never an error. The media usage scan and renaming a field in Settings read every language too; moving a folder per language moves each language's folder.

## User Scenarios & Testing *(mandatory)*

1. **Given** `posts/en/` with two entries and `posts/de/` with one of them, **When** the list opens, **Then** there are two rows and the one without German shows "DE missing".
2. **Given** the same as `posts/hello.en.md` and `posts/hello.de.md`, **Then** the list is the same.
3. **When** an entry opens, **Then** every language is in the form and what is missing in German is named.
4. **When** German is written and saved, **Then** only the German file is in the commit, and a German file is created if there was none.
5. **When** an entry is saved with nothing in German, **Then** no German file is created.
6. **When** a new entry is created, **Then** only the default language's file is written.
7. **When** "Only Deutsch" is deleted, **Then** the German file goes and the English one stays; deleting every language removes both.
8. **When** `bark check` runs, **Then** it notes the entries not written in a language yet.

## Requirements *(mandatory)*

- **FR-5901** `{locale}` in a folder collection's `folder`, or at the end of its `slug` after a dot, makes its entries a file per language. Both at once, `{locale}` elsewhere in the slug, or no `i18n` are refused with a message.
- **FR-5902** The list has one row per slug, with a `missing:<code>` badge for each language without a file, and the sidebar counts them per language.
- **FR-5903** An entry opens with every language in one form, the default language first; `?lang=` opens another.
- **FR-5904** Saving writes only changed files, in one commit, and creates no empty language file.
- **FR-5905** A new entry is written in the default language; its slug is free in every language.
- **FR-5906** Delete takes `only=<code>` to remove one language's file; without it every language's file goes, in one commit.
- **FR-5907** `bark check`, the media usage scan, renaming a field and moving the folder read and move every language's files.

Tests: `features/multilingual-entries.feature`, `features/ui-multilingual-entries.feature`.
