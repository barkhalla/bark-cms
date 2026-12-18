# Feature Specification: More writing patterns, and lists of three that show up

**Feature Branch**: `writing-check-fixes`

**Created**: 2026-12-18

**Status**: Implemented

**Input**: Manuel showed writing patterns (045) to people and tried to get "Three in a row" to mark something: with the pattern ticked, nothing was marked. Its rule only took lists of three single lowercase words, and only from three such lists and 3 per 1,000 words; across the 99 test texts it marked nothing. A reviewer's notes on a post listed habits the check didn't know: a punchline ending nearly every paragraph, sentences that announce the next one, lists of three built the same way, mirrored pairs, very short sentences for drama, a personified joke, a closing callback, no contractions, even paragraph lengths. Manuel chose four (2026-12-18): lists of three, announcing sentences, punchline endings, even paragraphs. Rules only, no AI service.

## Decisions

- **Lists of three** (`triad`, renamed "Lists of three") marks lists whose three items are built the same way, of any length up to eight words:
  - items that start with the same word: "every rope, every sail and every bolt", "our time, our projects and our lives". Words with the same first four letters count as the same ("jede Seite, jeden Link und jedes Bild"), and so do articles ("the title, a summary and the date");
  - items that are each a question word: "what you liked, where you got stuck, or which part broke";
  - single words, as before: "cold, wet and wonderful".
  It marks from **two** such lists in a text; one list alone is left. The old exceptions stay: examples after "such as", lists with a function word, and lists whose words the text keeps using.
- **Announcing sentences** join "Signpost": "Here's how…", "Here's what…", "Here's the thing", "What happened is simple", "The short answer is", "Let me explain", and the same in Spanish and German.
- **Punchline endings** (`punchline`, new): a paragraph of two or more sentences ending on a line of two to six words. Marked when at least three paragraphs do it and they are at least half of those paragraphs. Each of those last lines is marked. Web addresses and repeated lines ("See the test here.") don't count.
- **Even paragraphs** (`even-paragraphs`, new): six or more paragraphs, every one of two to four sentences, and their lengths in words close (spread under 45 % of the mean). One mark, on the first sentence.
- Settings → Writing patterns says under a pattern when it needs more than one place: "From two lists in one text", "From three paragraphs", "From six paragraphs". A writer trying a pattern on one sentence knows why nothing shows.
- Not done, from the same notes: very short sentences alone (too many headings and list labels), mirrored pairs and missing contractions (they marked careful posts), the personified joke and the closing callback (they need judgement, not counting).

## User Scenarios & Testing *(mandatory)*

1. **Given** two lists of three built the same way, **Then** both are marked; one alone isn't.
2. **Given** "What happened is simple.", **Then** it is marked as a signpost.
3. **Given** four paragraphs ending on short lines, **Then** the short lines are marked; one such paragraph among longer endings isn't.
4. **Given** six paragraphs of the same shape, **Then** the first sentence is marked; a long paragraph or a one-line one among them breaks it.
5. Careful writing stays at no more than 4 marks per 1,000 words.

## Requirements *(mandatory)*

- **FR-6201** `triad` marks parallel lists (same first word, an article each, or a question word each) and single-word lists, from two in a text.
- **FR-6202** `signpost` includes sentences that announce the next one, in en, es and de.
- **FR-6203** `punchline` marks short last lines when three or more paragraphs, and at least half of those with two or more sentences, end on one.
- **FR-6204** `even-paragraphs` marks a text of six or more paragraphs all of two to four sentences and similar length.
- **FR-6205** Settings shows when a pattern needs more than one place.

Tests: `features/writing-rhythm.feature`, `features/ui-writing-patterns.feature`.
