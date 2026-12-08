# Implementation Plan: Saving and Loading States

**Spec**: [spec.md](./spec.md)

| Part | Where | How |
|---|---|---|
| State | `src/lib/save-state.svelte.ts` | `SaveState` (runes): clean → dirty → saving → saved (2 s) → clean, or failed. Typing during a save ends in dirty. `ready` is set on mount, so nothing changes before JavaScript runs. |
| Form | `EntryForm.svelte` | `use:enhance` with a submit function: `start()` before the request; a network error leaves the form untouched (`failed`); validation failures update the form and are `failed`; success is `done()`. `oninput`/`onchange` report typing. |
| Top bar | `SaveButton.svelte`, the two editor pages | The button (fixed min width, spinner, check, "Try again") and the status text in PageBar's fixed slot; `role="status"`, failures `role="alert"`. "Saved" after a redirect from New entry flashes too. |
| Loading | `+layout.svelte`, `app.css` | `navigating` from `$app/state`: a 2 px running line at the top of the content, and placeholder rows when the next page is a collection list. Reduced motion slows the animations. |

## Tests

`features/ui-save-states.feature` (`@ui`). Slow and broken answers are made with Playwright routes in the browser, so the server stays the real one: a 1 s delay on `?/save` POSTs, an aborted POST, a 1 s delay on `__data.json`.

## Constitution Check

- III: scenarios red first (4 failing, the no-JS one passing).
- V: everything is gated on `ready`/`@media (scripting)`; without JavaScript Save stays on and the page says "Saved." as before.
