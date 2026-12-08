# Implementation Plan: Media in the Repo (Images)

**Spec**: [spec.md](./spec.md)

## Design

- **Storage** (`files.ts`, `github.ts`): `Files` gains
  - `readBytes(path)` → `{ bytes, sha } | null`. GitHub: contents API with `Accept: application/vnd.github.raw` (works up to 100 MB, unlike the base64 JSON body, limited to 1 MB).
  - `list(dir)` → `{ path, sha, size }[]` without contents. GitHub: the contents API on the folder.
  - `Change` gains `{ path, bytes }`. GitHub: each binary becomes a blob (`POST /git/blobs`, base64) referenced from the same tree, so it is still ONE commit.
  - `gitBlobSha` accepts bytes, so the same-bytes check (FR-903) works on both backends.
- **Config**: `media?: { folder, url }`, `type: image`, `preview?: boolean` on image fields. `media` becomes a reserved collection name.
- **Media domain** (`media.ts`, framework-free): `MediaLibrary` with `list()` (files + the entries that use each), `prepareUpload(file)` (type sniffing by magic bytes, size, name → `{ change, url }` or an error), `remove(name, confirmed)`, `pathOf(url)`, `contentType(name)`.
- **Store**: `create`/`update` accept `uploads: Record<field, File>` and add the prepared changes to the entry's commit. Image paths under `media.url` must exist (FR-902). `list()` adds `thumbnail` from the first `preview` field.
- **Routes**:
  - `GET /media/[file]` (`+server.ts`): bytes from storage, `Content-Type` by extension, `nosniff`, `Cache-Control: private, max-age=60`.
  - `/media` page: list, upload form (multipart), remove via the confirm dialog (`?remove=<file>`, feature 007). Remove is admin only, checked in the action.
  - Entry forms become `enctype="multipart/form-data"` when they have an image field.
- **Request size** (`hooks.server.ts`): `multipart/form-data` requests may be up to 4 MB + 64 KB (FR-908). The UI test server sets `BODY_SIZE_LIMIT=5M` (adapter-node defaults to 512K; documented in the README for Node deploys).
- **Settings**: start page gains a **Media** section (folder, url). The field editor shows "Preview in the entry list" for image fields.
- **Fake GitHub**: stores `Buffer`s, adds `POST /git/blobs`, tree items by `sha`, raw contents, folder listing.

## Constitution Check

| Principle | Status |
|---|---|
| I. Files are the database | ✅ images are files in the repo; entries store a plain URL string |
| II. Never lose data | ✅ same-name uploads never overwrite (`-2`), used files can't be removed, removal needs confirmation; writes stay inside the content root |
| III. Spec → Scenario → Code | ✅ `features/media.feature` (domain, both backends) + `features/ui-media.feature` (`@ui`, real PNG upload without JS), red first |
| IV. Configuration over code | ✅ `media:` in the config, set in Settings; a readable error when it's missing |
| V. Progressive, accessible | ✅ plain multipart forms, `<datalist>` suggestions, `alt` text on miniatures. The constitution's "no media library until a spec asks for them" — this spec asks |
| VI. Identity from the repo | ✅ uploads are commits by the editor; removal is admin only, checked on the server |

## Complexity Tracking

| Addition | Why |
|---|---|
| `Files` grows three members | Binary files can't go through the text API; one interface for both backends is still a constitution constraint |
