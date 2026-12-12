# Feature Specification: The details column stays in view

**Feature Branch**: `fix/sticky-details`

**Created**: 2026-12-12

**Status**: Building · **0.3.5**

**Input**: Manuel, on a long article in El Destape: the date, categories and Draft scroll away with the fields. Should the column on the right stay?

## Decisions

- **The column on the right is one piece:** the details (dates, choices, Draft, side groups), then the file and Delete.
- **It stays under the top bar while the fields scroll, when all of it fits** in the window under the bar.
- **When it is taller than that, it scrolls with the page,** as before: a column that stays would hide its end (the file and Delete) until the end of the form.
- **The page's room at the end doesn't count** (0.3.6): it sits inside the editor's grid, so the column can ride down to the very end of the page.
- **It decides again** when the column grows (a side group opens, a category is added) and when the window changes size.
- **Below the 48rem editor width** the column is under the fields and nothing changes. Nor in a page in two languages, where the files go below.
- **Without JavaScript** it scrolls with the page.
- **Delete still works without JavaScript.** Its checkbox and button belong to their own form, so ticking it never counts as an unsaved change.
