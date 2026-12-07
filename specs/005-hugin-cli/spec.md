# Feature Specification: Hugin as a Package with a `hugin` Command

**Feature Branch**: `005-hugin-cli`

**Created**: 2026-12-07

**Status**: Ready for planning

**Input**: User description: "Hugin keeps improving in its own repository while other projects use it and read their data. A site should get its CMS at `site.com/admin` with `hugin build --base /admin --out build/admin`."

## Clarifications

### Session 2026-12-07

- Q: How do projects get Hugin? → A: As a dev dependency installed from the Hugin git repository at a tag (`github:<owner>/hugin-cms#v0.1.0`). Publishing to the npm registry stays possible later, and the command is the same either way. (Reasonable default, not asked: it needs no account and keeps Hugin private.)
- Q: What does a version number promise? → A: Semantic versioning of **the file format** (`hugin.config.yml` + Markdown with frontmatter). A major version is the only kind of release that may require changes in content or in sites.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Build the CMS into a site (Priority: P1)

A developer adds Hugin to a site project and adds one command to the site's build. The site's deploy then contains the CMS under the chosen path, next to the site's own pages, and nothing of the site is overwritten.

**Why this priority**: It's what lets several projects use one Hugin while it keeps evolving.

**Independent Test**: In a project with its own built pages, run the command; the CMS files appear under the chosen folder and the project's pages are untouched.

**Acceptance Scenarios**:

1. **Given** a site project whose build already wrote `dist/index.html`, **When** the developer runs `hugin build --base /admin --out dist/admin --adapter netlify`, **Then** the CMS's files are in `dist/admin`, `dist/index.html` is unchanged, and the hosting function is registered only for `/admin` and `/admin/*`.
2. **Given** `--out dist/cms` with `--base /admin`, **When** the developer runs the command, **Then** it stops with: `--out must end with the base path (/admin), e.g. dist/admin`.
3. **Given** no `--base`, **When** the developer runs `hugin build --out dist/admin`, **Then** it stops with: `--base is required, e.g. --base /admin`.

---

### User Story 2 - Edit a project's content locally (Priority: P1)

Inside any project, the developer runs `hugin dev --content src/content` and gets the CMS for that project's content on their machine. There's no sign-in (local mode, feature 003).

**Acceptance Scenarios**:

1. **Given** a project with `src/content/hugin.config.yml`, **When** the developer runs `hugin dev --content src/content --port 5180`, **Then** `http://localhost:5180/` lists that project's collections.

---

### User Story 3 - Check content in CI (Priority: P2)

`hugin check --content src/content` validates the configuration and every entry, so a broken hand edit fails the site's CI instead of the deploy.

**Acceptance Scenarios**:

1. **Given** valid content, **When** the developer runs `hugin check --content src/content`, **Then** it prints a summary such as `✓ 2 collections, 3 entries` and exits with 0.
2. **Given** an entry with malformed frontmatter, **When** the developer runs the check, **Then** it names the file and exits with 1.
3. **Given** an entry missing a required field, **When** the developer runs the check, **Then** it prints `posts/hello.md: Title is required` and exits with 1.

---

### User Story 4 - A site reads its content without Hugin (Priority: P2)

An example site in the Hugin repository shows the whole loop: its own build reads the Markdown files, then adds the CMS with `hugin build`. The site's reading code doesn't import anything from Hugin.

**Acceptance Scenarios**:

1. **Given** the example site, **When** its build runs, **Then** its home page lists the titles of its posts, and the CMS is at `/admin`.

### Edge Cases

- `--base` accepts `admin`, `/admin` and `/admin/`.
- Running `hugin build` twice in a row gives the same result (no leftovers from the previous build).
- Unknown command or flag: prints usage and exits with 2.

## Requirements *(mandatory)*

- **FR-401**: Hugin MUST be installable into another project and provide a `hugin` command with `dev`, `build` and `check`.
- **FR-402**: `hugin build` MUST write only into `--out` and the hosting function folder; it MUST NOT delete or change other files of the project.
- **FR-403**: `hugin build` MUST support Netlify (function scoped to the base path) and a plain Node server.
- **FR-404**: `hugin check` MUST exit non-zero for any invalid configuration or entry, naming each problem.
- **FR-405**: Versions follow semantic versioning of the file format, starting at 0.1.0 (0.x: a minor release may change the format; 1.0.0 declares it stable). The file format contract is `specs/001-content-collections/contracts/hugin-config.md`.

## Success Criteria *(mandatory)*

- **SC-401**: Adding the CMS to a site takes one dependency and one line in its build.
- **SC-402**: A new Hugin release reaches a site only when that site updates its dependency.

## Assumptions

- Projects use Node 22+ and npm.
- The site's own build runs before `hugin build` (so it can't clean away the CMS).
