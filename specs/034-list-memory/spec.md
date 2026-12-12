# Feature Specification: The list remembers its filter, and saving keeps the place

**Feature Branch**: `034-list-motion`

**Created**: 2026-12-12

**Status**: Built · **0.3.3**

**Input**: Manuel, on eldestape's articles with badges: the filter should animate, live in the address, and still be chosen after opening an article and coming back. And "when you save and you are in the middle of an article the save state sends you again at the beginning of the file, that is not good".

## Decisions

- **The filter is remembered** for each collection until the browser closes (a session cookie).
  - **Coming back** to the list, by the page bar, the sidebar or the back button, shows the same filter. The address says it (`?show=draft:yes`).
  - **"All"** goes to `?show=all` and forgets the filter.
  - **A filter that no entry matches any more** is forgotten.
  - **Without JavaScript** it works the same; the server does it.
- **Changing the filter animates the rows,** with the browser's view transitions. The rows that leave fade, the ones that stay slide to their new place, and the new ones fade in. The rest of the page changes at once.
  - **None** when the person asks for reduced motion, or in a browser without view transitions.
  - **No placeholder rows** for a filter change. They stay for opening a collection.
- **Saving keeps the place:** the page reloads its data where it was, with the focus where it was, instead of going to the top. Saving a new entry still opens it at the top.
- **Not in this version:** in the Panes layout the entries column has no filter yet.

## User Scenarios & Testing *(mandatory)*

1. **Given** the list shows "Borrador", **When** an article is opened and the page bar's link goes back, **Then** the list still shows "Borrador".
2. **Given** a filter was chosen, **When** the sidebar opens the collection, **Then** it shows the same filter.
3. **When** "All" is chosen, **Then** opening the collection again shows every entry.
4. **Given** an article scrolled to its last field, **When** it is saved, **Then** the page stays scrolled there and says "Saved just now".

Tests: `features/ui-list-memory.feature`.
