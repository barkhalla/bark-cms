# Implementation Plan: Hugin as a Package

**Branch**: `005-hugin-cli` | **Date**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

## Summary

`bin/hugin.mjs` (plain Node, no framework) is the command. It runs Vite **inside Hugin's own package folder** as a child process, with `HUGIN_BASE_PATH`, `HUGIN_ROOT` and `HUGIN_ADAPTER` set. Then it copies only what's needed into the calling project:

| Adapter | Copied into the project |
|---|---|
| netlify | `build/<base>/*` → `--out`; `.netlify/v1/functions` + `.netlify/v1/sveltekit` → project's `.netlify/v1/`, with the function scoped to the base path |
| node | the whole server → `--out` (run with `node <out>`) |

Running the build inside the package folder matters: both adapters delete their output folders relative to the working directory, so running them in the project would wipe the site's `build/` (FR-402).

`hugin check` imports the TypeScript domain layer through `tsx`'s API. That code is already framework-free (plan 001), so it's reused as is.

## Packaging

- Everything needed to **build** moves from `devDependencies` to `dependencies` (Kit, Vite, Svelte, adapters, `yaml`, Lora, `tsx`). Test tools stay dev-only.
- `"bin": { "hugin": "bin/hugin.mjs" }` and a `files` whitelist (no tests, specs or example in the package).
- `"private": true` is removed and the version becomes `0.1.0`: the first release; the format is declared stable at 1.0.0 (FR-405).

## Constitution Check (v1.1.0)

| Principle | Status |
|---|---|
| I. Files are the database | ✅ The example site reads plain files; it doesn't import Hugin |
| II. Never lose data | ✅ `build` never touches files outside `--out` and `.netlify/v1/{functions,sveltekit}/hugin-*` |
| III. Spec → Scenario → Code | ✅ `features/cli.feature` (`@cli`, runs the real command in temp projects) |
| IV. Configuration over code | ✅ flags only |
| V. Simple | ✅ ~200-line CLI, no CLI framework |

## Structure

```text
bin/hugin.mjs                    CLI: dev | build | check
scripts/scope-netlify-function.mjs   reused by build (now takes a file argument)
examples/site/                   a site that reads src/content at build time + `hugin build`
features/cli.feature, steps/cli.steps.ts
```
