# Feature Specification: Audio and uploads in the field, drawn sections, groups on the right

**Feature Branch**: `035-media-sections-groups`

**Created**: 2026-12-12

**Status**: Building · **0.3.4**

**Input**: Manuel, on Juanma's songs: the audio field is a path with a dropdown arrow and the browser's grey player, and uploading is the browser's own "Choose file / No file chosen". From the Sveltia comparison artifact he liked the page drawn beside the sections and SEO on the right. Proposals in Figma ("Bark 0.3.4 · proposals"); he chose A1 + U3, S2 and E2, phones and tablets included.

## Decisions

### Media fields (image and file)

- **One line holds the file.**
  - **Audio** (`.mp3`, `.m4a`, `.wav`, `.ogg`…): a play button, a waveform you can click to jump, the name and length, and "Replace…". The waveform is drawn from the file; when it can't be read (a bucket that doesn't allow it), a plain line stands in.
  - **Another file:** its name and "Replace…".
  - **An image:** its miniature, as today, with its name and "Replace…".
  - **Empty:** "No file" and an "Add…" button.
- **"Replace…" and "Add…" open one menu:** Upload from this computer, Choose from Media, Type the path, Remove. On a phone it is a sheet from the bottom.
- **Choose from Media** opens a list of the media folder's files of the field's kind (audio for audio fields, images for image fields), with a search, a play button or miniature on each, and the one in use marked. Full screen on a phone.
- **Upload:** the chosen file shows its name and size and "Uploads when you save"; with `storage: bucket`, a progress bar while it goes up. Photos are still made smaller first.
- **Dropping a file** anywhere on the field (on a computer) uploads it as if chosen.
- **Without JavaScript** nothing changes: the path box and the browser's file input stay.
- **Touch:** the play button and menu rows are at least 44 px.

### Sections drawn on their rows

- **`look:` on a section type** draws it at the start of its row: `hero`, `list`, `text-media`, `grid` or `footer`. Another value is a configuration error.
- **A list whose types have a look** draws every row; a type without one gets a plain box. The pinned first page is drawn as `hero`, the last as `footer`.
- **Lists without looks** don't change.

### Groups on the right

- **`side: true` on a group** (`type: object`) at the top of an entry puts it in the details column, under the dates and choices. On another field type it is a configuration error.
- **`preview: search` on a group** shows how the entry will look in a search result, from the group's `title` and `description` fields, updated as you type. Without a title it uses the entry's title.
  - **Counters:** the title counts to 60 characters and the description to 160, as search engines show them. Past that, the counter says how many are over, and the preview cuts there.
  - **Folded where the details column goes under the text** (an editor narrower than 48rem): the group starts closed and still shows both counters.
  - A group with `preview: search` and neither a `title` nor a `description` field is a configuration error.

## User Scenarios & Testing *(mandatory)*

1. **Given** a song with a clip, **Then** its field shows a play button, the name and "Replace…", and no browser player.
2. **When** "Replace…" → "Choose from Media" → another clip, **Then** the field holds that clip, and saving stores its path.
3. **When** "Add…" → "Upload from this computer" and a file is chosen, **Then** the field shows its name and "Uploads when you save", and saving stores it.
4. **When** a file is dropped on the field, **Then** it is chosen as in 3.
5. **Given** sections with looks, **Then** each row starts with its drawing, and the pinned ends are drawn as hero and footer.
6. **Given** `look: banner`, **Then** a configuration error lists the looks.
7. **Given** an SEO group with `side: true` and `preview: search`, **Then** it sits in the details column, and typing a description over 160 characters says how many are over.
8. **Given** a phone, **Then** the SEO group starts folded and shows the counters.

Tests: `features/media-sections-groups.feature` and `features/ui-media-sections-groups.feature`.
