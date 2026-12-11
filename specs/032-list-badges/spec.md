# Feature Specification: Badges in the entry list

**Feature Branch**: `032-list-badges`

**Created**: 2026-12-11

**Status**: Built · **0.3.0**

**Input**: eldestape's article list doesn't say which articles are drafts: "can we show something when borrador or when live?" tre-assets needs the same thing for "Needs fix" and "Provisional" across 253 assets. Scenarios are drawn in the canvas "Bark list badges: scenarios": drafts, many labels, a thumbnail, someone editing, no date, Classic and Soft, dark, phone.

## Decisions

- **Any yes/no or choice field can show in the list as a badge.** One option, `badge`, set on the field in `bark.config.yml` or with "Show in the list" in Settings:

  ```yaml
  - { name: draft, label: Borrador, type: boolean, badge: true }
  - { name: status, label: Estado, type: select, options: [Borrador, En revisión, Publicado], badge: [Borrador, En revisión] }
  - { name: labels, label: Labels, type: select, multiple: true, options: [Needs fix, Provisional], badge: true }
  ```

  - **Yes/no field:** the badge reads the field's label ("Borrador") and shows when the box is ticked. An unticked box shows nothing, so the list stays quiet and the exceptions stand out.
  - **Choice field:** `badge: true` shows the chosen option, or one badge per option of a multiple choice. A list (`badge: [Borrador, En revisión]`) shows only those options, so "Publicado" can stay unmarked.
  - **Other field types** refuse `badge`, with an error that says which types take it.
- **One look for every badge.** Small text in a frame: uppercase with a 1 px border in Classic, a grey rounded label in Soft. Dark mode uses the same shapes with its own colors. There are no per-option colors in 032: the label says what it is, and every badge has the same weight.
- **Where:**
  - **Desktop:** badges sit in a column between the title and the date, wrapping onto a second line when there are several. Titles keep their full width to the left and wrap as they do today.
  - **Phones:** badges go under the title, on one line with the date.
  - **Order:** the configuration's field order, then the options' order.
- **Filter above the list.** When a collection has badges, the list gets links: "All 18 · Borrador 7 · En revisión 1", one per badge value, with counts. A yes/no field may name its unticked state for the filter only (`badge: { yes: Borrador, no: Publicado }`): it adds "Publicados 11" to the filter but never a badge on a row.
  - **The URL** keeps the filter (`?show=draft`), so a link and the back button work.
  - **Without JavaScript**, the links work the same.
- **Accessible:** the badges are text, read after the title. The filter is a list of links with the current one marked.
- **Translated and themed:** feature 029's three languages for "All", and feature 015's themes.
- **`bark check`** reports a `badge` on a field type that can't have one, and options in a `badge:` list that the field doesn't offer.

## User Scenarios & Testing *(mandatory)*

1. **Given** `draft` with `badge: true`, **When** an article is a draft, **Then** its row shows "Borrador". A published one shows nothing.
2. **Given** a multiple choice with two values chosen, **Then** the row shows two badges in the options' order.
3. **Given** three badges and a long title, **Then** the title wraps on the left, the badges wrap in their column, and the date stays aligned with the other rows.
4. **Given** a thumbnail and someone editing the entry, **Then** the badges sit between the title and the faces, and nothing overlaps.
5. **On a phone**, **Then** the badges show under the title with the date.
6. **When** "Borrador 7" is chosen, **Then** the list shows the seven drafts, and the URL keeps the filter.
7. **Given** `badge` on a text field, **Then** Settings and `bark check` say badges are for yes/no and choice fields.

Tests: `features/list-badges.feature` (configuration, the list's HTML, the filter with and without JavaScript) and screenshots of the canvas scenarios in both themes, light and dark, desktop and phone.

## Related, not in 032

These come from tre-assets' report:
- A searchable multi-select for long option lists (35 groups).
- Adding a new option from the entry form, for editors without Settings.
- A supported way for a site to share Bark's sign-in.

## Decided (2026-12-11)

Manuel looked at the canvas and liked it:
- **Placement:** a column before the date.
- **Unticked filter:** kept, as `badge: { yes, no }`.
- **Rows with many badges:** past three a row shows "+n", and the rest are in its title and read aloud.
- **The URL:** `?show=<field>:<value>`, for example `?show=draft:yes` and `?show=draft:no`.
- **Panes layout:** the badges show in the entries column, on one line with the date.
