# Feature Specification: Phones and Tablets

**Feature Branch**: `013-responsive`

**Created**: 2026-12-08

**Status**: Implemented

**Input**: User description: "Fix the mobile and tablet issues; it should look good." The design stays as it is (the user's "Paco CMS" PDF is the current look); this feature makes every page work at phone and tablet widths.

## Found at 390 px (phone) and 768 px (tablet), 2026-12-08

Tablet: no problems. Phone:

1. The header puts "Settings" on a line of its own when "Media" is there too, and the signed-in line has no place.
2. Settings → a collection: the field table cuts every cell ("Ti…", "Sh…"), so it can't be read.
3. Settings → a collection: the "Name … can't change" note is squeezed next to "Save collection".
4. An entry with an image field is 21 px wider than the screen (the page scrolls sideways).
5. Media: the Upload button sits outside its box (44 px too wide).
6. Settings: "Save list" breaks over two lines.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Every page fits a phone (Priority: P1)

**Acceptance Scenarios**:

1. **Given** a 390 px wide screen, **When** any page of Bark opens, **Then** the page doesn't scroll sideways and no text is cut off with "…".
2. **Given** the same at 768 px, **Then** the same holds.
3. **Given** the field table on a phone, **Then** each field is a row of two lines: its label, then key · type · "Required".

### Edge Cases

- Long collection labels in the menu still shorten with "…" (feature 006): that's the menu button, not page content, and is checked separately.
- Wide content the editor typed (a long URL in a text field) stays inside its input.

## Requirements *(mandatory)*

- **FR-1301**: No Bark page may be wider than a 390 px screen.
- **FR-1302**: Page content (not inputs) MUST NOT be cut with an ellipsis at 390 px or 768 px.
- **FR-1303**: On phones the header is two rows: logo with Media and Settings, then the collection menu across the width; the signed-in line under it.
- **FR-1304**: The look stays the same at desktop width.

## Success Criteria *(mandatory)*

- **SC-1301**: The scenario passes for every page, at both widths; all earlier scenarios still pass.
