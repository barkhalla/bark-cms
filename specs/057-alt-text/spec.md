# 057 · Alternative text for images, and accessibility notes in `bark check`

Issues #75 and #76. Designs: Figma, page **Bark**, section **Bark · alt text + accessibility notes (Dec 16)**.

## Decisions (Manuel, 2026-12-16)

- **Where (X1)**: the alternative text has its own labelled box under the image file, always visible, with a hint and a **Decorative** checkbox. Chosen over a second line in the file box (X2) and a one-line text edited on demand (X3).
- **Stored as an object**, opt-in per field: `alt: true` (or `alt: required`) stores `cover: { src: /media/a.webp, alt: "…" }`. A decorative picture stores `alt: ""` on purpose. A picture not described yet stores `{ src }` only. Bark reads the plain string an entry had before and writes the object when it's saved.
- **`bark check`**: accessibility problems are notes; the check still passes. `bark check --strict`, or `check: { accessibility: error }` in the config, makes them errors.

## Requirements

- FR-5701 `alt` is `true`, `false` or `required`, on image fields only. Anything else is a configuration error that names the field.
- FR-5702 An image field with `alt` shows, under the file: **Alternative text** (a box), a hint ("For people who can't see it: what the picture shows, in a sentence."), and **Decorative: it adds nothing the text doesn't say**. Ticking Decorative empties and disables the box.
- FR-5703 Saving stores `{ src, alt }`: the text trimmed, `""` when decorative, no `alt` key when neither. No picture: the field is stored as it was without `alt` (empty).
- FR-5704 With `alt: required`, a picture with neither a text nor Decorative is refused: "{field}: describe the picture, or mark it as decorative." It is listed in the problems box (055 option D) like any refused field.
- FR-5705 An entry whose field is still a plain string opens with the picture and an empty box; uploading, choosing or typing a new path keeps the text written.
- FR-5706 The miniature's `alt` in Bark is the written text (empty for decorative), not the field's label.
- FR-5707 Everything that reads a picture's path reads `src` of the object too: the entry list preview, media usage and "is it in the media folder", bark check.
- FR-5708 `bark check` notes, for each entry and page:
  - an image field with `alt` on that has a picture and no `alt` key: "{where}: {field} has no alternative text";
  - in Markdown fields: an image with an empty description (`![](…)`) or an `<img>` without `alt`: "{where}: {field}: an image without alternative text (line n)";
  - a heading that skips a level going down (`##` then `####`; the page title counts as level 1): "{where}: {field}: a level-4 heading after level 2 (line n)";
  - a level-1 heading (`#`) inside the text: "{where}: {field}: a level-1 heading inside the text; the page title is already one (line n)";
  - a link whose text says nothing ("here", "click here", "read more", "aquí", "hier", "mehr"…, or the bare address): "{where}: {field}: the link “here” doesn't say where it goes (line n)".
  Lines count from the start of the field's text. Code blocks are skipped. Nothing judges whether a text describes a picture well.
- FR-5709 `--strict` and `check: { accessibility: error }` (values `note`, `error`) turn those notes into errors.
- FR-5710 Settings → a collection → an image field: **Alternative text**: No / Ask for it / Required.
- FR-5711 In English, German and Spanish.

## Left for later

- The text per language on translated pages (the picture is shared, its text isn't).
- Asking for a text when an image is added in the formatted Markdown editor.
- A default text per file on the Media page.
- Contrast of colour pairs; the same notes in the editor while writing.

## Scenarios

- `features/alt-text.feature` (@F057): config errors, saving the text, decorative, required, old plain strings, the media usage, Settings, and the check's notes and --strict.
- `features/ui-alt-text.feature` (@F057 @ui): the box under the picture with its label and hint, Decorative disabling it, the miniature's alt, required in the problems box.
