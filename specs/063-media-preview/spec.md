# Feature Specification: A preview for files in Media

**Feature Branch**: `063-media-preview`

**Created**: 2026-12-18

**Status**: Implemented

**Input**: Manuel (2026-12-18): the pictures on the Media page are small thumbnails, and clicking them does nothing; a preview would help. Three options were mocked up on the real page (board "Bark · media preview options"): A a dialog, B the row opening in place, C a details pane. Manuel chose **A**. Released as 0.5.3.

## Decisions

- The thumbnail and the path of each file are a link to its preview. The open file is in the address, `/media?file=<name>`, as Remove… already is (007): it works without JavaScript, Back closes it, and it can be shared.
- The preview is a dialog over the list, wider than the confirmation dialog: the file's name as its title, the picture as large as fits, and its details:
  - **Path**, as entries store it, with **Copy path** (with JavaScript);
  - **Size**: its pixels when the picture has loaded (with JavaScript), its bytes and its type;
  - **Used by**: each entry, linked to it; or "Not used";
  - **Open full size**, in a new tab;
  - **Remove…** for admins when nothing uses it, else "In use, so it can't be removed."
- ‹ and › step to the previous and next file, with "2 of 5" between them; the arrow keys do the same. Stepping replaces the address instead of adding to the history, so Back still closes the preview.
- Esc, × and Back close it; the focus goes back to the file's link in the list.
- Songs, PDFs and other files show their type in place of the picture, with the same details.
- On a phone the dialog takes the whole screen.

## User Scenarios & Testing *(mandatory)*

1. **When** the editor clicks a file in Media, **Then** its preview shows the picture, its path, its size, the entries that use it and Open full size.
2. **When** they press ›, **Then** the next file shows and the count says so; Close returns to the list.
3. **With JavaScript**, the arrow keys step, Esc closes, and the focus is back on the file's link.
4. **Given** a file nothing uses, **Then** an admin's preview offers Remove…; a used one says it can't be removed.
5. **Given** a song, **Then** the preview shows its type, not a picture.

## Requirements *(mandatory)*

- **FR-6301** Each file's thumbnail and path link to `?file=<name>`; an unknown name shows the list alone.
- **FR-6302** The preview shows the file large with its path, size, type, users (linked), Open full size, and Remove… when allowed.
- **FR-6303** Previous and next step through the list in its order, replacing the address; the arrow keys do the same with JavaScript.
- **FR-6304** Esc, × and Back close it, and the focus returns to the file's link.
- **FR-6305** Without JavaScript all of it works but Copy path and the pixel size.

Tests: `features/ui-media-preview.feature`.
