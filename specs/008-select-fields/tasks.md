# Tasks: `select` Fields and Shared Lists

- [x] T801 `features/select-fields.feature` (US1–US4, check) + steps → red
- [x] T802 `config.ts`: `select`, `options` (list or shared list name), `multiple`, top-level `lists:`; errors (FR-801, FR-804)
- [x] T803 `store.ts`: `applyChoice` (FR-802, FR-803); `forms.ts`: `getAll` for multiple
- [x] T804 `schema.ts`: `options`/`multiple` on add/update, dropped on type change; `setList`, `removeList`
- [x] T805 `check.ts`: values outside the options, list vs single value (FR-806)
- [x] T806 `EntryForm.svelte`: `<select>`, checkbox `<fieldset>`, "(not in the list)" values
- [x] T807 Settings: Choice type with Options / shared list / Several values (CSS `:has`, no JS); Lists section on the start page
- [x] T808 `features/ui-select-media.feature` (`@ui`) → green, all suites (also under `BARK_BASE_PATH=/admin`)
