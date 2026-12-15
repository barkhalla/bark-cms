# 041 · Vercel Blob

Found 2026-12-15 on bark-cms-vercel.vercel.app: a demo visitor's save showed on two of five reloads, then disappeared. Vercel runs several copies of the function; with no shared storage each kept its own visitors in memory. Netlify sites have Netlify Blobs for this without setup; Vercel's counterpart is Vercel Blob, one click in the project. Manuel chose it over an R2 bucket (none on that site) and over keeping drafts in cookies.

## Requirements

- FR-4101 When the project has a Blob store (`BLOB_READ_WRITE_TOKEN`, or `BLOB_STORE_ID` with Vercel's OIDC), Bark keeps "who is editing" there, under `bark/presence/`, and demo visitors' changes under `bark/demo/`. Netlify Blobs still come first on Netlify; without either, the bucket (presence) and memory as before.
- FR-4102 Everything is written private (`access: 'private'`) and read without the CDN cache, so a save is seen by the next request on any copy of the server.
- FR-4103 Demo visitors untouched for 8 hours are deleted when a new visitor starts, as with Netlify Blobs.
- FR-4104 docs/deploying.md says how to connect a private store and what it's for.

## Tests

The Blob API itself is checked on the live example site (barkhalla/bark-cms-vercel): a demo save seen on every reload, and two browsers seeing each other edit.
