---
description: "Task list for the hugin command"
---

# Tasks: Hugin as a Package

- [x] T401 `features/cli.feature` (`@cli`) for US1–US3 and edge cases → red
- [x] T402 `bin/hugin.mjs`: argument parsing, usage, `check` (via tsx API) → US3 green
- [x] T403 `build`: child Vite build in the package folder, copy for netlify/node, scope the function → US1 green
- [x] T404 `dev`: Vite dev server in the package folder with `HUGIN_ROOT` = the project's content → US2 green
- [x] T405 package.json: `bin`, `files`, dependencies split, version 0.1.0; verify with `npm pack --dry-run`
- [x] T406 [US4] `examples/site/`: build script that reads the Markdown, plus `hugin build`; scenario for its output
- [x] T407 Remove `scripts/build-with-site.sh` (superseded); README "Using Hugin in your projects"
