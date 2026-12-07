---
description: "Task list for base path"
---

# Tasks: Run the CMS under a Path of the Site

- [x] T301 `HUGIN_BASE_PATH` → `paths.base` in `vite.config.ts` (normalised: `admin`, `/admin/` → `/admin`)
- [x] T302 [US1] UI suite reads the same variable (`baseUrl` includes the base); add `features/base-path.feature` (links stay under the base, outside paths are not answered) → red with `HUGIN_BASE_PATH=/admin`
- [x] T303 [US1] Replace hard-coded paths with `resolve()` in routes, components and redirects
- [x] T304 [US1] Hook: strip base before path checks; cookies scoped to base; OAuth callback under base → green
- [x] T305 [US2] Full suite at root still green
- [x] T306 Combined Netlify build: `scripts/build-with-site.sh` + README "One domain: site + CMS"; verify locally that the function only routes `/admin/*`
