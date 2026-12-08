# Feature Specification: Live Reload for the Site

**Feature Branch**: `012-live-reload`

**Created**: 2026-12-08

**Status**: Implemented

**Input**: User description: "Live reload should be offered in the settings of bark-cms so that people can tick it or untick it, like Vercel: open pages notice a new deployment and reload." Found while testing on Netlify: every save in Bark is a commit that rebuilds the site, but open pages keep showing the old version.

## Clarifications

### Session 2026-12-08

- Q: Bark doesn't own the site's code. How can a checkbox change the site? → A: Bark ships a small script, `<cms>/live-reload.js`, which the site includes once with one `<script>` tag. The checkbox decides whether the script does anything. Settings shows the exact tag to paste. Agreed with the user before building.
- Q: How does the script know a new deploy is live? → A: `bark build` writes `<cms>/version.json` with the deploy id (`DEPLOY_ID` on Netlify, else `COMMIT_REF`, else a fresh random id) and the setting. The script reads it when the page loads and every 20 seconds while the tab is visible (and when the tab becomes visible again); a different id means reload.
- Q: Where does `bark build` read the setting? → A: From `--content <dir>`, the same flag as `bark dev` and `bark check`. It's optional, so existing build commands keep working; without it live reload is off and the build says how to turn it on.
- Q: Is it on by default? → A: No. A page that reloads by itself is a surprise for readers; the admin opts in.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Turn it on in Settings (Priority: P1)

**Acceptance Scenarios**:

1. **Given** Settings, **When** the admin ticks "Live reload" and saves, **Then** the config has `site: { live_reload: true }`, and the page shows the tag to paste: `<script src="<cms>/live-reload.js" defer></script>`.
2. **Given** it is on, **When** the admin unticks it and saves, **Then** `site` disappears from the config.
3. **Given** `site: { live_reload: "yes" }`, **When** the config loads, **Then** the error says `site.live_reload must be true or false`.

---

### User Story 2 - The build publishes the deploy id (Priority: P1)

**Acceptance Scenarios**:

1. **Given** live reload is on, **When** `bark build --base /admin --out dist/admin --content src/content` runs with `DEPLOY_ID=abc`, **Then** `dist/admin/version.json` is `{ "id": "abc", "liveReload": true }` and `dist/admin/live-reload.js` exists.
2. **Given** the build runs without `--content`, **Then** `version.json` has `"liveReload": false`.
3. **Given** the Node adapter, **Then** both files are in the server's static folder.

---

### User Story 3 - Open pages reload on a new deploy (Priority: P1)

**Acceptance Scenarios**:

1. **Given** a site page that includes the script and live reload on, **When** `version.json` gets a new id, **Then** the page reloads (checked when the tab becomes visible, and every 20 s).
2. **Given** the id is unchanged, **Then** the page doesn't reload.
3. **Given** live reload is off, **When** the id changes, **Then** the page doesn't reload.
4. **Given** a page opened while live reload was off, **When** a deploy goes live that turns it on, **Then** the page reloads. *(Added 2026-12-08: found on Netlify, where the script stopped for good when it first read "off", so pages already open never noticed the box being ticked.)*

### Edge Cases

- `version.json` missing (e.g. under `bark dev`) or unreachable: the script does nothing.
- The script finds `version.json` next to itself, so it works under any base path.
- Hidden tabs don't poll.
- Both files are static and public: the deploy id and an on/off flag are not secrets, and the CMS sign-in is not involved.

## Requirements *(mandatory)*

- **FR-1201**: `site: { live_reload: boolean }` in `bark.config.yml`, off when missing.
- **FR-1202**: Settings MUST offer a "Live reload" checkbox and show the script tag.
- **FR-1203**: `bark build` MUST write `version.json` (`id`, `liveReload`) next to the CMS's static files and accept `--content`.
- **FR-1204**: `live-reload.js` MUST reload the page only when live reload is on and the id differs from the one it first saw.

## Success Criteria *(mandatory)*

- **SC-1201**: The scenarios pass, the script's in a real browser.
- **SC-1202**: All earlier scenarios still pass; existing build commands without `--content` keep working.
