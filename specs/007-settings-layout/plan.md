# Implementation Plan: Clearer Collection Settings + Confirm Dialog

**Spec**: [spec.md](./spec.md)

## Design

- `src/routes/settings/[collection]/+page.svelte` rewritten as three `<section>`s (grid: 200 px intro column + content), collapsing to one column on phones.
- Field table: one `<details name="field">` per field. The shared `name` makes them an exclusive accordion in the browser itself, with no script. `<summary>` is the table row; the editor form is the open part. Up/Down and "Remove field…" live in the editor.
- `ConfirmDialog.svelte`: a `<dialog>` rendered with `open` by the server when `?remove=` is set, over a backdrop. With JS, `onMount` re-opens it with `showModal()` (focus trap, Escape). The `cancel` event and the Cancel link both navigate back to the page without the parameter. The confirm form posts to the existing actions with `confirm=yes`.
- `load` resolves `?remove=<field>` and `?remove=collection` to a label (unknown → no dialog).

## Constitution Check

| Principle | Status |
|---|---|
| II. Never lose data | ✅ every removal passes through the dialog; actions still require `confirm=yes` |
| V. Progressive, accessible | ✅ URL-driven dialog works without JS; real `<dialog>` with `aria-labelledby`; `<details>` accordion is native |
| III | ✅ `features/settings-layout.feature` (`@ui`, one `@js`) |
