# 040 · A demo anyone can try

Asked 2026-12-15 for the example sites (barkhalla/bark-cms-netlify and barkhalla/bark-cms-vercel): everybody should be able to see the CMS, not only people with Write access to the repository.

## Decision

Manuel chose a demo over a read-only role: visitors try everything, on their own copy, without a GitHub account. It lives inside the one CMS (no second build or path): `<cms>/auth/demo` starts it, `/auth/` is already Bark's, so no collection name can clash.

## Requirements

- FR-4001 `site: { demo: true }` turns it on; Settings → Publishing has the checkbox. Off by default. A value other than true or false is a configuration error.
- FR-4002 `bark build --content` puts every file of the content folder into Bark's server (the snapshot) when the demo is on, and removes an earlier snapshot when it is off.
- FR-4003 `<cms>/auth/demo` gives a visitor a cookie with a random id (encrypted with `SESSION_SECRET`, 8 hours) and opens the CMS. Without a demo it answers 404. Someone signed in keeps their real session.
- FR-4004 A visitor is an admin of their own copy: the snapshot with their changes on top. Saves check versions like GitHub (a stale version is a conflict), deletes hide files, uploads are kept as bytes.
- FR-4005 A visitor's changes are kept in Netlify Blobs on Netlify, in memory elsewhere, at most 3 MB each; visitors untouched for 8 hours are tidied away when a new one starts.
- FR-4006 A visitor never reaches GitHub (no token), never shows up in or sees "who is editing", hears nothing about Bark updates, and can never get the bucket's keys to sign anything: `bucket()` refuses for the demo, whatever the visitor's own configuration says.
- FR-4007 Every page shows a band: it's a demo, changes are only the visitor's and never reach the site, with a link to sign in. "Sign out" reads "Leave the demo" and ends it.
- FR-4008 The sign-in page shows **Try the demo** under "Sign in with GitHub" when the demo is on.

## Tests

`features/demo.feature`, `features/demo-settings.feature`, `features/ui-demo.feature` (a GitHub-mode server with the demo on and the bucket keys set), `features/auth.feature` (no demo, no button, 404), `features/cli.feature` (the build carries the snapshot).
