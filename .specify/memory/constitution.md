# Bark CMS Constitution

## Core Principles

### I. Files Are the Database
All content lives as plain Markdown files with frontmatter (YAML, TOML or JSON) inside a folder the user owns, either on disk or in a GitHub repository. Bark never introduces a database, a cache that can drift, or a proprietary format. A file written by Bark must be readable and editable by hand, and a file edited by hand must still open in Bark.

### II. Never Lose the User's Data
Bark only changes what the user changed. Frontmatter keys that are not described in the configuration MUST survive an edit untouched. Destructive actions (delete, overwrite) require an explicit confirmation step. Bark never writes outside the configured content root.

### III. Spec → Scenario → Code (NON-NEGOTIABLE)
Every user story in a `spec.md` has acceptance scenarios written as Given / When / Then. Each scenario is mirrored 1:1 in a Cucumber `.feature` file under `features/`, tagged with its story (e.g. `@US1`). The scenarios are written and seen failing before the implementation exists. A story is done when its scenarios pass in CI, not when the agent says so.

### IV. Configuration Over Code
Collections and their fields are declared in `bark.config.yml`. Adding a collection or a field MUST NOT require a code change. Invalid configuration produces a clear, human-readable error that names the problem, never a stack trace.

### V. Simple, Progressive, Accessible
Server-rendered pages and native HTML forms first; JavaScript enhances but is never required to create, edit or delete content. Every form control has a visible label. Prefer the smallest solution that satisfies the spec (YAGNI): no media library, no plugins until a spec asks for them.

### VI. Identity Comes From the Repository
Bark has no user database. When connected to GitHub, people sign in with GitHub and their role comes from their permission on the content repository; every change is a commit by that person. Permissions are enforced on the server for every request. Without GitHub (local folder) there is no sign-in and the single user is Admin.

## Technology Constraints

- SvelteKit with Svelte 5 (runes) and TypeScript in strict mode.
- Domain logic (config, slugs, reading/writing entries) lives in `src/lib/server/cms/` as framework-free TypeScript so it can be tested without a browser.
- Acceptance tests: Cucumber (`@cucumber/cucumber`). Domain scenarios call the domain layer directly; scenarios tagged `@ui` drive a real browser through Playwright.
- Self-hostable with `@sveltejs/adapter-node`; deployable to Netlify with `@sveltejs/adapter-netlify`. Hosting-specific code stays in configuration (adapter choice, `netlify.toml`), never in the app.
- Storage goes through one `Files` interface with two implementations: local disk and the GitHub API.

## Development Workflow

1. `/speckit-specify` → `/speckit-clarify` (when anything is ambiguous) → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement`.
2. Before implementing a story, copy its acceptance scenarios into `features/` and run `npm run test:acceptance` to see them fail (red).
3. Implement until they pass (green), then refactor.
4. A pull request is mergeable when `npm run check` and `npm run test:acceptance` both pass and the spec still describes the behaviour. If behaviour changes, the spec changes in the same PR.

## Governance

This constitution supersedes ad-hoc decisions. Plans MUST include a Constitution Check that names each principle and states how the design satisfies it; any violation is justified in the plan's Complexity Tracking table or the design is changed. Amendments bump the version (MAJOR: principle removed or redefined, MINOR: principle added, PATCH: wording) and are recorded below.

**Version**: 1.2.0 | **Ratified**: 2026-12-07 | **Last Amended**: 2026-12-16

### Amendments
- 1.2.0 (feature 052, issue #77): principle I adjusted: frontmatter may be YAML, TOML or JSON, and a file keeps the format it has.
- 1.1.1: project renamed from Hugin to Bark CMS (config file `bark.config.yml`, command `bark`, env vars `BARK_*`). Wording only.
- 1.1.0 (feature 003): added principle VI (identity from the repository); principle I and V adjusted (GitHub storage; auth no longer excluded); Netlify adapter and `Files` interface added to the technology constraints.
