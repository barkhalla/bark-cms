# Implementation Plan: The Panes Layout

**Spec**: [spec.md](./spec.md)

| Part | Where | How |
|---|---|---|
| Config | `cms/config.ts`, `cms/schema.ts` | `site.layout` (`sidebar`/`panes`) joins the look; `setLook()` takes any part of the look, so the layout can be set on its own. |
| Settings | `settings/+page.svelte`, `+page.server.ts` | "Layout" cards (Sidebar, Panes) in Settings → Look, saved with "Save look". |
| Rail | `+layout.svelte` | In Panes only: home, Media, Settings, sign-out as icons with hidden text. From 64rem the shell is rail · collections · page, and the sidebar hides its head, site links and account (they are in the rail). Below 64rem the rail is hidden and the sidebar is whole. |
| Entries pane | `[collection]/+layout.server.ts`, `+layout.svelte` | The layout loads the entries only in Panes (FR-1704) and the list page reuses them. From 64rem: a sticky pane (title, +, search with JavaScript, entries with the open one marked) beside the page; on the collection page the main area says "Choose an entry". Below 64rem the wrappers are `display: contents` and the pane is hidden, so the pages are the Sidebar pages. |
| Editor | `app.css`, `PageBar.svelte` | Between 64rem and 85rem in Panes the details go under the fields and the bar puts the breadcrumb on its own line. |

## Tests

`features/panes.feature`: writing and removing `site.layout`, keeping the theme; in the browser (no JavaScript) the pane beside an entry, moving to another entry, the collection page, choosing Panes in Settings, and an 800 px screen that keeps the Sidebar. `features/look.feature` names a wrong `site.layout`.

## Constitution Check

- III: scenarios first (steps for a pane that did not exist).
- IV: a wrong `site.layout` is a configuration error naming the key.
- V: CSS alone decides where Panes applies; the pane's search is the only JavaScript part and is hidden without it.
