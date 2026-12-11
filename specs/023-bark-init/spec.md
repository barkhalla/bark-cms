# Feature Specification: bark init

**Feature Branch**: `023-bark-init`

**Created**: 2026-12-11

**Status**: Implemented

**Input**: "with bark init we could just add the things we need?" — "yes, we want that, you can create it and we will try it out with my client's portfolio". Setting Bark up by hand (a config, package.json, a GitHub App with the right callback and permission, six environment variables) was the step most likely to go wrong.

## Decisions

- One command, `bark init`, run in the site's root. It asks a few questions with detected answers; `--yes` takes them all, and every answer has a flag.
- The starter config comes from the content found: a collection per folder of Markdown files (fields from the frontmatter), single pages for JSON and YAML files in folders named content, data, i18n, locales, lang, translations or messages. Pages with the same fields share them with a YAML anchor. Keys Bark can't name and lists of mixed values are left out, and said so; the files keep them. (Lists of plain values became `field:` lists in feature 026.)
- An existing `bark.config.yml` is never overwritten.
- The GitHub App is created with GitHub's manifest flow: a local page posts the filled-in form, the person clicks Create, the code comes back to the local server and becomes the client id and secret. The private key GitHub also returns is not kept.
- Secrets are never written to a file. With the Netlify CLI linked to the site, `bark init` sets them there (marked secret); otherwise it prints them once.

## User Scenarios & Testing *(mandatory)*

1. **Given** an Astro project with `src/i18n/en.json` and `de.json`, **When** `bark init --yes --skip-github …` runs, **Then** it writes a config with "Texts: Deutsch, English", lists the keys it left out, and `bark check` passes.
2. **Then** the build script becomes `<the site's build> && bark build --base /admin --out dist/admin --content .`, a `cms` script edits locally, and `.netlify` is ignored by git.
3. **Given** a `bark.config.yml`, **Then** it is kept.
4. **When** the GitHub App is created, **Then** GitHub is asked for a private app with the callback `<site>/admin/auth/callback` and Contents: write, no webhook; the client id and secret are printed, never written.

## Requirements *(mandatory)*

- **FR-2301** Detected: the repository (git remote `origin`), the branch (`origin/HEAD`, else `main`), the site URL (`site:` in astro/vite/svelte config, else package.json `homepage`), the output folder (netlify.toml `publish`, else `build` for SvelteKit and `dist` otherwise), the content folder (`src/content` if it exists, else the root).
- **FR-2302** Organisation repositories create the app under the organisation.
- **FR-2303** `--yes`, `--no-install`, `--skip-github`, `--no-open`; `--repo`, `--branch`, `--site`, `--base`, `--content`, `--out`.

Tests: `features/cli-init.feature` (the GitHub step against the fake GitHub).
