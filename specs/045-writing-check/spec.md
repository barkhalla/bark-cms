# 045 · Writing patterns

Issue #80. While someone writes in a `markdown` field, Bark underlines the phrases readers skim past ("It's not X, it's Y", "In today's world…", lists of three) and says what to do instead. **Bark points at patterns; the writer decides.** It never rewrites, never scores a text, never blocks a save, and never claims to detect AI: the same patterns show up in AI drafts and in people's own writing (see Calibration).

Names: *Writing patterns* · *Patrones de escritura* · *Schreibmuster*. It runs in the browser: no AI service, no key, nothing leaves the site.

Designs: https://claude.ai/artifact/MRBqP42pZ8zjPL4B91EYmo (editor, phone, tip styles, the Writing box, Settings, the pattern table).

## Why

A writer can't see their own patterns while typing; an editor can show them. 031 was built for a site whose AI-made articles were being rewritten; «no es X, sino Y» was the pattern that gave them away.

## Decisions (2026-12-15)

- **Tip style B, lightened:** a black card under the mark. Small amber pattern name (11 px, spaced capitals), the tip in one or two lines (15 px), then "2 of 7", **Ignore here** and **Next ›**. No shadow, square corners (Classic). On phones the same card comes up from the bottom as a sheet with 48 px buttons. Rejected: a hover-only label like Claude's (A: unreachable by touch and keyboard), notes in the margin (C: no room in Panes, on phones, beside the details column).
- **Marks:** a 2 px dotted amber underline (`#b45309`), 5 px below the text; the open one also gets a pale amber background. `[TK: …]` keeps its yellow.
- **Experimental (2026-12-15, after the El Destape video):** the rules aren't proven yet, so the feature sits in its own **Experimental** group at the bottom of the Settings sidebar, and the Writing patterns box and Settings page carry an "Experimental" badge. Rules, tips and thresholds may change between patch releases. The configuration key stays `writing:` (no `experimental:` wrapper), so sites don't edit their config when the badge goes.
- **Off until an admin turns it on** (Settings → Experimental → Writing patterns). Each writer can then switch the marks off for themselves in the Writing box; that choice is kept in their browser.
- **The content's language is set apart from Bark's own language** (`site.language` is the interface). `writing.language: es | en | de`; a page in several languages (024) uses each file's locale when it is one of those. Unknown language: only the measured rules run.
- **Three languages to start: Spanish, English, German.** German has the thinnest published evidence; its phrase list is a starting point the test texts calibrate.
- **Out of scope:** rewriting, a "humanize" button, an AI percentage, an external detector (Pangram: later, opt-in, server-side key).

## What the writer sees

1. **Marks in the text** of every `markdown` field, rich editor only. They are ProseMirror decorations: the saved Markdown is byte-identical, and 031's round-trip fixtures must still pass.
2. **The tip** opens on click or tap on a mark, or with **Alt+Enter** while the cursor is in one. **Esc** closes it, typing closes it. **Next ›** moves the cursor to the next mark in the document and opens its tip; at the end it wraps to the first. **Ignore here** hides that one mark for this writer (kept in the browser by file, pattern and the marked text, so an edit to the text brings it back).
3. **The Writing patterns box** in the details column: an "on" switch, "**7 marks** in 92 words · 10.7 per 1,000", and one row per pattern with its count. Opening a row shows the tip and the marked places as buttons that jump there. States: off for you, reading (skeleton while the editor loads), no marks ("A clean check doesn't mean a text is good…"), marks. Under the list: *Patterns, not proof. You decide what stays.*
4. **No JavaScript:** the plain text box as today, no check.

## Configuration

```yaml
writing:
  check: true              # off when missing
  language: es             # es, en or de
  off: [same-length]       # rule ids to switch off
  phrases:                 # the site's own phrases to mark
    - sin lugar a dudas
    - { text: experiencia única, tip: Di qué la hace única. }
```

Settings → Experimental → **Writing patterns** (its own group, after Advanced): the switch, the language, a checkbox per rule, and the site's phrases as a text box (one per line; a line starting with `=` is the tip for the phrase above). Invalid values stop the configuration with a message, as elsewhere.

## The rules

The phrase lists per language and the tips are in `src/lib/writing/rules.ts`; the measured rules are shared by all. Each rule: `id`, `name` and `tip` per language, and either phrases/patterns or a function. Phrases match whole words, case-insensitively, typographic and straight quotes alike. `stock-opener` and `closer` phrases count only when they open a sentence or a paragraph (049).

| id | Pattern | es | en | de | Tip |
|---|---|---|---|---|---|
| `not-x-but-y` | "Not X, but Y" | «no es X, sino Y», «no solo… sino también», «no se trata de X, (se trata de|sino de) Y» | "not X, but Y", "not just/only… but (also)", "it's not about X, it's about Y" | „nicht X, sondern Y“, „nicht nur … sondern auch“, „Es geht nicht um X, sondern um Y“ | Say Y directly, with the fact behind it. |
| `stock-opener` | Stock openers | «En un mundo donde», «En la era de», «Hoy en día» | "In today's (fast-paced) world", "In an era where", "When it comes to" | „In der heutigen (schnelllebigen) Welt“, „In einer Zeit, in der“, „Wenn es um … geht“ | Cut it; start with the thing itself. |
| `signpost` | Signposts | «Cabe destacar», «Es importante señalar», «Vale la pena mencionar» | "It's worth noting", "It's important to (note/remember)", "Notably" | „Es ist wichtig zu beachten“, „Es sei darauf hingewiesen“, „Grundsätzlich gilt“ | Cut it. If it matters, the sentence shows it. |
| `inflated` | Inflated words | «juega un papel (crucial/clave/fundamental)», «sumérgete», «Descubre», «sin precedentes» | "plays a crucial/pivotal role", "delve into", "seamless", "unlock", "elevate", "game-changer" | „spielt eine entscheidende Rolle“, „Tauchen Sie ein“, „nahtlos“, „ganzheitlich“, „aufs nächste Level heben“, „revolutionieren“ | Say what it does, with a number or a name. |
| `connectors` | Stacked connectors | «Además», «Asimismo», «Por otro lado», «Por último» | "Moreover", "Furthermore", "Additionally" | „Darüber hinaus“, „Zudem“, „Des Weiteren“, „Außerdem“ | Drop the connector; let the order carry it. |
| `closer` | Summary closers | «En definitiva», «En resumen», «En conclusión» | "In conclusion", "Ultimately", "At the end of the day" | „Zusammenfassend lässt sich sagen“, „Letztendlich“, „Fazit:“ | End on the strongest fact, not a recap. |
| `triad` | Three in a row | «única, auténtica y memorable» | "fast, simple and secure" | „schnell, einfach und sicher“ | Keep the one that matters. |
| `question-answer` | Question, then its answer | «¿Por qué…? Porque…» | "Why does it matter? Because…" | „Warum ist das wichtig? Weil …“ | State the answer. |
| `same-length` | Same-length sentences | measured | | | Vary the rhythm: a short one, then a long one. |
| `nothing-concrete` | Nothing concrete | measured | | | Add what only you know, or a [TK: …]. |
| `ending-repeats` | Ending that repeats | measured | | | End on the strongest fact. |

How the structural and measured ones are found (first thresholds; the test texts set the final ones):

- `connectors`: a connector opening a sentence, when two sentences in a row or three in one paragraph open with one. A single «Además» is fine.
- `triad`: a list of three single lower-case words (`A, B y C`, `A, B and C`, `A, B und C`) that ends the phrase, marked only when the text has three or more such lists. Left out as facts: lists after "such as/como/wie", lists that run on ("insects, amphibians and small mammals"), lists with a word under three letters or a function word, Spanish imperatives with a pronoun ("ábrelo y ponlo"), and lists where two of the words appear elsewhere in the text ("hierro, zinc y selenio" in an article about iron and zinc).
- `question-answer`: a sentence ending in `?` whose next sentence starts with «Porque» / "Because" / „Weil“, or with a word of the question.
- `same-length`: a paragraph of 4 or more sentences whose word counts vary by less than 25% (coefficient of variation). Marks the paragraph's first sentence.
- `nothing-concrete`: a paragraph of 80 or more words with no digit, no capitalised word inside a sentence, no month or weekday, no quotation and no link. Marks its first sentence.
- `ending-repeats`: the last paragraph, when 60% or more of its content words (stop words removed) already appear in the first two paragraphs.

Tips never suggest inventing anything: no fake anecdotes, no typos added to look human. A pattern is replaced with a fact, a source, a scene or a `[TK]`.

## How it's built

- `src/lib/writing/`: `analyze(blocks, lang, options) → { marks: { block, from, to, rule }[], words }`, plain functions with no editor or server code, so the editor, the tests and a later `bark check` share them. A phrase inside quotation marks is an example, not a use, and isn't marked.
- `src/lib/richtext/writing.ts`, a ProseMirror plugin: it maps each text block to plain text and back to document positions, analyses the document on each change, or for texts over about 1,500 words moves the marks along and looks again after a 250 ms pause (7,000 words take about 20 ms), and draws decorations. The tip is part of `MarkdownField`; the Writing patterns box (`WritingBox`) reads a `WritingState` the entry form shares with every markdown field. Ignored marks and the writer's switch are kept in `localStorage`.
- Turned on per field by the server (`writing.check` and the entry's language), so nothing loads for sites without it.

## Requirements

- FR-4501 With `writing.check: true`, `markdown` fields mark the rules' matches in the content's language; without it nothing is marked or loaded.
- FR-4502 Marks never change what is saved: every round-trip fixture comes back byte for byte with marks on.
- FR-4503 A mark opens its tip by click, tap or Alt+Enter; Next and Ignore here work as above; Esc and typing close it.
- FR-4504 The Writing box shows the counts per rule and per 1,000 words, jumps to each place, and its switch hides all marks for that writer.
- FR-4505 `writing.language`, `off` and `phrases` work as above, also from Settings → Writing; invalid values are explained.
- FR-4506 Rules for es, en and de as in the table; the measured ones in every language.
- FR-4507 With JavaScript off, the text box works as before.
- FR-4508 (follow-up, if time allows) `bark check` prints the counts as notes, never errors.

## Calibration (2026-12-15)

Test texts in `features/fixtures/writing/<lang>/<set>/`, used with permission: El Destape (es; its PacoCMS versions and its current ones are both AI-made), manuelsanchezdev.com (en; posts before August 2026 are the author's own, later ones were made with Claude and the clarity skill), and unedited AI drafts in es, en and de. German writing by a person was checked locally only and is not in the repository. `node --import tsx scripts/writing-calibrate.ts` prints the rates.

Marks per 1,000 words: AI drafts 2.7–4.5, the author's own English 3.1, AI cleaned with clarity 2.1–2.7, German by a person 3.6. **No set of rules separates AI from human writing** here, so the check is framed as patterns, not detection. `triad` first marked 7 per 1,000 words of human writing (any list counted); it now counts only lists of three lower-case single words, not after "such as/como/wie", and only when they come back (3+ in the text, 3 per 1,000 words).

Second pass, after the El Destape video: «¿Es sana una alimentación 100 % vegana?» still got 8 `triad` marks, all lists of facts («embarazo, lactancia e infancia», «hierro, zinc y selenio») or instructions («citas, ábrelo y ponlo»). With the exclusions above, `triad` marks nothing in any real text of the test sets (the strongest candidates left were 1–2 per text, below the 3 needed), and all marks per 1,000 words became: es AI 2.6, es current El Destape 1.2, en AI 3.0, en own 1.7, en cleaned 0.9, de AI 3.3, de by a person 3.5. The rule now fires only on text that really leans on lists of three.

## Gate

- Every existing round-trip fixture still passes.
- On careful writing (the author's own, and AI cleaned with clarity) the average stays at about 4 marks per 1,000 words or fewer, so a text never looks covered in underlines.
- A sample of each rule's marks is read; a rule where more than 1 in 5 marks are wrong is fixed or cut.
- The browser tests: marks appear, a tip opens by click and Alt+Enter, Next walks, Ignore hides, the box counts and jumps, the switch hides, the phone sheet, no-JS.

## Demo

Both example sites turn it on (`writing.check: true`) and add one sample post with a few patterns, so a visitor who tries the CMS sees the underlines and a tip at once.
