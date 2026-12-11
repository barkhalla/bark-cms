# Feature 020: Settings pages

Settings was one long page where collections, lists, media, the look and live reload all had the same weight. It is now one page per topic, grouped, with its own address. The proposals and the chosen one (C) are on the design canvas.

## Pages

| Group | Page | Address |
|---|---|---|
| | Overview | `/settings` |
| Content model | Collections | `/settings/collections` (new: `?new`) |
| Content model | A collection | `/settings/collections/{name}` |
| Content model | Shared lists | `/settings/lists` |
| Site | Media | `/settings/media` |
| Site | Appearance (layout, theme, light or dark) | `/settings/appearance` |
| Site | Publishing (live reload) | `/settings/publishing` |
| Advanced | bark.config.yml as text | `/settings/raw` |

## Requirements

- **FR-2001** In Settings the sidebar is the settings menu, with "← Back to content" and the current page marked. In Panes the rail keeps a gear for Settings, and the column shows the same menu.
- **FR-2002** The overview lists every page with a one-line summary of how it is set up now. On a phone it is the settings menu.
- **FR-2003** Collections is a table: label, folder, number of fields, and the collections whose reference fields point to it. "New collection" opens a dialog; it works without JavaScript.
- **FR-2004** Every save stays on its page and says "Saved".
- **FR-2005** The old `/settings/{collection}` addresses redirect to `/settings/collections/{collection}`.
- **FR-2006** Going into Settings the menu slides in from the right and the page fades up; back to content the collections slide in from the left. About 0.2 s, and none with reduced motion.

Tests: `features/settings-pages.feature`.
