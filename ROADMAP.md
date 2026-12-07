# Bark CMS roadmap

What comes next, in order. Each item becomes a Spec Kit feature (`/speckit-specify` → clarify → plan → tasks → Cucumber red → green) when we start it. Nothing here is built yet.

## 008 · `select` fields and shared lists (enums)

- A `select` field type with `options:` in the field definition.
- Shared lists at the top of `bark.config.yml` (`lists: { platforms: [Steam, itch.io, Switch] }`) that several collections reuse with `options: platforms`.
- `multiple: true` for tags-like fields (stored as a YAML list).
- Edited in Settings like any other field. Later: a `reference` type that points to entries of another collection (e.g. a character's home location).

## 009 · Media in the repo (small files)

- A `media:` folder in the config (default `static/media`) and an `image` field type that stores a path.
- A Media page to upload, list and remove files. Uploads are git commits like everything else.
- Limit about 5 MB per file: uploads pass through the Bark function, and Netlify functions accept at most 6 MB per request.
- Enough for characters, screenshots, logos and covers. The repo stays the single source of truth.

## 010 · External storage for big files (videos, game builds)

We will need this for sure: trailers, press kits and downloadable builds don't belong in git, and they don't fit through a function either.

- **Only the URL goes into git.** A `file` field (or `video`) stores `{ url, size, type }` in the entry's frontmatter. The site reads it like any other field.
- **The browser uploads straight to storage.** Bark's server only signs the upload (a presigned URL, valid a few minutes, for one key and one size). The bytes never pass through the Netlify function, so the 6 MB limit doesn't apply.
- **A storage adapter**, like `Files` for content: `Storage { sign(key, type, size), url(key), remove(key) }`.
  - S3-compatible first: Cloudflare R2 (no egress fees, good for builds people download), AWS S3, Backblaze B2. One adapter covers all three.
  - Netlify Blobs as an option for small sites; check its upload path first, since it may go through a function and hit the same limit.
- **Config**, with secrets in env vars, never in the repo:

  ```yaml
  storage:
    provider: s3            # r2, s3, b2 — all S3-compatible
    bucket: barkhalla-media
    public_url: https://media.barkhallastudios.com
  ```

  `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY`, `STORAGE_ENDPOINT` in `src/env.ts`.
- **Roles**: editors can upload; removing a stored file is admin only (entries in old commits may still point to it).
- **Without JavaScript**: a direct upload needs JS. The no-JS fallback is a "paste a URL" input, so the field still works (Constitution V).
- **Open questions for `/speckit-clarify`**: multipart upload for builds over 5 GB? Keep old versions of a build or overwrite? Private builds (signed download links) vs public?
- **Testing**: a fake S3 server in `features/support/`, like the fake GitHub, so the scenarios run offline.

## Later

- Entry search and draft filter (the "Your turn" exercise in the README).
- Deleting an entry with the same `ConfirmDialog` as Settings.
- A review workflow: editors open pull requests instead of committing to main (deferred in 003, clarification Q2).
