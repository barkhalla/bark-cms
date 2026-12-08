# Implementation Plan: Sidebar and Editor Details

**Spec**: [spec.md](./spec.md) · **Design**: canvas "Bark CMS — sidebar layouts", artboards *Chosen · Sidebar* and *Tablet and phone*

## Approach

| Part | Where | How |
|---|---|---|
| Frame | `src/routes/+layout.svelte` | A two-column grid: sticky sidebar (100vh, its own scroll for the collection list) and `main`. The header menu of feature 006 (`CollectionMenu.svelte`) is removed. |
| Collections | same | Links in config order, `aria-current` on the open one. The list is `min-height: 0; overflow-y: auto` inside a flex column, so it takes what is left and Media, Settings and the signed-in line stay visible. |
| Filter | same | A `type="search"` field bound to a `$state`; hidden with `@media (scripting: none)` because it can't work without JavaScript. |
| Folding | same | Under 56rem (896 px): with scripting the sidebar is `display: none` until "Menu" opens it as a drawer with a scrim; Escape, the scrim, the close button and any navigation close it. Without scripting the sidebar is a block above the page. CSS decides (`scripting` media feature), so nothing jumps during hydration. |
| Editor | `EntryForm.svelte`, `app.css` | The form becomes `display: contents` and renders two groups: main fields (string, text, markdown, image) and details (date, select, boolean). The page wraps them in `.editor-grid` (`1fr 18rem`) and adds `.editor-meta` (file path, delete form) under the details. The delete form stays a separate form, so it still needs the tick (Constitution II). |
| Top bar | `PageBar.svelte` | Sticky bar with where-you-are (the `h1`), a fixed-width status slot (ready for feature 016) and Save, which is `<button form="entry-form">`: a plain HTML submit, no JavaScript. |
| Tokens | `app.css` | New variables (`--soft`, `--hover`, `--accent`, `--radius`, `--font-ui`, `--sidebar`, `--page`, `--gutter`) so feature 015 can swap themes without touching components. |

## Tests

`features/ui-sidebar.feature` (`@ui`, 12 scenarios), replacing `features/collection-menu.feature`. Measured in the real browser: link lists, `aria-current`, scroll heights, bounding boxes of fields, visibility at 390/768/1280 px, with and without JavaScript. Feature 013's phone and tablet checks keep running on every page.

## Constitution Check

- I, II, VI: untouched. Delete still needs its confirmation tick.
- III: scenarios written first; the editor scenarios were red until `EntryForm` was split.
- IV: no new configuration.
- V: everything works without JavaScript; only the filter and the folding need it and are hidden without it.
