# 061 · Rules lists (experimental)

Some lists are rules: each item says *when* it applies and *what* happens, and the site takes the first item that applies. A villager's day in a game ("when it rains, go inside; at dusk, sit by the fire"), opening hours with holiday exceptions, which banner a page shows. In a plain list the conditions are inside the items: to read the list you open every row, and nothing says that a row can never apply because the ones above it always come first.

`look: rules` shows such a list as what it is: every row carries its conditions, a row that can never apply says so, and a table shows which item applies in each case. **It changes what the editor sees, never what is saved**, and Bark doesn't run the rules: the site still decides what they mean.

Names: *Rules list* · *Lista de reglas* · *Regelliste*.

Tried first with a stock list (2026-12-18, The Runic Edda's villager routines, 10 files): adding, dragging and saving worked; reading didn't. A rule added at the bottom looked fine and could never run. Mockup and both videos: session of 2026-12-18.

## Decisions (2026-12-18)

- **A look, not a type.** The field stays a `list` with `fields`; the file is the same with or without the look. Taking `look: rules` away gives back the plain list.
- **Experimental.** It sits in Settings → Experimental, and the table carries the badge. What is shown, and the words, may change between patch releases; `look`, `when` and `falls_through` in the configuration stay.
- **On where the configuration says so.** `look: rules` on a list is the switch. There is no second switch in Settings: two places to turn one thing on is one too many. Settings → Experimental → Rules lists explains it and names the lists that use it.
- **The first item that applies wins.** That is the only reading for now. "Every item that applies" is left for later.
- **Conditions are choices.** `when` names fields of the item of type `select`. A choice with nothing chosen means "always". Dates, numbers and text can't be conditions yet: their cases can't be listed.
- **Items the site may pass over.** `falls_through: { activity: [sit] }`: an item whose `activity` is `sit` may not apply even when its conditions hold (the seat is taken), so the next one that applies is named after it, and it never hides the items below.
- **The table needs one or two conditions.** With three or four, rows and warnings are shown and the table isn't. More than four, or more than 1,000 cases, is a configuration error.
- **Out of scope:** running the rules, a "test a case" box, sections (`types`), editing `look` and `when` in Settings (YAML only for now; Settings keeps them).

## Configuration

```yaml
- name: steps
  label: Steps
  type: list
  look: rules
  when: [phases, weathers]
  falls_through: { activity: [sit] }   # optional
  summary: "{{fields.activity}} · {{fields.place}}"
  fields:
    - { name: phases, label: Time of day, type: select, options: [dawn, day, dusk, night], multiple: true }
    - { name: weathers, label: Weather, type: select, options: [clear, snow, rain], multiple: true }
    - { name: place, label: Place, type: string }
    - { name: activity, label: Does, type: select, options: [stand, sit, inside] }
```

## What the editor sees

1. **Rows**: the item's number, its conditions as small boxes ("rain", "dusk"), or "always" when it has none, then its summary.
2. **A warning under a row that can never apply**: "Never applies: the ones above always come first."
3. **What applies when**: a table with the first condition across and the second down (one row with a single condition). Each cell names the item that applies: its number and summary; "2 → 3" when item 2 may be passed over; a dash when nothing applies.
4. **With JavaScript** the rows, warnings and table follow the form as it changes, and pointing at a row (or moving the focus into it) marks its cells. **Without JavaScript** they show the list as it was sent: after every add, move, duplicate and remove.

## Requirements

- FR-6101 `look: rules` is for a `list` with `fields`. On a list with `types` or `field`, or on another type, it is a configuration error that names the field.
- FR-6102 `when` is a list of one to four names of the item's fields, each a `select` with fixed options (its own or a shared list), none twice. Missing, empty, an unknown name or a field of another type is a configuration error that names the field. `when` or `falls_through` without `look: rules` is one too.
- FR-6103 `falls_through` maps a single-choice `select` field of the item to one or more of its options. Anything else is a configuration error that names the field.
- FR-6104 The cases are every combination of the options of the `when` fields. More than 1,000 is a configuration error that says how many there are.
- FR-6105 An item applies in a case when, for every `when` field, it has nothing chosen or the case's option is among its choices.
- FR-6106 In a case, the items that apply are taken in order; the first that doesn't fall through ends the list. Those are the items "that may apply" in the case; the first is the one shown.
- FR-6107 An item that may apply in no case never applies. An item that isn't finished yet (a required field of it is empty) is left out of the cases and gets no warning.
- FR-6108 Rows show the number, the conditions in the order of `when`, and the summary. Conditions show an option's label when it has one.
- FR-6109 The table is shown with one or two `when` fields and at least one item. It is a real table: a caption, column and row headers, and each cell's text complete without colour. On a phone it scrolls inside itself; the page never scrolls sideways.
- FR-6110 The saved file is byte-identical to the one a plain list saves. Unknown keys inside items are kept, as in any list.
- FR-6111 `bark check` notes every item that never applies: `routines/gudrun.json: Steps 7 never applies: the ones above always come first`. A note, never an error.
- FR-6112 Settings keeps `look`, `when` and `falls_through` when a collection or its fields are changed there, and refuses a change that would leave the look without one of its conditions, as it refuses any change that makes the configuration invalid.
- FR-6113 Settings → Experimental → Rules lists: what it is, the experimental note, the lines to add to `bark.config.yml`, and the lists that use it by collection and field.
- FR-6114 In English, German and Spanish.

## Tests

- `features/rules-look.feature` (@F061): what applies in each case, falling through, never applies, an unfinished item, the file unchanged by the look, configuration errors, `bark check` notes, Settings keeping the look.
- `features/ui-rules-look.feature` (@F061 @ui): rows with conditions and the table without JavaScript, the warning after moving a row with the arrows; with JavaScript, the table following a tick; Settings → Experimental → Rules lists; a phone.
