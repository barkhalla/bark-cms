# 042 · File names from titles in any alphabet

Issue #65. `slugify()` kept only `a-z0-9`, so a title in Cyrillic, Greek, Arabic, Japanese or Chinese became `untitled.md`, and the next one `untitled-2.md`.

## Decisions (2026-12-15)

- **Keep the letters**, don't transliterate: `Привет, Гамбург` → `привет-гамбург.md`. No table per alphabet to maintain, and the name still reads as the title.
- **Latin letters still lose their accents** (`Café` → `cafe`), with German `ä ö ü ß` → `ae oe ue ss` as before, and `ø ł đ ð þ æ œ ı`, which don't come apart into letter + accent, mapped by hand. Accents are only taken off Latin letters, so `й`, `ё` and Greek `ά` stay themselves.
- **Media file names and field names stay Latin** (`a-z0-9`), as before: they go into image URLs and YAML keys.
- Existing entries keep their file names; only new ones change.

## Requirements

- FR-4201 A new entry's file name keeps letters, digits and combining marks of any alphabet, lower-cased and NFC-normalized; anything else becomes `-`. Nothing left → `untitled`.
- FR-4202 A safe slug (FR-011) starts with a letter or digit of any alphabet, then letters, digits, marks, `-` or `_`; it is NFC and at most 200 characters. It can never hold `/`, `\`, `.`, a space or a control character. Existing files with capitals or `_` in their names now open too.
- FR-4203 Addresses round-trip: redirects after a save percent-encode the slug, and the GitHub API paths are encoded as before.

## Tests

`features/slugs.feature` (@F042): Russian, Greek, Japanese, Arabic, Danish/French and German titles; `-2` for a second one; capitals and `_` open; seven unsafe names refused; in the browser, a Russian title created, redirected to and saved again. Runs in local and GitHub mode.
