# Tasks: Media in the Repo (Images)

- [x] T901 `features/media.feature` (US1–US5, check) + PNG fixtures (`features/support/images.ts`) → red
- [x] T902 Fake GitHub: `Buffer` files, `POST /git/blobs`, tree items by SHA, raw contents, folder listing
- [x] T903 `Files`: `readBytes`, `list`, binary `Change`; local and GitHub; conflict checks compare bytes
- [x] T904 `config.ts`: `media: { folder, url }`, `type: image`, `preview`, `media` reserved
- [x] T905 `media.ts`: `MediaLibrary` (sniffing, naming, reuse, usage, removal)
- [x] T906 `store.ts`: uploads in the entry's commit, path checks, `thumbnail` in the list
- [x] T907 `schema.ts`: `preview` on image fields, `setMedia`; `check.ts`: missing images
- [x] T908 Routes: `GET /media/[file]`, `/media` page (upload, remove via dialog, admin only), multipart entry forms
- [x] T909 Hooks: 4 MB + 64 KB for multipart requests; UI test server `BODY_SIZE_LIMIT=5M`
- [x] T910 Settings: "Preview in the entry list", Media section; header link "Media"
- [x] T911 `features/ui-select-media.feature` (`@ui`, `@github` editor 403) → green, all suites
