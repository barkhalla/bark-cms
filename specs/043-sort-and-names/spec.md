# 043 · A collection's list order and the names of new files

Issue #79. A blog reads newest first, a team page by hand-picked rank, a wiki by title; and many sites, Jekyll among them, name posts by date (`2026-12-15-hello.md`).

## Decisions (2026-12-15)

- **`sort: { field, order }`**, or `sort: title` for ascending. One field; ties go A–Z by title. Fields: `string`, `number`, `date`, `select` (single), `boolean`; `datetime` once 044 is in. Entries without a value go last in either order. Sveltia's `sortable_fields.default` is read when `sort` is missing, so configurations move over.
- **No per-editor reordering and no ordering by hand** (dragging rows needs a number written to every entry): later, if asked.
- **`slug:`** uses Decap's and Sveltia's syntax. Variables: `{{slug}}` (the title, as 042 makes it), `{{year}}`, `{{month}}`, `{{day}}`, `{{hour}}`, `{{minute}}`, `{{fields.name}}`. The date parts come from the entry's first date field, else today in UTC: a Jekyll post is named after its own date.
- Between tokens only letters, digits, `-` and `_`, checked when the configuration loads, so a pattern can't reach outside the folder. Field values are slugified; an empty one leaves no double dash. If the result still isn't a safe slug, the title alone is used.
- The pattern only names new entries. Existing files keep their names; `-2`, `-3` as before.
- Both on the collection's page in Settings. Renaming a field updates `sort` and `{{fields.x}}`; removing it drops `sort` and that token.

## Requirements

- FR-4301 `sort` orders the entry list as above; without it, the list is unchanged (newest first by date, else by title).
- FR-4302 Invalid `sort` or `slug` stops the configuration with a message that names the collection and the problem.
- FR-4303 A new entry in a collection with `slug` is named from the pattern.
- FR-4304 Settings → the collection: "List order" (default, or a field A–Z / Z–A) and "New file names" (empty for the title). Saving the default removes the key.
- FR-4305 Renaming or removing a field keeps the configuration valid.

## Tests

`features/sort-and-names.feature` (@F043), local and GitHub mode, one @ui scenario.
