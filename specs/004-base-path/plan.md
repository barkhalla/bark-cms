# Implementation Plan: Run the CMS under a Path of the Site

**Branch**: `004-base-path` | **Date**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

## Summary

SvelteKit's `paths.base` does the heavy lifting. `HUGIN_BASE_PATH` (build time) is normalised and passed to `paths.base`. Every hard-coded path in the app goes through `resolve()` from `$app/paths`. The hook strips the base before its own path checks. Cookies get `path: base || '/'`. The OAuth `redirect_uri` includes the base.

**Deployment (FR-304)**: one Netlify site for the whole repo. Its build runs the public site's build and Hugin's build (Hugin with `adapter-netlify`, `publish = build`). Then it copies the site's static output into the same publish folder. Hugin's static files end up under `build/admin/`, and its single Netlify Function is registered only for `/admin/*`, so everything else is the public site.

## Constitution Check (v1.1.0)

| Principle | Status |
|---|---|
| I–III | ✅ unchanged; every UI scenario runs at `/` and at `/admin` |
| IV. Configuration over code | ✅ one env var, no code per site |
| V. Simple | ✅ no proxy and no second domain; same origin means no CSRF or CORS exceptions |
| VI. Identity | ✅ session cookie scoped to the CMS path |

## Alternatives considered

- **Two Netlify sites + a proxy rewrite** (`/admin/* → hugin.netlify.app/admin/:splat 200`): works, but the CMS then sees a different origin than the browser. That needs `csrf.trustedOrigins` and an explicit public URL for the OAuth callback. Rejected for v1, and documented as an option.
- **Runtime base path**: SvelteKit bakes the base into the client build, and bookmarks would break anyway.

## Tasks → tasks.md
