# 055 · Character limits

A title, an SEO title or a meta description often has a length it should keep: search engines cut a title after about 60 characters and a description after about 160, and a site's design may break with a longer heading. Until now only a group with `preview: search` counted, against fixed numbers. Any text field can now say how long it may be.

Designs: Figma, file "Pixel + Steam & Itch Assets", page "Bark", section "Bark · character limits · proposals" (rows 1–5).

## Decisions (Manuel, 2026-12-16)

- **The counter (C1)**: always shown on the label's line, "39 / 60", like the search group's counters. Writers see the limit before they reach it.
- **Going over (L3)**: a warning by default; the field says when it's a limit. `max_length: 60` warns: the count says "16 over" and saving works. `hard_limit: true` makes it a limit: nothing is saved until the text fits, the status names the field and leads to it, and a line under the field says how much to remove.
- **More than one field to fix (D, Manuel, 2026-12-16)**: Save stays on, so it can be reached with the keyboard and always answers. Pressing it with problems saves nothing and shows a box above the form, "There are 2 problems", with a link to each field; the focus moves to the box. Chosen over a count (A), naming every field in the status (B) and a count that steps through (C) as the most accessible: the error-summary pattern of GOV.UK and WCAG 3.3.1/3.3.3. Figma: row 6 of the section.
- **An icon and two colours (I2)**: the count gets an icon when something needs attention, so colour isn't the only signal. A warning is amber (the writing patterns' colour) with a triangle; a limit is red with a circle.
- **Too short** works the same way: `min_length: 50` counts "40 / 160 · 10 to go" until there's enough.
- **What counts**: characters as a reader sees them (an emoji or an accented letter is one), in the text as it will be saved, without spaces at the start and end. The browser and the server count the same way.
- **Left for later**: colouring the characters past the limit inside the box (the designs show it; a plain input can't colour part of its text without an overlay that has to line up with every theme and font), and limits on Markdown fields.

## Requirements

- FR-5501 `max_length` and `min_length` are whole numbers above 0, on `string` and `text` fields only; `min_length` can't be more than `max_length`; `hard_limit: true` needs one of them. Anything else is a configuration error that names the field.
- FR-5502 A field with a limit shows its count on the label's line: `n / max`, `n / max · k over`, `n / max · k to go` under a minimum (`n · k to go` with only a minimum). Without JavaScript the count is the one of the stored text; with it, it follows the typing.
- FR-5503 Over a limit or under a minimum, the count gets an icon: a triangle in amber for a warning, a circle in red for a hard limit. The field's line turns red only for a hard limit.
- FR-5504 A hard limit that isn't met doesn't turn Save off. The status says "Shorten {field} to save" (or "Write more in {field} to save"), or "Fix 2 fields to save" with more than one, and links to the first; under the field: "At most 70 characters. Remove 3 to save." / "At least 50 characters. Add 10 to save."
- FR-5505 The server refuses a save that breaks a hard limit with that message, so it holds without JavaScript and for every way in. A warning never stops a save.
- FR-5506 A group with `preview: search` counts its title and description against their own `max_length` when they have one, else 60 and 160 as before.
- FR-5507 `bark check` reports a broken hard limit as an error (the check fails) and a broken warning as a note.
- FR-5508 Settings → a collection → a field of type text: **Length**, with *At least … characters*, *At most … characters*, and *Don't save until it fits*. Empty means no limit. Changing the type to one without text removes them.
- FR-5509 The count belongs to the field for screen readers (`aria-describedby`); going over, back under, or reaching a minimum is announced once, not every keystroke.
- FR-5510 In English, German and Spanish.
- FR-5511 Pressing Save while a hard limit isn't met saves nothing. Above the form a box says "There are 2 problems" ("There is 1 problem"), "Nothing was saved. Fix these, then save again.", and lists each problem as a link that puts the cursor in its field. The focus moves to the box; the status says "Not saved: 2 problems". The box follows the fixes and goes once there are none. Without JavaScript the server's answer has the same box, listing every field it refused.
- FR-5512 A field that isn't valid has a red border and a red message, whatever the reason.

## Tests

- `features/character-limits.feature` (@F055): configuration errors, a warning that saves, a hard limit the server refuses (too long and too short), the search group using the field's limit, `bark check` errors and notes, Settings writing and removing the limits.
- `features/ui-character-limits.feature` (@F055 @ui): the count beside the label, following the typing with its icon, the status for a hard limit with Save still on, two problems listed in the box with the focus on it and nothing saved, the links into the fields, the box going once both fit, the box without JavaScript.
