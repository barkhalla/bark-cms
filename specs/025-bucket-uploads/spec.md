# Feature Specification: Big files in a bucket

**Feature Branch**: `025-bucket-uploads`

**Created**: 2026-12-11

**Status**: Implemented

**Input**: "maybe we need the integration with S3?" (keenan-music-player, whose 333 MB of songs moved to Cloudflare R2, uploaded from Sveltia CMS). Then: "yes, build them please".

## Decisions

- One bucket per site, any S3-compatible service: `storage: { account_id | endpoint, bucket, public_url, prefix, max_size_mb }`. `account_id` is Cloudflare R2's shortcut (region `auto`, `jurisdiction: eu` for EU buckets).
- A file or image field opts in with `storage: bucket`; everything else stays in the repository. The page stores the file's public address.
- The keys live only on the server (`S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, or the `R2_…` names). The browser asks Bark for a link that uploads one file to one key, valid for 15 minutes, and sends the file straight there with a progress line. Save waits for it.
- When the browser can't reach the bucket (no CORS rule yet, no JavaScript), the file goes with the page and Bark uploads it: up to the 4 MB Netlify allows, or up to the bucket's limit with `bark dev`.
- Requests are signed with AWS Signature Version 4, written in Bark with Node's crypto (no new dependency).
- The page's content security policy lets the page reach the bucket's endpoint and play and show files from its public address, only when a bucket is set up.
- A taken name gets a number. Bark never deletes from the bucket.

## User Scenarios & Testing *(mandatory)*

1. **Given** a song field with `storage: bucket`, **When** a song is chosen and the page saved, **Then** the bucket has it under the prefix and the page stores its public address; nothing is added to the repository.
2. **Given** `wisdom.mp3` in the bucket, **When** another `Wisdom.mp3` is uploaded, **Then** it becomes `wisdom-2.mp3`.
3. **When** the file is larger than the limit, or the bucket refuses it, **Then** the save says so and nothing is saved.
4. **With JavaScript**, the song uploads when it is chosen, with progress, before Save.

## Requirements *(mandatory)*

- **FR-2501** Only signed-in editors get upload links (`POST /media/upload-url`).
- **FR-2502** Keys are file names made safe: lower case, a-z 0-9 and "-", the extension kept.
- **FR-2503** `bark dev` takes only the two key variables from the project's `.env` and `.env.local`.

Tests: `features/bucket-uploads.feature`, `features/ui-bucket-uploads.feature` (a fake S3 in `features/support/fake-s3.ts`). The signing was checked against Cloudflare R2 by hand: an upload from the server and one through a link, read back from the public address, then deleted.
