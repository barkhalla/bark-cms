# Feature Specification: A private bucket

**Feature Branch**: `038-private-bucket`

**Created**: 2026-12-12

**Status**: Done · **0.3.8**

**Input**: Manuel, for feely-piano: each pack's paid zip should be uploaded from Bark, but buyers download it from a private Cloudflare bucket through the site, after it checks they own the pack. Bark's bucket (025) needs a `public_url` and stores the file's public address, which would put every paid download link in the repository.

## Decisions

- **`private: true` on `storage`** makes the bucket private. It then has no `public_url`; one given beside `private: true` is a configuration error, so a public address can't sneak in.
- **A file field that goes to a private bucket stores the object's key**, prefix included: `packs/lo-fi-chords.zip`. The site turns the key into a short-lived download link itself; Bark never makes one.
- **Uploads work as before**: straight from the browser with a one-time link, or with the page without JavaScript; a taken name gets a number.
- **The editor shows the file's name**, with no player and no preview, since the browser can't read the file. The page may still upload to the bucket's endpoint, and nothing is added for showing files from it.
- **Nothing else changes** for a public bucket.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Uploading to a private bucket (Priority: P1)

1. **Given** a private bucket with the prefix `packs/`, **When** the editor saves an entry with "Lo-Fi Chords.zip" in a bucket field, **Then** the bucket has `packs/lo-fi-chords.zip` and the entry stores `packs/lo-fi-chords.zip`.
2. **When** the editor asks for an upload link for "Cloud Pads.zip" and the browser uploads to it, **Then** the bucket has `packs/cloud-pads.zip` and the field gets `packs/cloud-pads.zip`.
3. **Given** `packs/lo-fi-chords.zip` is taken, **Then** the next one is `packs/lo-fi-chords-2.zip`.

### User Story 2 - Configuration (Priority: P1)

1. **Given** `private: true` and a `public_url`, **Then** the configuration error says a private bucket has no public_url.
2. **Given** neither `private: true` nor a `public_url`, **Then** the error names both.

### User Story 3 - In the browser (Priority: P2)

1. **With JavaScript**, choosing a zip uploads it straight to the bucket, and saving stores the key.
2. The field shows the stored key's file name, and the page allows no images or media from the bucket.

## Requirements *(mandatory)*

- **FR-3801**: `storage.private: true` makes `public_url` not allowed; otherwise `public_url` is required, as before.
- **FR-3802**: With a private bucket, bucket file fields store the key (prefix included), both from the upload link and from a form sent without JavaScript.
- **FR-3803**: The editor shows a private file as its name, without loading it.
- **FR-3804**: The page's security policy adds the bucket's endpoint for uploads, and no address to show files from.
