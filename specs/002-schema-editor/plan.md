# Implementation Plan: Schema Editor

**Branch**: `002-schema-editor` | **Date**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

## Summary

A `SchemaEditor` in the domain layer edits `hugin.config.yml` as a **YAML document** (the `yaml` package's `parseDocument`), which keeps comments and formatting of untouched lines (FR-110). Every operation follows the same pipeline: check version → change the document → validate with the existing `validateConfig` → run content side effects (key rename, folder move) → write. Settings pages under `/settings` are plain forms with named actions, like feature 001.

## Technical Context

**Language/Version**: TypeScript 6 (strict), Node 22 — unchanged from 001

**Primary Dependencies**: SvelteKit 3, Svelte 5, `yaml` (Document API) — no new dependencies

**Storage**: `hugin.config.yml` + content files

**Testing**: Cucumber, domain-level (`SchemaEditor`) + one `@ui` scenario

**Constraints**: no JS required (FR-112); never write an invalid config (FR-109); never overwrite a concurrently changed config (FR-111)

## Constitution Check

| Principle | How the design satisfies it | Status |
|---|---|---|
| I. Files are the database | The schema stays in `hugin.config.yml`; no settings database | ✅ |
| II. Never lose data | Remove = config only; rename refuses on key clash; move refuses on non-empty target; version check prevents overwriting hand edits | ✅ |
| III. Spec → Scenario → Code | `features/settings-*.feature` tagged `@F002 @US1`… written before `schema.ts` | ✅ |
| IV. Configuration over code | The editor *writes* the same config the app reads; validation is shared (`validateConfig`) | ✅ |
| V. Simple, progressive, accessible | One form per action, confirm checkboxes, labelled inputs; up/down buttons instead of drag & drop | ✅ |

Post-design re-check: ✅. One amendment to the 001 contract: `settings` becomes a reserved collection name, and field names must be unique and use `[A-Za-z0-9_-]` (documented in `contracts/hugin-config.md`, constitution PATCH not needed: it's a contract change, not a principle change).

## Design

```text
src/lib/server/cms/schema.ts      SchemaEditor: version(), addCollection, updateCollection,
                                  removeCollection, addField, updateField, moveField,
                                  removeField, saveRaw
src/lib/server/cms/config.ts      + reserved "settings", unique & well-formed field names
src/routes/settings/              overview + add collection
src/routes/settings/[collection]/ collection label/folder, field list, add field, remove
src/routes/settings/raw/          textarea editor (US6)
features/settings-*.feature       scenarios from spec.md
features/steps/settings.steps.ts
```

**Pipeline per operation** (`SchemaEditor.apply`):
1. `expectedVersion` given and ≠ sha1 of the file → "The configuration was changed elsewhere — reload to see the latest version".
2. Mutate the `Document` (`setIn`, `addIn`, `deleteIn`, swap in the `fields` sequence).
3. `validateConfig(doc.toJS())` — throws `ConfigError` → returned as `{ ok: false, error }`, nothing written.
4. Side effects, each pre-checked before anything moves: rewrite keys in entries (FR-107), move folder (FR-108).
5. `writeFileSync(config, doc.toString())`.

New nodes get flow style when their siblings use flow style, so added fields look like `{ name: …, type: … }` like the hand-written ones.

## Complexity Tracking

Not needed.
