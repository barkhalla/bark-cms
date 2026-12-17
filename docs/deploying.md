# Deploying

## How Bark fits into a project

```
┌─────────────────┐   writes files     ┌──────────────────────────┐   reads files    ┌──────────────────┐
│ Bark (a package)│ ──(git commits)──▶ │ your project's repo      │ ◀──(at build)─── │ your project's   │
│                 │                    │  src/content/            │                  │ site / game      │
│ forms, sign-in, │                    │   bark.config.yml        │                  │ (knows nothing   │
│ Settings        │                    │   posts/*.md             │                  │  about Bark)     │
└─────────────────┘                    └──────────────────────────┘                  └──────────────────┘
```

Your site reads Markdown files at build time and never imports Bark. Bark writes those files, either on disk (`bark dev`) or as commits through the GitHub API (deployed).

## The quick way: `bark init`

In the root of your site:

```bash
npx github:barkhalla/bark-cms#v0.5.0 init
```

It asks a few questions (the answers it found are in brackets), then:

1. writes a starter `bark.config.yml` from your content: a collection per folder of Markdown files, and single pages for JSON or YAML files in folders like `content`, `data` or `i18n`. An existing config is kept.
2. adds Bark to `package.json`: the dependency, pinned to the release init ran from (`github:barkhalla/bark-cms#v0.5.0` above), `npm run cms` to edit locally, and `bark build` after your site's build. A Bark dependency that is already there is kept as it is; if it has no release tag, init says how to pin one.
3. creates the GitHub App: your browser opens GitHub with the form filled in, you click **Create GitHub App**, then install it on the repository.
4. hands over the environment variables: set in Netlify if the Netlify CLI is linked to the site, otherwise printed once for you to paste into your host. Secrets are never written to a file.

It finds the host from `netlify.toml`, `vercel.json` or `amplify.yml`, or asks; `--host netlify|vercel|amplify|node` says it outright. On Amplify it also writes an `amplify.yml` that publishes `.amplify-hosting`.

Then commit, push, and give editors access to the repository. The rest of this page is what `bark init` does for you, step by step.

## The `bark` command

```bash
npm i -D github:barkhalla/bark-cms#v0.5.0

npx bark dev   --content src/content [--port 5173]                    # edit locally, no sign-in
npx bark check --content src/content                                  # validate content (CI)
npx bark init                                                         # set Bark up in this project
npx bark build --base /admin --out dist/admin [--adapter netlify|node] [--content src/content]
npx bark build --base /admin [--adapter vercel|amplify] [--static dist] [--content src/content]
```

`bark build` adds the CMS to your site's build, so the project's build becomes:

```json
"build": "<your site's build> && bark build --base /admin --out dist/admin --content src/content"
```

Run the site's build first, so it can't clean away the CMS. On Netlify, `bark build` writes the static files to `dist/admin` and a function `bark-render.mjs` that only answers `/admin` and `/admin/*`, so `site.com/` stays your site. On Vercel and Amplify it writes into the folder the host deploys (below), so `--out` isn't needed. `--adapter` defaults to the host the build runs on (`NETLIFY`, `VERCEL` or Amplify's `AWS_APP_ID` is set), otherwise `node`. `--content` lets the build read Settings → Publishing (live reload).

`--base` can be any path (`/studio`, `/cms`): every link, form, redirect, cookie and the GitHub callback follow it.

[`examples/site`](../examples/site) is a complete example: `build.mjs` reads `src/content` with 30 lines of code and no Bark import, then `bark build` adds the CMS.

## Local mode and GitHub mode

| | Local mode | GitHub mode |
|---|---|---|
| When | `bark dev`, or a built server with `BARK_LOCAL=1` | `GITHUB_REPO=owner/name` is set, or the host built the site from a GitHub repository |
| Content | files on disk | files in the GitHub repo, read and written through the GitHub API |
| Sign-in | none, you're Admin | "Sign in with GitHub" |
| Who can do what | everything | **Write** → Editor (entries, Media) · **Maintain/Admin** → Admin (+ Settings) · less → no access |
| A save is | a file write | a commit by the signed-in person |

The role is checked with GitHub on **every request**: if you remove someone from the repo, their next click is refused. Two people saving the same entry can't overwrite each other, because every form carries the file's version (its git blob SHA).

A built server never falls back to local mode on its own. Without a repository (and without `BARK_LOCAL=1`), every request gets a 503 that names what's missing.

**The repository from the host.** On Netlify, Vercel and AWS Amplify, `bark build` reads which GitHub repository the site is built from, so `GITHUB_REPO` can be left out. The branch is taken too, but only from a production build: deploy previews edit `main` unless `GITHUB_BRANCH` says otherwise. `bark build --content src/content` gives the content folder. A `GITHUB_REPO` you set turns all of this off; `GITHUB_BRANCH` and `GITHUB_CONTENT_DIR` each win on their own.

## The first-run screen

A deployed Bark that knows its repository but has none of `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` and `SESSION_SECRET` shows **Bark isn't connected to GitHub yet** at its address, with one button, **Create the GitHub App**:

1. GitHub opens with the app's form filled in for this site. Check it and click **Create GitHub App**.
2. Back in Bark, the screen shows `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` and a new `SESSION_SECRET`, each with a copy button and marked as secret or not. Set the three in the host's environment variables.
3. Press **Install the app on GitHub** on the same screen, choose **Only select repositories** and pick the site's repository. Without this nobody can sign in, not even the owner.
4. Deploy again. The screen is gone, and **Sign in with GitHub** is there instead.

The values are shown once; Bark keeps nothing from this. If the tab is closed before they're copied, delete the app in your GitHub settings (Developer settings → GitHub Apps) and start again. Anyone who opens the screen first can create an app, but it's theirs and does nothing until its values are in your host. With only some of the three set, Bark answers with the 503 that names what's missing, as before.

If the app was never installed on the repository, the sign-in page says so and links to installing it, instead of "You don't have access". The repository's owner is told for certain; anyone else is told it's one of two reasons, the missing app or missing Write access, because GitHub shows them the same in both cases.

## GitHub sign-in on any host

The first-run screen above does steps 1 and 2 for you. By hand, the steps are the same on Netlify, Vercel, Amplify and your own server; only where you paste the variables changes.

1. **Create a GitHub App** (GitHub → Settings → Developer settings → GitHub Apps → New):
   - Callback URL: `https://YOUR-SITE/admin/auth/callback` (your site's address, your `--base`, then `/auth/callback`)
   - Webhook: untick "Active"
   - Where can this GitHub App be installed: **Any account**. GitHub only lets the owner sign in with an app that is "Only on this account"; every other editor gets a 404 from GitHub. Public gives no one anything on your repos: the app only reaches the repos you install it on, and Bark checks each person's access there.
   - Repository permissions: **Contents: Read and write** (Metadata: Read-only is added automatically)
   - Create it, then **generate a client secret**. Note the **Client ID**. Bark doesn't need the private key.
   An app made before Bark 0.3.9 is private: open it → Advanced → **Make public**.
2. **Install the app** on the content repository only (the app's page → Install App → Only select repositories).
3. **Set environment variables** on your host (Netlify: Site configuration → Environment variables; Vercel: Settings → Environment Variables; Amplify: Hosting → Environment variables). Mark the two secrets as secret:

   | Variable | Value |
   |---|---|
   | `GITHUB_REPO` | `owner/name` of the content repo (not needed on Netlify, Vercel and Amplify, see above) |
   | `GITHUB_BRANCH` | branch to edit, default `main` (or the host's production branch) |
   | `GITHUB_CONTENT_DIR` | folder with `bark.config.yml` inside that repo, e.g. `src/content` (default: repo root) |
   | `GITHUB_CLIENT_ID` | from step 1 |
   | `GITHUB_CLIENT_SECRET` | from step 1 (secret) |
   | `SESSION_SECRET` | at least 32 characters, e.g. `openssl rand -base64 32` (secret) |
   | `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | only with a file storage bucket (`storage:` in the configuration): the bucket's API token, read and write (the secret one is secret). `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` work too. |

4. **Give people access** by adding them to the content repo on GitHub: **Write** for editors, **Maintain** for admins.

If the public site is built from the content repo, every save in Bark is a commit, so the host rebuilds the site automatically.

**Updates.** Admins see which Bark the site runs next to their name. When a newer release is out, an **Update available** button says how to update: change `bark-cms` in the site's `package.json` to the new tag, for example `github:barkhalla/bark-cms#v0.5.0`, and deploy. Bark asks GitHub for its latest release at most every few hours; if GitHub can't be reached, nothing shows. To turn the check off, set `BARK_RELEASES_URL` to `off`.

**Who is editing.** When someone opens an entry, the others see their avatar on it and get it read-only, with "Edit anyway". It is a hint, not a lock: a refused save is still what stops two people from overwriting each other. Where Bark keeps it:

- **Netlify**: [Netlify Blobs](https://docs.netlify.com/build/data-and-storage/netlify-blobs/), store `bark-presence`. On for every site, no setup.
- **Vercel**: a [Vercel Blob](https://vercel.com/docs/vercel-blob) store, if one is connected (see [Vercel](#vercel)), under `bark/presence/`. Otherwise, like Amplify:
- **Amplify**, or Vercel without a Blob store: the site's file storage bucket (`storage:` in the configuration, and its keys), under `.bark/presence/`. Each record is encrypted with a key made from `SESSION_SECRET` and named by a keyed hash, so someone who can read the bucket sees neither who is editing nor which entry. Without a bucket, each running copy of Bark only knows its own visitors, and the warning may not show.
- **A Node server**: its memory (below).

**Before going live**, walk through the checklist in [`specs/011-production-hardening/quickstart.md`](../specs/011-production-hardening/quickstart.md) against the real GitHub and your host.

## Storage: Blobs and buckets

Bark uses two kinds of storage, for different things. Don't mix them up:

| | What's in it | Netlify | Vercel | Amplify | A Node server |
|---|---|---|---|---|---|
| **Small notes** | who is editing, and the [demo](configuration.md#a-demo-anyone-can-try)'s visitors | Netlify Blobs: built in, nothing to do | a Vercel Blob store: connect one (below) | the file bucket, if there is one | memory |
| **Your files** | songs, videos and other big uploads (`storage:` in the configuration) | an S3 bucket, e.g. Cloudflare R2, only if you want one | the same | the same | the same |

- **Small notes** need storage that every copy of Bark's server shares. Netlify has it built in. On Vercel, create a **Blob** store under Storage, make it **Private**, tick "Add a read-write token env var", and connect it to the project; Vercel adds `BLOB_READ_WRITE_TOKEN` and Bark uses it on the next deploy. Without shared storage, each copy of the server only knows its own visitors: the "is editing" warning may not show, and a demo visitor's changes come and go.
- **Your files** are optional. Pictures go into the repository with the entry and need no bucket. A bucket is for files too big for git, and the browser uploads them to it directly. See [Big files in a bucket](configuration.md#big-files-in-a-bucket). It needs `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` on the host, and the bucket's CORS rules must allow the site's address.

## Netlify

```json
"build": "<your site's build> && bark build --base /admin --out dist/admin --content src/content"
```

`--out` is your publish folder plus the base path. If Netlify keeps serving an older Bark after you update it, use **Trigger deploy → Clear cache and deploy site** once.

## Vercel

```json
"build": "<your site's build> && bark build --base /admin --static dist --content src/content"
```

Bark writes Vercel's [Build Output API](https://vercel.com/docs/build-output-api/v3) folder, `.vercel/output`: one function, `__bark`, for `/admin` and `/admin/*`, and its files under `static/admin`.

- **A static site** (Astro, Vite, Eleventy…): Bark copies the site's built files (`--static`, by default `dist`, `build` or `public`) into `.vercel/output/static`, with the site's `404.html` for missing pages. Vercel deploys that folder as it is, so the project's Output Directory setting no longer applies.
- **A site with its own Vercel output** (SvelteKit, Astro or Nuxt with their Vercel adapter): Bark adds itself to it, and its route comes right after Vercel's files and before the site's own routes, so the site's catch-all never takes `/admin`.

**Connect a Blob store.** In the Vercel project: Storage → Create → **Blob**, access **Private**, and tick "Add a read-write token env var" when connecting it to the project. Vercel adds `BLOB_READ_WRITE_TOKEN`, and Bark keeps who is editing and the [demo](configuration.md#a-demo-anyone-can-try)'s visitors there, under `bark/`. Without it Vercel's copies of the server can't share them: the warning may not show, and a demo visitor's changes come and go. The free plan is plenty.

Vercel refuses requests over 4.5 MB, so an image upload close to that size fails there. Turn on photo resizing (`transform:` in the configuration) or send big files to the bucket, which the browser uploads to directly.

## AWS Amplify

```json
"build": "<your site's build> && bark build --base /admin --static dist --content src/content"
```

With `amplify.yml` publishing `.amplify-hosting` (`bark init --host amplify` writes it):

```yaml
artifacts:
  baseDirectory: .amplify-hosting
  files:
    - '**/*'
```

Bark writes Amplify's deploy manifest: the site's files and Bark's under `static/`, and Bark's Node server as the app's compute, which answers `/admin` and `/admin/*`. Amplify's server doesn't see the app's environment variables while it runs, so `bark build` copies Bark's own variables (and only those) next to the server, never into the public files.

Amplify runs one server per app. If your site already renders on Amplify (its own SSR), Bark stops and says so: give the CMS its own Amplify app, built with `--base /`, on its own address (`cms.example.com`).

## A Node server

`bark build --adapter node --out cms-server --base /studio` writes a plain Node server: start it with `node cms-server`. Set the same environment variables as above, and also `BODY_SIZE_LIMIT=5M`, because adapter-node refuses bodies over 512 KB on its own and image uploads may be 4 MB.

Docker, Fly, Render, Railway and a VPS all run this server. On a Node server, who is editing is kept in the server's memory. That works for one server process; behind several processes each one only knows its own visitors, and people may edit the same entry without a warning (saves are still checked).

## Versions

Bark follows semver for the file format: `bark.config.yml` plus the Markdown files ([the contract](../specs/001-content-collections/contracts/bark-config.md)). While it's **0.x**:

- `0.1.x` patch releases: fixes and UI changes; content stays compatible. Sites can update freely.
- `0.2.0`, `0.3.0` …: may change the file format. Read the release notes before updating a site.
- `1.0.0`: the format is declared stable. From then on only a major release may break sites.

Pin a version with a [release](https://github.com/barkhalla/bark-cms/releases) tag, e.g. `github:barkhalla/bark-cms#v0.5.0`. Releasing: the version in `package.json` goes up in the pull request (Bark compares it with the latest tag), and once that is merged, a GitHub release named after the tag (`v0.5.0`) is made on the merged commit.
