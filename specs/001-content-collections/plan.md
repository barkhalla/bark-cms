# Implementation Plan: Content Collections

**Branch**: `001-content-collections` | **Date**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-content-collections/spec.md`

## Summary

A config-driven, file-based CMS: `hugin.config.yml` declares collections and fields; entries are Markdown files with YAML frontmatter. A framework-free domain layer (`ContentStore`) does all reading, writing, slugging and validation. SvelteKit routes render server-side pages and use form actions, so everything works without client JavaScript. Cucumber scenarios mirror the spec's acceptance scenarios: most run against the domain layer in milliseconds; a few `@ui` scenarios drive Chrome through Playwright against the built app.

## Technical Context

**Language/Version**: TypeScript 6 (strict), Node 22

**Primary Dependencies**: SvelteKit 3 + Svelte 5 (runes), `yaml` (YAML 1.2 parser that preserves key order and keeps dates as strings), `@sveltejs/adapter-node`

**Storage**: Plain files under a content root (`HUGIN_ROOT`, default `./site`)

**Testing**: `@cucumber/cucumber` + `tsx` (TypeScript step definitions), `playwright-core` with the system Chrome for `@ui` scenarios, `svelte-check` for types

**Target Platform**: Node server (self-hosted), any modern browser

**Project Type**: Web application (single SvelteKit project)

**Performance Goals**: list 500 entries < 1 s (SC-004) — achieved by reading only frontmatter of each file once per request; no caching needed at this size

**Constraints**: no database (Const. I), no writes outside the content root (Const. II), no JS required (Const. V)

**Scale/Scope**: one editor, a few collections, hundreds of entries

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | How the design satisfies it | Status |
|---|---|---|
| I. Files are the database | Entries are `.md` files with YAML frontmatter; nothing else is persisted | ✅ |
| II. Never lose data | Edit merges form values into the parsed frontmatter object instead of rebuilding it; delete needs a confirm checkbox; `resolveEntryPath` rejects any slug failing `^[a-z0-9][a-z0-9-]*$` | ✅ |
| III. Spec → Scenario → Code | `features/*.feature` mirror spec scenarios, tagged `@US1`–`@US4`; written before `src/lib/server/cms` | ✅ |
| IV. Configuration over code | Forms and lists are generated from `hugin.config.yml`; config validated with readable `ConfigError` messages | ✅ |
| V. Simple, progressive, accessible | SSR + form actions with `use:enhance` as optional enhancement; every input has a `<label>`; no auth/media | ✅ |

Post-design re-check: ✅ no violations, Complexity Tracking not needed.

## Project Structure

### Documentation (this feature)

```text
specs/001-content-collections/
├── plan.md              # This file
├── research.md          # Phase 0 decisions
├── data-model.md        # Phase 1 entities
├── quickstart.md        # Phase 1 how to run & verify
├── contracts/
│   └── hugin-config.md  # Config file contract
└── tasks.md             # /speckit-tasks output
```

### Source Code (repository root)

```text
src/
├── lib/server/cms/
│   ├── config.ts        # load + validate hugin.config.yml
│   ├── frontmatter.ts   # parse/serialize Markdown + YAML frontmatter
│   ├── slug.ts          # title → slug, slug safety check
│   ├── store.ts         # ContentStore: list/get/create/update/delete
│   └── index.ts         # getStore() from HUGIN_ROOT
└── routes/
    ├── +layout.svelte / +page.server.ts / +page.svelte      # collections overview
    └── [collection]/
        ├── +page.server.ts / +page.svelte                   # entry list
        ├── new/+page.server.ts / +page.svelte               # create
        └── [slug]/+page.server.ts / +page.svelte            # edit + delete
src/lib/components/EntryForm.svelte                          # generated form

features/
├── browse.feature   create.feature   edit.feature   delete.feature   ui.feature
├── steps/           # step definitions (TypeScript)
└── support/         # World, hooks, browser setup

site/                # example content root (hugin.config.yml + posts/ + pages/)
```

**Structure Decision**: Single SvelteKit project. The domain layer is isolated in `src/lib/server/cms` so Cucumber can import it directly (fast, no browser) while routes stay thin.

## Complexity Tracking

Not needed.
