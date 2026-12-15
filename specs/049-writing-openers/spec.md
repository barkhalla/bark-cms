# 049 · Openers and closers count only at the start of a sentence

Follow-up to 045. Manuel saw «encontrado en resumen de búsqueda» marked as a summary closer, though there «en resumen» is part of a noun phrase ("in the search summary"), and «hoy en día» marked in the middle of a sentence. `stock-opener` and `closer` are about phrases that open a sentence ("Cut it; start with the thing itself", "End on the strongest fact, not a recap"), but they matched anywhere.

## Decisions (2026-12-15)

- **`stock-opener` and `closer` count only when the phrase opens a sentence or a paragraph**: at the start of the block, or after `.` `!` `?` `…` `:` or a line break, with spaces and opening or closing quotes, brackets, `¿` and `¡` allowed in between. A comma after the phrase isn't required: «Hoy en día la gente…» and „Zusammenfassend lässt sich sagen“ are still marked.
- **All three languages** had the same problem ("I was tired at the end of the day", "shown in summary form", „Wer liest heutzutage noch Zeitungen?“), so es, en and de change the same way.
- The other phrase rules (`not-x-but-y`, `signpost`, `inflated`) and the site's own phrases still match anywhere.
- A quoted phrase stays unmarked, as before.

## Requirements

- FR-4901 A `stock-opener` or `closer` phrase is marked only when it opens a sentence or a paragraph.
- FR-4902 Inside a sentence it isn't marked, in es, en and de.
- FR-4903 Other phrase rules are unchanged.

## Tests

`features/writing-openers.feature` (@F049: Manuel's two examples and other phrases inside a sentence, unmarked; the same phrases opening a sentence, after a full stop, a colon, `¿` or a bracket, still marked).
