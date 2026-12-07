---
description: "Task list for Schema Editor"
---

# Tasks: Schema Editor

**Input**: `/specs/002-schema-editor/` — spec.md (clarified), plan.md

**Tests**: Required (Constitution III). Each story: feature file → red → implement → green.

## Phase 1: Foundational

- [x] T101 Extend `validateConfig` in `src/lib/server/cms/config.ts`: reserved name `settings`, unique field names, field name format; update `specs/001-content-collections/contracts/hugin-config.md`
- [x] T102 `SchemaEditor` skeleton with version check + validate + write pipeline in `src/lib/server/cms/schema.ts`
- [x] T103 Settings link in the navigation (`src/routes/+layout.svelte`)

## Phase 2: US1 Add a collection (P1) 🎯

- [x] T104 [US1] `features/settings-collections.feature` (US1 scenarios) → red
- [x] T105 [US1] `addCollection` + `/settings` page with "Add collection" form → green

## Phase 3: US2 + US3 Fields (P1) 🎯

- [x] T106 [US2] [US3] `features/settings-fields.feature` → red
- [x] T107 [US2] `addField`, `updateField` (label/type/required), `moveField`
- [x] T108 [US3] `removeField` (config only)
- [x] T109 [US2] [US3] `/settings/[collection]` page: field rows, up/down, add, remove with confirm → green

## Phase 4: US4 Rename a key (P2)

- [x] T110 [US4] Rename scenarios → red; `updateField` with new key rewrites entries, refuses on clash → green

## Phase 5: US5 Collections (P2)

- [x] T111 [US5] Scenarios → red; `updateCollection` (label, folder move), `removeCollection` → green

## Phase 6: US6 Raw text (P3)

- [x] T112 [US6] `features/settings-raw.feature` → red; `saveRaw` + `/settings/raw` → green

## Phase 7: Polish

- [x] T113 `features/settings-edge.feature`: comments survive, version conflict, last field, reserved name
- [x] T114 `@ui` scenario: add a collection and a field in the browser without JS
- [x] T115 Run check, acceptance, ui; update README
