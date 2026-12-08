# Feature Specification: Themes and Dark Mode

**Feature Branch**: `015-themes`

**Created**: 2026-12-08

**Status**: Implemented

**Input**: User description: "The layout switch only rearranges the screen; there should be another switch for the theme. A dark mode variant." Design: the canvas "Bark CMS — sidebar layouts", artboards *Settings · Layout, Theme and Appearance* and *Chosen* (light and dark).

## Clarifications

### Session 2026-12-08

- Q: Who chooses? → A: An admin, in Settings, for everyone who edits the site (Settings is admin-only). Stored in `bark.config.yml` under `site`, like live reload.
- Q: Inter for Soft's controls? → A: The system's interface font (SF Pro, Segoe UI, Roboto). It looks almost the same, needs no download and no new dependency.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Choose a theme (Priority: P1)

Two themes: **Classic** (black on white, sharp lines, Lora everywhere, today's look) and **Soft** (warm greys, rounded fields and buttons, the system font for controls, Lora for titles and text).

**Acceptance Scenarios**:

1. **Given** no theme in the configuration, **Then** Bark uses Classic.
2. **Given** Settings, **When** an admin chooses "Soft" and presses "Save look", **Then** the configuration has `theme: soft` under `site` and every page of Bark uses Soft.
3. **Given** Soft, **When** the admin chooses "Classic" again, **Then** `theme` leaves the configuration (Classic is the default) and `site` goes too when it is empty.

---

### User Story 2 - Light or dark (Priority: P1)

**Acceptance Scenarios**:

1. **Given** "Match the computer" (the default) and a computer set to dark, **Then** Bark is dark; set to light, Bark is light.
2. **Given** "Always dark", **Then** Bark is dark whatever the computer says; "Always light" likewise.
3. **Given** either theme, **Then** its dark version keeps text readable (contrast at least 4.5:1 for body text).

---

### User Story 3 - Wrong values (Priority: P2)

1. **Given** `site.theme: purple`, **Then** Bark shows "site.theme must be classic or soft".
2. **Given** `site.appearance: dim`, **Then** Bark shows "site.appearance must be system, light or dark".

### Edge Cases

- The sign-in page, which can't read the configuration yet, uses Classic and follows the computer.
- Everything works without JavaScript: the look is in the HTML from the server, and "Match the computer" is plain CSS.

## Requirements *(mandatory)*

- **FR-1501**: `site.theme` is `classic` (default) or `soft`; `site.appearance` is `system` (default), `light` or `dark`. Default values are not written to the file.
- **FR-1502**: Settings MUST have a "Look" section with the two choices and a "Save look" button, for admins.
- **FR-1503**: The server MUST put the look on the page's `<html>` element, so the first paint is already right (no flash of the wrong theme).
- **FR-1504**: Components MUST take every colour, radius and font from the theme's variables.

## Success Criteria *(mandatory)*

- **SC-1501**: Switching theme or appearance changes only `bark.config.yml`; no page needs a code change to support a theme.
- **SC-1502**: All earlier scenarios pass in Classic.
