# Hugin CMS

A tiny file-based CMS in the spirit of Pages CMS and Sveltia CMS. Collections are declared in `hugin.config.yml`, and entries are Markdown files with frontmatter, so your content stays in git.

Collections and fields can be managed in the app under **Settings** (feature 002) or by editing the YAML file directly.

The project is built **spec-first** with **GitHub Spec Kit** for planning and **Cucumber** for acceptance tests. It's meant to be read as a worked example.

SvelteKit 3 · Svelte 5 · TypeScript · Lora · black on white.

```bash
npm install
npm run dev                  # http://localhost:5173 — edits ./site
HUGIN_ROOT=../my-blog npm run dev

npm run test:acceptance      # Cucumber, domain layer (~0.1 s)
npm run test:ui              # build + Cucumber @ui scenarios in Chrome, JS disabled
npm run check                # svelte-check
```

`test:ui` uses your installed Google Chrome. You can set `CHROME_PATH` to point at another Chromium.

---

## How the two tools fit together

```
 Spec Kit (what & why)                        Cucumber (proof)
 ─────────────────────                        ────────────────
 .specify/memory/constitution.md  ── rules ──┐
 specs/001-…/spec.md                          │
   User Story 2                               │
     Given … When … Then …   ── copied 1:1 ──►  features/create.feature  (@US2)
 specs/001-…/plan.md   (how)                  │        │
 specs/001-…/tasks.md  (steps)                │        ▼
                                              │  features/steps/*.ts  → src/lib/server/cms/*
 /speckit-implement  ───── writes code ───────┘        │
                                                       ▼
                                               npm run test:acceptance  ✔ / ✖
```

- **Spec Kit** turns an idea into a spec, a plan and tasks that an AI agent can implement. The spec template already writes acceptance scenarios as *Given / When / Then*.
- **Cucumber** makes those same sentences executable. If the agent's code drifts from the spec, a scenario goes red.
- The link between them is a rule in the constitution (principle III): every acceptance scenario in `spec.md` is mirrored in `features/`, tagged with its story.

## Read the project in this order

| # | File | Spec Kit phase | What to notice |
|---|------|----------------|----------------|
| 1 | `.specify/memory/constitution.md` | `/speckit-constitution` | Project rules every later step must respect, e.g. "never lose the user's data". |
| 2 | `specs/001-content-collections/spec.md` | `/speckit-specify` | Only *what* and *why*. No SvelteKit, no YAML library. Stories are prioritised (P1 = MVP). |
| 3 | `specs/…/checklists/requirements.md` | (part of specify) | The agent checks its own spec for quality. |
| 4 | `specs/…/plan.md`, `research.md`, `data-model.md`, `contracts/` | `/speckit-plan` | Now the *how*. Note the **Constitution Check** table. |
| 5 | `specs/…/tasks.md` | `/speckit-tasks` | Ordered, story-by-story, and each story starts with "write the feature → see it red". |
| 6 | `features/*.feature` | — | The spec's scenarios, now executable. |
| 7 | `features/support/world.ts`, `features/steps/*.ts` | — | The glue: sentences → code. |
| 8 | `src/lib/server/cms/*` | `/speckit-implement` | Framework-free domain logic, so Cucumber can test it without a browser. |
| 9 | `src/routes/*` | `/speckit-implement` | Thin SvelteKit pages and form actions on top. |

## Cucumber in 60 seconds

```gherkin
Scenario: An existing entry is never overwritten
  Given the "posts" collection contains:        # → given.steps.ts writes a file
    | slug          | title         | date       |
    | hello-hamburg | Hello Hamburg | 2026-11-01 |
  When the editor creates a "posts" entry with: # → entries.steps.ts calls ContentStore.create
    | title | Hello Hamburg |
  Then the entry is saved as "hello-hamburg-2"  # → assert
```

- **Feature file**: plain language, readable by your PO.
- **Step definitions** (`features/steps/`): one function per sentence pattern. `{string}` and `{int}` capture values, and tables arrive as `DataTable`.
- **World** (`features/support/world.ts`): a fresh object per scenario. Here it gives every scenario its own empty temp folder.
- **Tags**: `@US1`–`@US4` link a scenario back to the spec. `@ui` scenarios run separately because they're slower. Try `npx cucumber-js --tags @US3` (with `NODE_OPTIONS='--import tsx'`).
- **Two layers, same language.** Most scenarios call the domain layer directly (fast). `ui.feature` repeats key journeys in real Chrome with JavaScript **disabled**, which proves requirement FR-012.

You can see a scenario catch a bug yourself. In `src/lib/server/cms/store.ts`, change `const data: Frontmatter = { ...existing };` to `const data: Frontmatter = {};` and run `npm run test:acceptance`. *"Frontmatter the CMS doesn't know about is preserved"* turns red.

## Feature 002: the schema editor, including `/speckit-clarify`

`specs/002-schema-editor/` is a second complete run of the loop. It's worth reading because of the **clarify** step:

1. `spec.md` was first written with three `[NEEDS CLARIFICATION]` markers (what happens on a field-key rename, on a folder change, and whether there's a raw text view).
2. `/speckit-clarify` turned them into questions. The answers are recorded under **Clarifications** in the spec and became concrete scenarios, for example *"Renaming a key rewrites existing entries"* and *"Moving into a folder that has files is refused"*.
3. `git log` shows the whole sequence: `specify` → `clarify` → `plan` → `tasks` → features → code.

The `SchemaEditor` (`src/lib/server/cms/schema.ts`) edits `hugin.config.yml` as a YAML *document*, so comments survive a save. Every change is validated before anything is written.

Run only this feature's scenarios:

```bash
NODE_OPTIONS='--import tsx' npx cucumber-js --tags "@F002 and not @ui"
```

## Your turn: feature 003

Open this folder in Claude Code and run the loop yourself:

```text
/speckit-specify Editors can search entries in a collection by title, and filter out drafts.
/speckit-clarify
/speckit-plan Keep it server-side: a GET form with ?q= and ?drafts=hide, no client JS needed.
/speckit-tasks
```

Before `/speckit-implement`, copy the new acceptance scenarios into `features/search.feature`, run the tests and watch them fail. Then implement until they pass.

Other good next features: a `select` field type with options, a `list` field (tags), image uploads, or committing to git from the UI.

## Project layout

```
.specify/              Spec Kit: constitution, templates, scripts
.claude/skills/        Spec Kit commands for Claude Code (/speckit-*)
specs/001-…, 002-…/    spec, plan, research, data model, contract, tasks
features/              Cucumber: .feature files, steps, support (World, browser hooks)
src/lib/server/cms/    config, frontmatter, slug, store, forms, schema (no SvelteKit imports)
src/routes/            pages + form actions; settings/ = schema editor
src/hooks.server.ts    config errors shown as readable messages
src/env.ts             SvelteKit 3 env declaration (HUGIN_ROOT)
site/                  example content root
```
