# 052 · Front matter in TOML and JSON

Issue #77. `parseMarkdown()` read only YAML between `---`. Hugo sites often write TOML between `+++`, and some write a JSON object at the top of the file. Bark read those entries as a body with no fields.

## Decisions (2026-12-15) (issue #77)

- **The opening fence says the format.** `---` is YAML (as before), `+++` is TOML closed by a `+++` line, and a file that starts with `{` has a JSON object as its front matter, followed by the body (Hugo's style). Nothing else is front matter.
- **Gray-matter's `---toml` / `---json` fences are left out.** Hugo doesn't read them, and no site has asked; a file that starts with them is read as YAML and fails as before.
- **A file is always written back in the format it has.** Bark never converts an entry.
- **New entries:** a folder collection may say `frontmatter: yaml | toml | json`. Without it, a new entry takes the format most of the collection's entries have; YAML when the folder is empty or there is a tie. Decap's and Sveltia's `format: yaml-frontmatter | toml-frontmatter | json-frontmatter` is read as the same key when `frontmatter` is missing. The key is only for Markdown entries; with `extension: json | yml | yaml` it is a configuration error.
- **The promise of 031 holds for all three formats:** saving an entry without changes writes the same bytes, and the keys nobody touched keep their text, comments and order. A changed key is rewritten where it is; a new key goes at the end (in TOML, before the first `[table]`). YAML keeps its own code (`parseDocument`, per key). TOML uses [`@decimalturn/toml-patch`](https://github.com/DecimalTurn/toml-patch), which patches a TOML document in place; JSON uses Bark's own small scanner, which finds each top-level key's text and splices only the changed ones.
- **TOML dates:** a local date (`date = 2026-10-02`) is the string `2026-10-02`, which is what a `date` field holds; a date-time or time (`2026-10-02T09:30:00+02:00`) is its text as written, which a `datetime` field (044) holds. When such a value changes it is written back as an unquoted TOML date, and a new value of a `date` or `datetime` field is written as one too. A date in quotes (`date = "2012-04-06"`) is a string and stays quoted.
- **Values a format can't hold:** TOML has no null, so a key without a value is left out of the file, as Markdown entries already drop an emptied field. An integer larger than JavaScript can hold exactly reads as text and is kept as written while unchanged.
- **The body (Markdown) is written exactly as before.** Only the front matter is new.
- **Settings → rename a field** keeps each entry in its format. As for YAML today, the renamed entry's front matter is written afresh (comments in it are not kept).
- **`bark init`** reads TOML and JSON front matter when it infers a collection's fields from the files. It doesn't write `frontmatter:`: new entries already follow the files.
- **Single pages** (`files:`) keep their file's format too. A language file that doesn't exist yet takes the format of the default language's file; a page file that doesn't exist yet is YAML.

## Requirements

- FR-5201 A Markdown file is read by its first characters: `---` YAML, `+++` TOML up to the next `+++` line, `{` a JSON object up to its closing brace. The body starts after the closing fence's line break (after the `}` and one line break in JSON).
- FR-5202 A `+++` that is never closed is refused like an unclosed `---` ("Front matter is not closed with +++"); front matter that isn't valid TOML or JSON makes the entry unreadable, with the parser's message, as for YAML.
- FR-5203 TOML values read as: local date → `YYYY-MM-DD`; other dates and times → their text; tables → groups; arrays of tables → lists of items; integers beyond 2^53 → text.
- FR-5204 Saving writes the file in its own format. Without changes it writes the same bytes. A changed key is written in place; untouched keys, comments, blank lines and the order stay; a removed key leaves with its line; a new key is added at the end (TOML: before the first table).
- FR-5205 In TOML a changed date or date-time stays an unquoted TOML date, a quoted string stays a string, and a new `date`/`datetime` field value is written as a TOML date.
- FR-5206 In TOML a key whose value is null is left out.
- FR-5207 `frontmatter: yaml | toml | json` on a folder collection sets the format of new entries; without it, the most common format among the collection's entries, YAML when empty or tied. `format: toml-frontmatter` (and `yaml-`, `json-`) is read when `frontmatter` is missing.
- FR-5208 Any other `frontmatter` value, or `frontmatter` with `extension: json | yml | yaml`, is a configuration error that names it.
- FR-5209 Renaming a field in Settings rewrites the entries that have it in their own format.
- FR-5210 `bark init` infers fields from TOML and JSON front matter.
- FR-5211 A page in several languages writes a missing language's file in the format of the default language's file.

## Not now (follow-ups)

- Gray-matter fences (`---toml`, `---json`).
- Whole-file TOML entries (`extension: toml`, Decap's `format: toml`) and TOML single pages (`.toml` files).
- A Settings rename that keeps TOML/JSON comments and the key's place (YAML doesn't either).
- `frontmatter:` on `files` collections, and choosing it in Settings (it's a config-file key for now).

## Tests

`features/frontmatter-formats.feature` (@F052, domain, also in the `github` profile): a Hugo TOML entry read and listed; TOML and JSON saved without changes byte for byte, with comments, tables and odd spacing; one changed key rewritten in place; TOML dates unquoted and quoted strings quoted; a cleared TOML key removed; new entries in a TOML folder, with `frontmatter: json`, and in an empty folder; the configuration errors; an unclosed `+++`; a Settings rename keeping TOML; a page language file following the default's format. `features/cli-init.feature` (@F052 @cli): `bark init` infers fields from a folder of TOML entries.
