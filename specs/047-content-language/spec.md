# 047 · The content language in Settings

Follow-up to 046. `site.content_language` could only be set in `bark.config.yml`; an admin of an Arabic site shouldn't have to edit YAML.

## Decisions (2026-12-15)

- **Settings → Appearance → Content language**, after "Bark's language": a select of 18 languages, each by its own name and code (`العربية · ar`, `Deutsch · de`), and **Another language…**, which shows a code box (without `:has()` support the box always shows). The name is isolated (U+2068/U+2069) so a right-to-left name keeps the code beside it.
- **English is the default** (Manuel). Without `site.content_language`, fields get `lang="en" dir="ltr"`; 046's `dir="auto"` fallback is gone. Choosing English in Settings deletes the key, and `site:` when nothing else is left in it.
- **Writing patterns** still fall back only to a language that is set; the English default doesn't turn the English patterns on by itself, so `writing.language` left empty keeps meaning "only the measured patterns".
- A page in several languages still uses each column's own code; the form says so on such sites.
- A code that isn't one is refused with the configuration message (`site.content_language: "X" is not a language code like ar, he or pt-BR`).

## Requirements

- FR-4701 Settings → Appearance saves `site.content_language`, from the list or as a typed code; English removes it.
- FR-4702 Without `site.content_language`, text fields have `lang="en" dir="ltr"`.
- FR-4703 An invalid code is refused, and nothing is written.

## Tests

`features/rtl-content.feature` (@F047: the default, saving and removing, the refusal) and `features/ui-rtl-content.feature` (@F047: English fields by default; "Another language…" with `ku-Arab` saved from the page).
