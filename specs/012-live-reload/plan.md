# Implementation Plan: Live Reload for the Site

**Spec**: [spec.md](./spec.md)

## Design

- **Config** (`config.ts`): `Config.site: { liveReload: boolean }` from `site.live_reload`.
- **Schema editor** (`schema.ts`): `setSite({ liveReload }, opts)`: on → `site: { live_reload: true }` (created above `collections:`); off → the key is removed, and `site` with it when empty.
- **Settings** (`/settings`): a **Site** section with the checkbox, and the `<script>` tag (with the base path) while it is on.
- **Script** (`static/live-reload.js`): plain classic script, no dependencies; served by SvelteKit as a static asset under the base path in every adapter, without passing through the sign-in hook.
- **`bark build`** (`bin/bark.mjs`): new optional `--content`. After the Vite build it writes `version.json` (Netlify: into `--out`; Node: into `--out/client`). The setting is read with the same domain code as `bark check`.
- **Example site**: `examples/site` passes `--content` and includes the tag.

## Constitution Check

| Principle | Status |
|---|---|
| I. Files are the database | ✅ the setting is one key in `bark.config.yml` |
| II. Never lose data | ✅ nothing is written to content |
| III. Spec → Scenario → Code | ✅ `features/live-reload.feature` (domain + `@ui` + `@ui @js` script) and `@cli` scenarios, red first |
| IV. Configuration over code | ✅ checkbox → config; the site pastes one tag once |
| V. Progressive | ✅ the CMS settings work without JS; the reload itself is by nature a script, and a site without it simply doesn't reload |
| VI. Identity from the repo | ✅ an admin setting like the rest of Settings |
| Hosting in configuration | ✅ `DEPLOY_ID` is read when present, any host works with the fallback id |
