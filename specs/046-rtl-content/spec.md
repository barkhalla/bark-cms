# 046 · Content written right to left

Issue #67, part 1. Arabic, Hebrew, Persian or Urdu content can already be typed in Bark, but every field is laid out left to right: punctuation lands on the wrong side, lists and quotes indent the wrong way, and the browser spellchecks in the wrong language. A colleague writes in Arabic, so this comes first; Bark's own interface in Arabic (part 2) comes later.

## Decisions (2026-12-15)

- **Content first, interface later.** Part 2 needs an Arabic translation of the interface texts, reviewed by someone who writes Arabic, and Bark's CSS in logical properties (`margin-inline-start` instead of `margin-left`). Today there are no logical properties, 85 left/right declarations in 16 files, 26 four-value shorthands and 13 arrows. It's a separate feature.
- **`site.content_language`**: the language the content is written in, any BCP 47 code (`ar`, `he`, `fa`, `pt-BR`, `ku-Arab`). A site in one language has no `i18n:` block, so it needs a place to say so; `dir="auto"` alone guesses from the first strong letter and gets texts wrong that start with a number or a Latin name.
- **Writing patterns use it** when `writing.language` isn't set and the language is one they know (`es-AR` → `es`). `writing.language` still overrides.
- **The direction comes from the code**, in `src/lib/direction.ts`, with a list of right-to-left languages and scripts, not `Intl.Locale(...).getTextInfo()`: Firefox doesn't have it, and the same answer is needed on the server and in the browser. A script subtag wins (`ku-Arab` → rtl, `ar-Latn` → ltr).
- **Only the text gets a direction.** `lang` and `dir` go on titles, one-line text fields, text boxes, the Markdown text box and the formatted editor. Labels, toolbars, hints and buttons stay in Bark's language and direction. Dates, numbers, selects, colors and files are left alone.
- **Pages in several languages (024):** each language's column gets that language's `lang` and `dir`; fields with `translate: false` use the content language. The language names in the column headers carry their own `lang`.
- **The entry list:** titles get `dir="auto"`, so an Arabic title in an English interface keeps its "!" or ":" on its own side.
- **Nothing saved changes.** Markdown has no direction; the site shows it with its own `<html lang dir>`.
- **Settings:** not in the forms yet, like `i18n:`. It goes in the configuration file or Settings → Configuration file.

## Requirements

- FR-4601 `site.content_language` is a language code; anything else stops the configuration with "site.content_language: "X" is not a language code like ar, he or pt-BR".
- FR-4602 With a content language, text fields and the formatted editor have its `lang` and `dir`.
- FR-4603 Without one, they have `dir="auto"` and no `lang`.
- FR-4604 In a translated page each column has its language's `lang` and `dir`.
- FR-4605 Arabic text saved without changes keeps every byte (an Arabic sample joins the round-trip samples).
- FR-4606 Writing patterns fall back to the content language.

## Tests

`features/rtl-content.feature` (direction per code, the configuration error, the writing fallback) and `features/ui-rtl-content.feature` (an Arabic site without JavaScript and with the formatted editor, a site without a language, English and Arabic side by side, the round trip with Arabic). The round-trip samples gain `posts/arabic.md`.
