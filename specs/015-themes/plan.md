# Implementation Plan: Themes and Dark Mode

**Spec**: [spec.md](./spec.md)

| Part | Where | How |
|---|---|---|
| Config | `cms/config.ts` | `site.theme` (`classic`/`soft`) and `site.appearance` (`system`/`light`/`dark`), validated with a message per key; `DEFAULT_LOOK`. |
| Writing | `cms/schema.ts` | `setLook()` writes non-default values under `site`, removes defaults, and removes `site` when it is empty (same rule as live reload). |
| Settings | `settings/+page.svelte`, `+page.server.ts` | A "Look" section: theme cards with a fixed sample of each theme, appearance pills, "Save look" (`?/saveLook`). |
| First paint | `+layout.server.ts`, `hooks.server.ts`, `app.html` | The root layout puts the look in `locals.look`; the hook's `transformPageChunk` replaces `%bark.look%` on `<html>` with `data-theme` and `data-appearance`. The layout keeps them in sync after client-side saves. |
| Tokens | `app.css` | One block of variables per theme × appearance; `system` uses `prefers-color-scheme`. Soft adds boxed, rounded fields and the system UI font for controls (no new dependency). Components use only variables (fixed greys replaced). |

## Tests

`features/look.feature`: domain scenarios (defaults, writing and removing, next to live reload, wrong values) in the acceptance and GitHub profiles, and `@ui` scenarios for Settings, "Match the computer" with an emulated dark/light computer, and "Always light".

## Constitution Check

- I, II: only `bark.config.yml` changes, by the same editor that keeps untouched lines (feature 002).
- III: scenarios first; red (`setLook is not a function`, missing look) before the code.
- IV: configuration only; wrong values give a readable message.
- V: the look comes from the server and CSS; nothing needs JavaScript.
