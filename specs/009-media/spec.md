# Feature Specification: Media in the Repo (Images)

**Feature Branch**: `009-media`

**Created**: 2026-12-08

**Status**: Implemented

**Input**: User description (ROADMAP 009): "A `media:` folder in the config and an `image` field type that stores a path. A Media page to upload, list and remove files. Uploads are git commits like everything else. Limit about 5 MB per file." Added by the user on 2026-12-08: "if you create a schema with an image you can tick a preview checkbox to decide if it shows in [the entry list] as a miniature."

## Clarifications

### Session 2026-12-08

- Q: Where do uploads go, and what is stored in the entry? → A: `media:` in `bark.config.yml` has a `folder` (inside the content root, where Bark writes the files) and a `url` (where the *site* serves that folder). The entry stores the public URL, e.g. `/media/eytran.png`, so the site uses it as-is. Every site serves static files from a different place (`static/` in SvelteKit, `public/` in Vite and Astro), so neither has a default that fits all: both are set explicitly (Constitution IV).
- Q: How does Bark show an image it doesn't host? → A: Bark serves the media folder itself at `<cms>/media/<file>`, read through the same `Files` storage (disk or GitHub). Previews never depend on the site being deployed.
- Q: How does an image get into an entry? → A: In the entry form, an image field has a text box with the path (with the uploaded files as suggestions) and a file picker. Uploading and saving the entry is ONE commit. The Media page lists, uploads and removes files.
- Q: Size and types? → A: PNG, JPEG, GIF, WebP and AVIF, at most 4 MB each. Netlify functions take at most 6 MB per request and the body arrives base64-encoded (+33 %). SVG is refused: it can carry scripts and would be served from the CMS's origin.
- Q: Who can remove files? → A: Admins, after a confirmation, and only files no entry uses (the page names the entries that use it). Removing a used file would break those entries.
- Q: The miniature in the entry list? → A: An image field has a "Preview in the entry list" checkbox (`preview: true`). The list then shows the first preview image of each entry as a small square next to its title.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Upload an image with an entry (Priority: P1)

An image field shows the current image, a path box and a file picker. Choosing a file and saving writes the file into the media folder and the entry in one commit.

**Acceptance Scenarios**:

1. **Given** characters with an image field "Portrait" and `media: { folder: public/media, url: /media }`, **When** an editor uploads `Eytran Portrait.PNG` with the entry "Eytran", **Then** `public/media/eytran-portrait.png` exists, the entry has `portrait: /media/eytran-portrait.png`, and both changed in one commit.
2. **Given** a file with that name already exists with other content, **When** another upload has the same name, **Then** it is saved as `eytran-portrait-2.png`.
3. **Given** the same bytes are uploaded again, **Then** the existing file is reused, not duplicated.
4. **Given** an upload of `notes.txt` or `logo.svg`, **Then** the save is refused with "Portrait must be a PNG, JPEG, GIF, WebP or AVIF image" and nothing is written.
5. **Given** an upload over 4 MB, **Then** it is refused with "Portrait is larger than 4 MB".

---

### User Story 2 - Pick an existing image (Priority: P1)

The path box suggests files already in the media folder; typing or choosing one stores that path.

**Acceptance Scenarios**:

1. **Given** `public/media/eytran.png`, **When** an editor sets Portrait to `/media/eytran.png` and saves, **Then** the entry has `portrait: /media/eytran.png` and no file is written.
2. **Given** the editor sets a path whose file doesn't exist, **Then** the save is refused with "Portrait: /media/nope.png is not in the media folder".
3. **Given** an external URL (`https://…`), **Then** it is stored as-is (the site may host images elsewhere).

---

### User Story 3 - Miniature in the entry list (Priority: P1)

**Acceptance Scenarios**:

1. **Given** the Portrait field has "Preview in the entry list" ticked and Eytran has a portrait, **When** the editor opens Characters, **Then** Eytran's row shows a miniature of the portrait, inside the entry's link (empty `alt`: the title already names it).
2. **Given** the box is not ticked, **Then** the list shows no images.
3. **Given** the admin ticks the box in the field's Settings row, **Then** the config has `preview: true` for that field.

---

### User Story 4 - The Media page (Priority: P2)

**Acceptance Scenarios**:

1. **Given** files in the media folder, **When** an editor opens Media, **Then** each file is listed with a miniature, its path to use in entries, its size, and the entries that use it.
2. **Given** the Media page, **When** an editor uploads a file there, **Then** it is committed to the media folder.
3. **Given** an unused file, **When** an admin removes it and confirms, **Then** it is deleted. **Given** a file used by an entry, **Then** the removal is refused and names the entry.
4. **Given** an editor (not admin), **Then** there is no remove action, and a direct request is refused with 403.

---

### User Story 5 - Media settings (Priority: P2)

**Acceptance Scenarios**:

1. **Given** Settings, **When** the admin sets the media folder to `public/media` and the URL to `/media`, **Then** the config has `media: { folder: public/media, url: /media }`.
2. **Given** an image field and no `media:` in the config, **When** the config loads, **Then** the error says `Collection "characters" has an image field: set the media folder in Settings (media: folder and url)`.

### Edge Cases

- The media folder must stay inside the content root (no `..`), like collection folders.
- `bark check` reports image paths under `media.url` whose file is missing.
- Bark serves media with the right `Content-Type`, `nosniff`, and only files directly in the media folder (no `..`, no subfolders, no hidden files).
- Without JavaScript the upload is a plain multipart form; nothing needs scripts.
- `media` becomes a reserved collection name (the Media page lives at `/media`).

## Requirements *(mandatory)*

- **FR-901**: `media: { folder, url }` in the config; folder inside the content root, url starting with `/` or `http(s)://`.
- **FR-902**: `type: image` stores a string: the public URL of a media file or an external URL.
- **FR-903**: An upload and the entry it belongs to are ONE commit. Names are slugified, lowercase extension, `-2`, `-3` on clashes, identical bytes reused.
- **FR-904**: Only PNG, JPEG, GIF, WebP, AVIF (checked by content, not only by name), at most 4 MB.
- **FR-905**: `preview: true` on an image field shows a miniature in the entry list.
- **FR-906**: The Media page lists, uploads and (admins, unused files, confirmed) removes files.
- **FR-907**: Bark serves the media folder at `<cms>/media/<file>` for previews.
- **FR-908**: Requests with an upload may be up to 4 MB + 64 KB; other requests keep the 512 KB limit (feature 011).

## Success Criteria *(mandatory)*

- **SC-901**: The domain scenarios pass on both backends; the upload passes through the fake GitHub's blob API as a single commit.
- **SC-902**: The browser scenarios upload a real PNG without JavaScript.
- **SC-903**: All earlier scenarios still pass.

## Assumptions

- Files go into the media folder root; subfolders are a later feature.
- No image resizing: the site decides how to show images.
- Big files (videos, builds) are feature 010 (external storage).
