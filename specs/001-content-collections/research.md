# Research: Content Collections

## R1 — Frontmatter parsing
- **Decision**: Small own parser (split on `---` fences) + the `yaml` package.
- **Rationale**: `yaml` follows YAML 1.2, so `2026-12-07` stays a string (no surprise `Date` objects), and it keeps key order, which keeps git diffs small.
- **Alternatives**: `gray-matter` — popular but uses YAML 1.1 (`js-yaml`), turns dates into `Date` and reorders nothing but reformats; rejected for diff noise.

## R2 — Writing TypeScript step definitions for Cucumber
- **Decision**: Load step files through `tsx` (`NODE_OPTIONS=--import tsx`).
- **Rationale**: No build step for tests; same TS as the app.
- **Alternatives**: `ts-node` (slower, ESM friction), compiling tests first (extra step).

## R3 — UI scenarios
- **Decision**: `playwright-core` + system Chrome, started from a Cucumber `BeforeAll` hook against `vite preview` of the production build, tagged `@ui`.
- **Rationale**: Proves the real forms work without JS (FR-012) while keeping most scenarios fast at the domain layer.
- **Alternatives**: `playwright-bdd` (runs `.feature` files inside Playwright Test) — great option for UI-heavy suites; rejected here so the project shows plain Cucumber.

## R4 — Duplicate slugs and unsafe identifiers
- **Decision**: Append `-2`, `-3`… on create (FR-006). Accept only slugs matching `^[a-z0-9][a-z0-9-]*$` when reading/updating/deleting (FR-011).
- **Rationale**: A whitelist is simpler and safer than trying to detect `..`, `/`, `\`, encoded variants, etc.
