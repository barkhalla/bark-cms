# Implementation Plan: Phones and Tablets

**Spec**: [spec.md](./spec.md)

CSS only, in the components that own each problem; no markup changes beyond a `data-cell="required"` and a wrapper for the header links.

| Problem | Fix |
|---|---|
| Header | `+layout.svelte`: under 40rem a grid: logo + links on the first row, the menu across the second, the signed-in line under it |
| Field table | `settings/[collection]`: under 40rem the row is a two-line grid (label / key · type · Required), no header row |
| Collection bar, list bar | wrap under 40rem; buttons never break |
| Image field | `EntryForm`: `min-width: 0` on the inputs column, file input `max-width: 100%`, smaller preview on phones |
| Media upload | `media`: the row wraps, file input `max-width: 100%` |

**Test**: `features/ui-responsive.feature` (`@ui`), a Scenario Outline over every page at 390 and 768 px that measures sideways scrolling and cut text in the real browser. Red first.

## Constitution Check

✅ III (scenario first), ✅ V (CSS only, works without JS), ✅ the rest are untouched.
