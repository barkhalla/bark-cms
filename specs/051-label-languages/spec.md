# 051 · Labels in more than one language

Issue #68. Bark's interface follows each editor's language (feature 029), but the labels and hints written in `bark.config.yml` were in one language only: an editor who sees Bark in Spanish still read "Blog posts", "Title" and every hint in English.

```yaml
collections:
  - name: posts
    label: { en: Blog posts, es: Artículos, de: Artikel }
    fields:
      - { name: title, label: { en: Title, es: Título }, type: string }
```

## Decisions (2026-12-15)

- **The keys that take one text per language** (issue #68): a collection's `label`, a single page's `label`, a field's `label`, a section type's `label`, `label_singular`, `hint`, the `label` of a select option written as `{ label, value }` (in a field and in a shared list), and a yes/no badge's `yes` and `no`. Everything else stays one text: `name`, `folder`, `file`, `summary` (a pattern of field values), `slug`, and `writing.phrases` with their tips (Settings → Writing rewrites them, so a map there would be lost).
- **A plain text keeps working** and is the same in every language (issue #68).
- **Which language shows** (issue #68; Manuel, 2026-12-16): Bark's interface language for that editor (`site.language`, else their browser's, else English, as in feature 029); when the map doesn't have it, the content language (`site.content_language`, English when it isn't set, as in 047), since labels are read next to the content; then the first language written in the map. `site.language` isn't a step of its own: when it's set, it already is everyone's interface language.
- **Regions** (Manuel, 2026-12-16): an exact key first, then the language without its region, so `es-AR` finds `es` when there is no `es-AR`. Not the other way round: `es` doesn't pick `es-AR`, which keeps the choice predictable; the first-language step covers that case.
- **Any language code is a key** (issue #68), not only Bark's own en, de and es, so a site can keep `fr` or `pt-BR` labels for later or for its first key. A key that isn't a language code, a value that isn't a text, or an empty map is refused with the configuration message, like other configuration mistakes: ``Field "title" in collection "posts": label is a text, or one text per language like { en: Title, es: Título }``.
- **Settings: no input per language yet** (issue #68). A collection or field label written per language shows in Settings as it reads in the editor's language, read-only, with a note that it's written in several languages (and which) and a link to edit `bark.config.yml` as text (Settings → Configuration file), where it is changed. Saving the rest of the form leaves the map as it is, and the server refuses a label sent for it anyway, so nothing can flatten it. Select option labels and badge texts written per language are kept when Settings changes the options or the badge; a shared list saved in Settings keeps the labels of the options it still has (it dropped them before, feature 026 labels too). Comments and untouched lines stay, as with every Settings change (FR-110).

## Requirements

- FR-5101 `label`, `label_singular`, `hint`, an option's `label` and a badge's `yes`/`no` take a text or a map of language code → text.
- FR-5102 A map shows the editor's interface language, else the content language (English when unset), else its first language; a code with a region (`es-AR`) finds the key without it (`es`), not the reverse.
- FR-5103 A map with a key that isn't a language code, a value that isn't a text, or no entries is refused with a configuration message naming the field.
- FR-5104 Settings never replaces a label written per language: the field shows it read-only with a note linking to the configuration file, and a label sent for it is refused.
- FR-5105 Option labels and badge texts written per language survive changing a field's options, its badge, or a shared list in Settings.

## Tests

`features/label-languages.feature` (@F051: each key in Spanish, the fallback to the content language, to English and to the first key, regions in one direction only, any code, the refusals, Settings keeping maps and comments) and `features/ui-label-languages.feature` (@F051: an entry form in Spanish with Spanish labels and hint; Settings shows a label per language read-only and saving the field keeps the map).
