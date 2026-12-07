# Hugin CMS Constitution

## Core Principles

### I. Files Are the Database
All content lives as plain Markdown files with YAML frontmatter inside a folder the user owns (normally a git repository). Hugin never introduces a database, a cache that can drift, or a proprietary format. A file written by Hugin must be readable and editable by hand, and a file edited by hand must still open in Hugin.

### II. Never Lose the User's Data
Hugin only changes what the user changed. Frontmatter keys that are not described in the configuration MUST survive an edit untouched. Destructive actions (delete, overwrite) require an explicit confirmation step. Hugin never writes outside the configured content root.

### III. Spec → Scenario → Code (NON-NEGOTIABLE)
Every user story in a `spec.md` has acceptance scenarios written as Given / When / Then. Each scenario is mirrored 1:1 in a Cucumber `.feature` file under `features/`, tagged with its story (e.g. `@US1`). The scenarios are written and seen failing before the implementation exists. A story is done when its scenarios pass in CI, not when the agent says so.

### IV. Configuration Over Code
Collections and their fields are declared in `hugin.config.yml`. Adding a collection or a field MUST NOT require a code change. Invalid configuration produces a clear, human-readable error that names the problem, never a stack trace.

### V. Simple, Progressive, Accessible
Server-rendered pages and native HTML forms first; JavaScript enhances but is never required to create, edit or delete content. Every form control has a visible label. Prefer the smallest solution that satisfies the spec (YAGNI): no auth, no media library, no plugins until a spec asks for them.

## Technology Constraints

- SvelteKit with Svelte 5 (runes) and TypeScript in strict mode.
- Domain logic (config, slugs, reading/writing entries) lives in `src/lib/server/cms/` as framework-free TypeScript so it can be tested without a browser.
- Acceptance tests: Cucumber (`@cucumber/cucumber`). Domain scenarios call the domain layer directly; scenarios tagged `@ui` drive a real browser through Playwright.
- Self-hostable with `@sveltejs/adapter-node`. No vendor-specific hosting features.

## Development Workflow

1. `/speckit-specify` → `/speckit-clarify` (when anything is ambiguous) → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement`.
2. Before implementing a story, copy its acceptance scenarios into `features/` and run `npm run test:acceptance` to see them fail (red).
3. Implement until they pass (green), then refactor.
4. A pull request is mergeable when `npm run check` and `npm run test:acceptance` both pass and the spec still describes the behaviour. If behaviour changes, the spec changes in the same PR.

## Governance

This constitution supersedes ad-hoc decisions. Plans MUST include a Constitution Check that names each principle and states how the design satisfies it; any violation is justified in the plan's Complexity Tracking table or the design is changed. Amendments bump the version (MAJOR: principle removed or redefined, MINOR: principle added, PATCH: wording) and are recorded below.

**Version**: 1.0.0 | **Ratified**: 2026-12-07 | **Last Amended**: 2026-12-07
