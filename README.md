# Bark CMS

<img src="static/brand/bark-mark.svg" alt="" width="56">

A tiny file-based CMS in the spirit of Pages CMS and Sveltia CMS. Collections are declared in `bark.config.yml`, and entries are Markdown files with frontmatter, so your content stays in git.

Collections and fields can be managed in the app under **Settings** (feature 002) or by editing the YAML file directly. Hosted on Netlify, people sign in with GitHub, and their role on the content repository decides what they can do (feature 003).

The project is built **spec-first** with **GitHub Spec Kit** for planning and **Cucumber** for acceptance tests. It's meant to be read as a worked example.

SvelteKit 3 · Svelte 5 · TypeScript · Lora · black on white.

```bash
npm install
npm run dev                  # http://localhost:5173 — edits ./site
BARK_ROOT=../my-blog npm run dev

npm run test:acceptance      # Cucumber, domain layer, content on disk (~0.2 s)
npm run test:github          # the SAME scenarios, content in a fake GitHub repo
npm run test:ui              # build + Cucumber @ui scenarios in Chrome, JS disabled
npm run test:cli             # the bark command in temporary projects
npm test                     # all of the above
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

The `SchemaEditor` (`src/lib/server/cms/schema.ts`) edits `bark.config.yml` as a YAML *document*, so comments survive a save. Every change is validated before anything is written.

Run only this feature's scenarios:

```bash
NODE_OPTIONS='--import tsx' npx cucumber-js --tags "@F002 and not @ui"
```

## Feature 003: sign-in and roles (GitHub + Netlify)

Bark has two modes:

| | Local mode | GitHub mode |
|---|---|---|
| When | `GITHUB_REPO` not set, under `bark dev` / `npm run dev`, or a built server with `BARK_LOCAL=1` | `GITHUB_REPO=owner/name` |
| Content | files in `BARK_ROOT` | files in the GitHub repo, read and written through the GitHub API |
| Sign-in | none, you're Admin | "Sign in with GitHub" |
| Who can do what | everything | **Write** → Editor (entries) · **Maintain/Admin** → Admin (+ Settings) · less → no access |
| A save is | a file write | a commit by the signed-in person |

The role is checked with GitHub on **every request**. If you remove someone from the repo, their next click is refused. Two people saving the same entry can't overwrite each other: every form carries the file's version (its git blob SHA), and a newer version wins.

**How it's tested without GitHub.** `features/support/fake-github.ts` is a ~250-line in-memory GitHub that covers sign-in, permissions, contents, the Git Data API, the GraphQL folder query and commit history. `npm run test:github` runs every 001/002 scenario against it, and `features/auth.feature` signs in Chrome through its OAuth flow as Ana (Write), Max (Maintain) and Rita (Read).

### Deploying to Netlify

1. **Create a GitHub App** (GitHub → Settings → Developer settings → GitHub Apps → New):
   - Callback URL: `https://YOUR-SITE.netlify.app/auth/callback`
   - Webhook: untick "Active"
   - Repository permissions: **Contents: Read and write** (Metadata: Read-only is added automatically)
   - Create it, then **generate a client secret**. Note the **Client ID**.
2. **Install the app** on the content repository only (the app's page → Install App → Only select repositories).
3. **Connect the Bark repository to Netlify.** `netlify.toml` is already set up, and the build switches to `@sveltejs/adapter-netlify` automatically because Netlify sets `NETLIFY=true`.
4. **Set environment variables** in Netlify (Site configuration → Environment variables):

   | Variable | Value |
   |---|---|
   | `GITHUB_REPO` | `owner/name` of the content repo |
   | `GITHUB_BRANCH` | branch to edit, default `main` |
   | `GITHUB_CONTENT_DIR` | folder with `bark.config.yml` inside that repo, e.g. `src/content` (default: repo root) |
   | `GITHUB_CLIENT_ID` | from step 1 |
   | `GITHUB_CLIENT_SECRET` | from step 1 |
   | `SESSION_SECRET` | at least 32 characters, e.g. `openssl rand -base64 32` |

5. **Give people access** by adding them to the content repo on GitHub: **Write** for editors, **Maintain** for admins. Bark has no user list of its own.

If the public site is also built from the content repo, every save in Bark is a commit, so Netlify rebuilds the site automatically.

## Feature 011: safe in production

**It fails closed.** A built server never falls back to local mode on its own. Without `GITHUB_REPO` (and without `BARK_LOCAL=1`), or with GitHub mode half set up, every request gets a 503 that lists what's missing, never the values. A forgotten variable can't leave `/admin` open to everyone.

**What protects the CMS:**

- Sign-in through a GitHub App: the token only reaches the repositories the app is installed on. The role is asked from GitHub on every request.
- Session in an encrypted cookie (AES-256-GCM), `HttpOnly`, `SameSite=Lax`, `Secure` on HTTPS, 8 hours, sent only to the CMS path, never to the public site.
- OAuth `state`; after sign-in Bark only redirects inside the CMS.
- SvelteKit's CSRF check refuses form posts from other sites.
- Every response carries a Content-Security-Policy (only the CMS's own scripts, `frame-ancestors 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin` and `X-Robots-Tag: noindex, nofollow`.
- Requests over 512 KB are refused with 413; forms with an image upload may be 4 MB + 64 KB (feature 009). Big files will go straight to R2 (ROADMAP 010). On a self-hosted Node server, also set `BODY_SIZE_LIMIT=5M`: adapter-node refuses bodies over 512 KB on its own.
- Uploaded images are checked by their bytes (PNG, JPEG, GIF, WebP, AVIF). SVG is refused, because it can carry scripts.
- Paths can't leave the content folder: slugs and collection folders refuse `..` and `/`.
- Two editors can't overwrite each other: saves carry the file's git SHA.

**What your site must do: sanitize HTML.** Bark stores what editors write, and Markdown may contain HTML such as `<script>`. Bark never renders it as HTML, but your site does. Escape fields you print (like `examples/site/build.mjs` does), and run Markdown bodies through a sanitizer, for example `marked` + `sanitize-html` or `rehype-sanitize`. Editors are trusted people, but an editor account can be stolen.

**Before going live**, walk through the checklist in `specs/011-production-hardening/quickstart.md` once, against the real GitHub and Netlify. The tests use a fake GitHub.

## Feature 004: one domain, CMS at `/admin` (or any path)

Set `BARK_BASE_PATH` at build time and Bark lives under that path: every link, form, redirect, cookie and the GitHub callback included.

```bash
BARK_BASE_PATH=/admin npm run build     # or /studio, /cms, …
BARK_BASE_PATH=/admin npm run test:ui   # the whole browser suite under /admin
```

### One domain: site + CMS at `/admin`

Feature 005 made this a one-liner in the site's own build: see the next section.

## Feature 005: using Bark in your projects

Bark is a **package with a `bark` command**. The first release will be **0.1.0**, published on GitHub once the roadmap's "Before 0.1.0" list is done (see [ROADMAP.md](ROADMAP.md)). You keep improving it in this repository, and each project picks the version it wants.

```
┌─────────────────┐   writes files     ┌──────────────────────────┐   reads files    ┌──────────────────┐
│ Bark (this     │ ──(git commits)──▶ │ your project's repo      │ ◀──(at build)─── │ your project's   │
│ repo, a package)│                    │  src/content/            │                  │ site / game      │
│                 │                    │   bark.config.yml       │                  │ (knows nothing   │
│ forms, sign-in, │                    │   posts/*.md             │                  │  about Bark)    │
│ Settings        │                    │   characters/*.md        │                  │                  │
└─────────────────┘                    └──────────────────────────┘                  └──────────────────┘
```

**In a project:**

```bash
npm i -D github:barkhalla/bark-cms#v0.1.0     # pin a tagged version

npx bark dev   --content src/content               # edit locally, no sign-in
npx bark check --content src/content               # validate content (CI)
npx bark build --base /admin --out dist/admin      # add the CMS to the site's build
```

The project's build becomes `"build": "<your site's build> && bark build --base /admin --out dist/admin"`. Run the site's build first, so it can't clean away the CMS. On Netlify, `bark build` writes the static files to `dist/admin` and a function `bark-render.mjs` that only answers `/admin` and `/admin/*`, so `site.com/` stays your site. Use `--adapter node` for a self-hosted Node server.

`examples/site/` is a complete example: `build.mjs` reads `src/content` with 30 lines of code and no Bark import, then `bark build` adds the CMS.

**Versions = the file format contract.** Bark follows semver for `bark.config.yml` + Markdown (`specs/001-content-collections/contracts/bark-config.md`). While it's **0.x**, the format may still change:
- `0.1.x` patch releases: fixes and UI changes, content stays compatible. Sites can update freely.
- `0.2.0`, `0.3.0` …: may change the file format. Read the release notes before updating a site.
- `1.0.0`: the format is declared stable. From then on only a major release may break sites.

Releasing: `npm version minor && git push --follow-tags`, then projects update their `#v0.x.y`.

**Where it's published:** just the GitHub repository, `barkhalla/bark-cms`. npm installs straight from a git tag, so no npm account or registry is needed. If the repo is public, anyone can install it. If it's private, only people (and CI tokens) with access to the repo can.

**Tests:** `npm run test:cli` installs Bark into temporary projects and runs the real command: check, build (Netlify and Node), dev, and the example site.

## Feature 006: a collection menu for many collections

The header always shows one menu that looks like a select (current collection + chevron), however many collections there are. It's built on `<details>`, so it works without JavaScript and with the keyboard; with JavaScript, Escape and a click outside close it. Component: `src/lib/components/CollectionMenu.svelte`.

## Feature 007: clearer settings and a confirm dialog

A collection's settings page has three sections (Collection, Fields, Danger zone), each with a title and one line of explanation above it. Fields are a table, and each row opens its own editor. A shared `<details name>` keeps one open at a time without JavaScript.

Removing a field or a collection opens `ConfirmDialog.svelte`. Its open state is in the URL (`?remove=draft`), so without JavaScript the server renders it open, and with JavaScript it's a real modal: focus stays inside and Escape closes it.

## Feature 008: choices and shared lists

A `select` field offers fixed options: a dropdown, or checkboxes with `multiple: true` (stored as a YAML list). Options can come from a shared list that several collections reuse:

```yaml
lists:
  platforms: [Steam, itch.io, Switch]

collections:
  - name: posts
    folder: posts
    fields:
      - { name: title, label: Title, type: string, required: true }
      - { name: game, label: Game, type: select, options: [Dimenshaper, Hexactly] }
      - { name: platforms, label: Platforms, type: select, options: platforms, multiple: true }
```

A value that isn't an option is refused, except the value an entry already has, so removing an option never loses data. Lists are edited in Settings → Lists. `bark check` reports values outside the options.

## Feature 009: images in the repo

```yaml
media:
  folder: public/media   # where Bark writes uploads, inside the content root
  url: /media            # where your site serves that folder

collections:
  - name: characters
    folder: characters
    fields:
      - { name: title, label: Name, type: string, required: true }
      - { name: portrait, label: Portrait, type: image, preview: true }
```

An image field has a path box (with the uploaded files as suggestions) and an upload. The upload and the entry are **one commit**. The entry stores the public URL (`/media/eytran.png`), so the site uses it as-is. `preview: true` ("Preview in the entry list" in Settings) shows a miniature next to each entry in the list.

The **Media** page lists the files, which entries use them, and uploads more. Admins can remove files no entry uses. Bark serves the folder itself at `<cms>/media/<file>`, so previews work before the site is deployed.

Choose `folder` and `url` for your site: `static/media` + `/media` in SvelteKit, `public/media` + `/media` in Vite or Astro. If the content root is a subfolder (`src/content`), point the site's static folder at it, e.g. Vite's `publicDir: 'src/content/public'` with `folder: public/media`.

Limits: PNG, JPEG, GIF, WebP or AVIF, 4 MB each (Netlify functions take 6 MB per request and the body arrives base64-encoded).

## Feature 012: live reload for the site

Every save in Bark is a commit, and the commit rebuilds the site. With **Settings → Site → Live reload** ticked, pages that are open reload by themselves once the new deploy is live, like on Vercel.

The site needs two things, once:

```html
<script src="/admin/live-reload.js" defer></script>   <!-- your CMS path; Settings shows the exact line -->
```

```json
"build": "<your site's build> && bark build --base /admin --out dist/admin --content src/content"
```

`bark build --content` reads the setting and writes `<cms>/version.json` with the deploy id (`DEPLOY_ID` on Netlify, else `COMMIT_REF`, else a random id). The script reads it on load, every 20 seconds while the tab is visible and whenever the tab comes back, and reloads on a new id. When the box is unticked the script does nothing, so the line can stay. Under `bark dev` there's no `version.json`, and the script does nothing either.

## Your turn: the next feature

Open this folder in Claude Code and run the loop yourself:

```text
/speckit-specify Editors can search entries in a collection by title, and filter out drafts.
/speckit-clarify
/speckit-plan Keep it server-side: a GET form with ?q= and ?drafts=hide, no client JS needed.
/speckit-tasks
```

Before `/speckit-implement`, copy the new acceptance scenarios into `features/search.feature`, run the tests and watch them fail. Then implement until they pass.

What comes after that is in [ROADMAP.md](ROADMAP.md): external storage (S3/R2) for big files like videos and game builds.

## Project layout

```
.specify/              Spec Kit: constitution, templates, scripts
.claude/skills/        Spec Kit commands for Claude Code (/speckit-*)
specs/001-…006-…/      spec, plan, research, data model, contract, tasks
features/              Cucumber: .feature files, steps, support (World, browser hooks, fake GitHub)
src/lib/server/cms/    config, frontmatter, slug, store, forms, schema,
                       files (Files interface + LocalFiles), github (GitHubFiles, roles)
src/lib/server/auth.ts mode, encrypted session cookie, can(role, action)
src/routes/            pages + form actions; settings/ = schema editor; auth/ = sign-in
src/hooks.server.ts    sign-in + role check on every request; readable config errors
netlify.toml           Netlify build settings
bin/bark.mjs          the bark command (dev, build, check)
scripts/               Netlify function scoping (used by bark build)
examples/site/         a project that uses Bark as a dependency
src/env.ts             SvelteKit 3 env declarations (BARK_ROOT, GITHUB_*, SESSION_SECRET)
site/                  example content root
```
