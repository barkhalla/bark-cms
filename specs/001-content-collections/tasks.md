---
description: "Task list for Content Collections"
---

# Tasks: Content Collections

**Input**: Design documents from `/specs/001-content-collections/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Required by Constitution III — each story starts with its Cucumber feature (red), then implementation (green).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1–US4 from spec.md

## Phase 1: Setup

- [x] T001 Scaffold SvelteKit 3 + TypeScript project, switch to `@sveltejs/adapter-node` in `vite.config.ts`
- [x] T002 Install `yaml`, `@fontsource/lora`, dev: `@cucumber/cucumber`, `tsx`, `playwright-core`
- [x] T003 [P] Add `cucumber.mjs` profiles (`default` excludes `@ui`, `ui` only `@ui`) and npm scripts `test:acceptance`, `test:ui`
- [x] T004 [P] Create example content root `site/` with `hugin.config.yml`, `site/posts/`, `site/pages/`

## Phase 2: Foundational

- [x] T005 Cucumber World with a temp content root per scenario in `features/support/world.ts`
- [x] T006 Shared steps: config/entry setup in `features/steps/given.steps.ts`
- [x] T007 [P] Frontmatter parse/serialize in `src/lib/server/cms/frontmatter.ts`
- [x] T008 [P] Slug + safety check in `src/lib/server/cms/slug.ts`
- [x] T009 Config loader + validation in `src/lib/server/cms/config.ts` (contract: contracts/hugin-config.md)
- [x] T010 Base layout, Lora + black-and-white styles in `src/routes/+layout.svelte`, `src/app.css`

**Checkpoint**: foundation ready

## Phase 3: User Story 1 - Browse (P1) 🎯 MVP

- [x] T011 [US1] Write `features/browse.feature` (scenarios 1–3) → run, confirm red
- [x] T012 [US1] `ContentStore.list()` in `src/lib/server/cms/store.ts` (sort per FR-003, broken-file edge case)
- [x] T013 [US1] Collections page `src/routes/+page.server.ts|svelte`, list page `src/routes/[collection]/+page.server.ts|svelte`
- [x] T014 [US1] Step definitions in `features/steps/browse.steps.ts` → green

## Phase 4: User Story 2 - Create (P1) 🎯 MVP

- [x] T015 [US2] Write `features/create.feature` → red
- [x] T016 [US2] `ContentStore.create()` with validation (FR-005/006/007)
- [x] T017 [US2] `src/lib/components/EntryForm.svelte` + `src/routes/[collection]/new/*`
- [x] T018 [US2] Steps in `features/steps/entries.steps.ts` → green

## Phase 5: User Story 3 - Edit (P2)

- [x] T019 [US3] Write `features/edit.feature` → red
- [x] T020 [US3] `ContentStore.update()` merging into existing frontmatter (FR-008/009)
- [x] T021 [US3] `src/routes/[collection]/[slug]/*` edit action → green

## Phase 6: User Story 4 - Delete (P3)

- [x] T022 [US4] Write `features/delete.feature` → red
- [x] T023 [US4] `ContentStore.remove()` + delete action with confirm checkbox (FR-010) → green

## Phase 7: Polish & Cross-Cutting

- [x] T024 [P] `features/edge-cases.feature`: unsafe slug, invalid config, untitled slug
- [x] T025 `features/ui.feature` (`@ui`): create + edit through the real browser with JavaScript disabled (FR-012)
- [x] T026 Run `npm run check`, `npm run test:acceptance`, `npm run test:ui`; update quickstart.md

## Dependencies

Setup → Foundational → US1 → US2 → (US3 ∥ US4) → Polish. US3 and US4 touch different store methods and routes and can run in parallel.
