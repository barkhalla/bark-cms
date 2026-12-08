# Contributing to Bark

Thanks for wanting to help. Ideas count as much as code: if you think Bark should do something, or do it differently, say so in a [discussion](https://github.com/barkhalla/bark-cms/discussions), even if you won't build it yourself.

## Where things go

- **An idea, a question, "would Bark fit my site?"**: [Discussions](https://github.com/barkhalla/bark-cms/discussions).
- **A bug**: an [issue](https://github.com/barkhalla/bark-cms/issues). Say what you did, what you expected and what happened instead; the content of `bark.config.yml` helps.
- **A security problem**: not an issue. See [docs/security.md](docs/security.md#reporting-a-vulnerability).
- **Code**: a pull request. For anything bigger than a fix, open a discussion first, so we can agree on the behaviour before you write it.

The rules every change has to respect are in the project's constitution, [`.specify/memory/constitution.md`](.specify/memory/constitution.md). The short version: files are the database, Bark never loses an editor's data, configuration beats code, every form works without JavaScript, and who may do what comes from the repository.

## Run it

```bash
npm install
npm run dev                  # http://localhost:5173, edits the example content in ./site
BARK_ROOT=../my-blog npm run dev

npm run test:acceptance      # Cucumber, domain layer, content on disk (~0.2 s)
npm run test:github          # the SAME scenarios, content in a fake GitHub repo
npm run test:ui              # build + Cucumber @ui scenarios in Chrome, JS disabled
npm run test:cli             # the bark command in temporary projects
npm test                     # all of the above
npm run check                # svelte-check
```

`test:ui` uses your installed Google Chrome. You can set `CHROME_PATH` to point at another Chromium.

## How a feature is built: spec, scenario, code

Bark is built spec-first, with [GitHub Spec Kit](https://github.com/github/spec-kit) for planning and [Cucumber](https://cucumber.io) for acceptance tests. Each feature has a folder in [`specs/`](specs), and the scenarios in its spec run as tests before the code exists.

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

- **Spec Kit** turns an idea into a spec, a plan and tasks that an AI agent (or you) can implement. The spec writes acceptance scenarios as *Given / When / Then*.
- **Cucumber** makes those same sentences executable. If the code drifts from the spec, a scenario goes red.
- The link between them is principle III of the constitution: every acceptance scenario in `spec.md` is mirrored in `features/`, tagged with its story, and seen failing before the code is written.

A pull request for a feature therefore has, in this order: the spec (or a change to one), the scenarios, and the code that makes them pass. A bug fix starts with the scenario that reproduces it.

### Your first feature

Open the repository in Claude Code and run the loop. Search is a good first one, and it isn't built yet:

```text
/speckit-specify Editors can search entries in a collection by title, and filter out drafts.
/speckit-clarify
/speckit-plan Keep it server-side: a GET form with ?q= and ?drafts=hide, no client JS needed.
/speckit-tasks
```

Before `/speckit-implement`, copy the new acceptance scenarios into `features/search.feature`, run the tests and watch them fail. Then implement until they pass. Without Claude Code, write the same files by hand, following the templates in `.specify/templates/`.

## Read the project in this order

| # | File | Spec Kit phase | What to notice |
|---|------|----------------|----------------|
| 1 | `.specify/memory/constitution.md` | `/speckit-constitution` | Project rules every later step must respect, e.g. "never lose the user's data". |
| 2 | `specs/001-content-collections/spec.md` | `/speckit-specify` | Only *what* and *why*. No SvelteKit, no YAML library. Stories are prioritised (P1 = MVP). |
| 3 | `specs/…/checklists/requirements.md` | (part of specify) | The spec checked for quality. |
| 4 | `specs/…/plan.md`, `research.md`, `data-model.md`, `contracts/` | `/speckit-plan` | Now the *how*. Note the **Constitution Check** table. |
| 5 | `specs/…/tasks.md` | `/speckit-tasks` | Ordered, story-by-story, and each story starts with "write the feature → see it red". |
| 6 | `features/*.feature` | — | The spec's scenarios, now executable. |
| 7 | `features/support/world.ts`, `features/steps/*.ts` | — | The glue: sentences → code. |
| 8 | `src/lib/server/cms/*` | `/speckit-implement` | Framework-free domain logic, so Cucumber can test it without a browser. |
| 9 | `src/routes/*` | `/speckit-implement` | Thin SvelteKit pages and form actions on top. |

`specs/002-schema-editor/` shows the **clarify** step: its spec was first written with three `[NEEDS CLARIFICATION]` markers, `/speckit-clarify` turned them into questions, and the answers became scenarios such as *"Renaming a key rewrites existing entries"*. `git log` shows the whole sequence.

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

- **Feature file**: plain language, readable by anyone on the team.
- **Step definitions** (`features/steps/`): one function per sentence pattern. `{string}` and `{int}` capture values, and tables arrive as `DataTable`.
- **World** (`features/support/world.ts`): a fresh object per scenario, with its own empty temp folder.
- **Tags**: `@US1`, `@US2`… link a scenario back to its story, `@F002`… to its feature. `@ui` scenarios run separately because they're slower. Run one feature with `NODE_OPTIONS='--import tsx' npx cucumber-js --tags "@F002 and not @ui"`.
- **Two layers, same language.** Most scenarios call the domain layer directly (fast). The `@ui` scenarios repeat key journeys in real Chrome with JavaScript **disabled**; `@ui @js` ones turn it on where a script is the point.
- **No real GitHub in tests.** `features/support/fake-github.ts` is an in-memory GitHub that covers sign-in, permissions, contents, the Git Data API and commit history. `npm run test:github` runs the domain scenarios against it, and the browser scenarios sign in through its OAuth flow as Ana (Write), Max (Maintain) and Rita (Read).

You can watch a scenario catch a bug. In `src/lib/server/cms/store.ts`, change `const data: Frontmatter = { ...existing };` to `const data: Frontmatter = {};` and run `npm run test:acceptance`. *"Frontmatter the CMS doesn't know about is preserved"* turns red.

## UI conventions

- The header always shows one collection menu that looks like a select. It's built on `<details>`, so it works without JavaScript and with the keyboard; with JavaScript, Escape and a click outside close it (`src/lib/components/CollectionMenu.svelte`).
- A collection's settings page has three sections (Collection, Fields, Danger zone), each with a title and one line of explanation. Fields are a table, and each row opens its own editor; a shared `<details name>` keeps one open at a time without JavaScript.
- Anything destructive opens `ConfirmDialog.svelte`. Its open state is in the URL (`?remove=draft`), so without JavaScript the server renders it open, and with JavaScript it's a real modal: focus stays inside and Escape closes it.
- Every page must fit a 390 px phone without scrolling sideways; `features/ui-responsive.feature` measures it.

## Project layout

```
.specify/              Spec Kit: constitution, templates, scripts
.claude/skills/        Spec Kit commands for Claude Code (/speckit-*)
specs/NNN-…/           one folder per feature: spec, plan, tasks, and for larger ones research, data model, contracts
features/              Cucumber: .feature files, steps, support (World, browser hooks, fake GitHub)
src/lib/server/cms/    config, frontmatter, slug, store, forms, schema, media,
                       files (Files interface + LocalFiles), github (GitHubFiles, roles)
src/lib/server/auth.ts mode, encrypted session cookie, can(role, action)
src/routes/            pages + form actions; settings/ = schema editor; auth/ = sign-in; media/
src/hooks.server.ts    sign-in + role check on every request; readable config errors
static/live-reload.js  the script sites include for live reload
bin/bark.mjs           the bark command (dev, build, check)
scripts/               Netlify function scoping (used by bark build)
examples/site/         a project that uses Bark as a dependency
site/                  example content, used by npm run dev and the tests
docs/                  user documentation
```

By contributing, you agree that your contribution is licensed under the [MIT License](LICENSE).
