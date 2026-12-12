# Feature Specification: Bark on Vercel and AWS Amplify

**Feature Branch**: `feat/hosts`

**Created**: 2026-12-12

**Status**: Built, to prove on Vercel · **0.4.0**

**Input**: Manuel: the next minor makes Bark work on Vercel, AWS and others. Chosen: Vercel and AWS Amplify Hosting; "who is editing" in the media bucket; proven on a new site on Vercel.

## Today

- `bark build --adapter netlify` adds a Netlify function limited to the CMS path to the site's own Netlify build. `--adapter node` gives a Node server for any machine (Docker, Fly, Render, Railway, a VPS).
- Everything Bark needs at run time comes from environment variables (GitHub, sessions, the bucket), except **who is editing**: Netlify Blobs on Netlify, memory elsewhere. Memory only works when one process answers every request.

## Decisions

### One build command, four targets

- `bark build --adapter netlify | vercel | amplify | node`. Without `--adapter`, Bark picks the host it is building on: `NETLIFY` → netlify, `VERCEL` → vercel, `AWS_APP_ID` (Amplify's build) → amplify, else node.
- As on Netlify, **Bark joins the site's own deploy** under its path (`/admin`), and the site keeps every other URL, its 404 page included.
- `--out` keeps its meaning where the host serves a folder (netlify, node). On Vercel and Amplify the output goes where the host reads it (below), and `--out` is not needed.

### Vercel

- Bark is built with SvelteKit's Vercel adapter and bundled like the Netlify function, so the site's own packages never mix with Bark's.
- It is written into the Build Output API folder, `.vercel/output`:
  - Bark's function as `functions/<base>/bark.func` (Node 22), its static files under `static/<base>/`.
  - In `config.json`, a route for `/<base>` and `/<base>/(.*)` to Bark's function, **before** everything else, so a framework's catch-all never takes the CMS's URLs.
- **Merging:** if the site's build already wrote `.vercel/output` (SvelteKit, Astro, Nuxt… with their Vercel adapter), Bark adds itself to it. If not (a static site), Bark writes the whole folder: the site's files (`--static`, else `dist`, `build` or `public`) as `static/`, plus Bark. Vercel then serves both.
- The site's build script stays one line: `<site build> && bark build --base /admin --static dist`.
- A static site's `404.html` answers missing pages, as the host would serve it.
- Vercel refuses request bodies over 4.5 MB: documented, with photo resizing and the bucket as the way round.

### AWS Amplify Hosting

- Amplify reads `.amplify-hosting/`: a `deploy-manifest.json`, `static/` and one compute resource, `compute/default/`, a Node server listening on `PORT` (3000).
- Bark builds its Node server into `compute/default/` (bundled, with its own `package.json` `"type": "module"`) and its static files into `static/<base>/`.
- Routes: `/<base>` and `/<base>/*` → compute; Bark's own files (`/<base>/_app/*`) → static; everything else → the site.
- **Merging:** a static site's files go into `static/` and its routes stay static. A site that already uses Amplify's compute (its own SSR) cannot have a second compute resource on Amplify: Bark says so and stops, and suggests a separate Amplify app for the CMS (`--base /` on its own domain).
- **Environment variables:** Amplify's compute does not get the app's variables at run time, so `bark build` writes the ones Bark needs (and only those) to `compute/default/bark-env.json`, never into `static/`. A small `index.js` loads them, sets `PORT` 3000 and `BODY_SIZE_LIMIT` 5M, and trusts the forwarded protocol and host unless `ORIGIN` is set. To confirm on a real Amplify app.

### Who is editing, without Netlify

- Order: Netlify Blobs on Netlify; **the media bucket** where the site has one (`storage:` in `bark.config.yml` and its keys); memory otherwise.
- A media bucket is often public, so the records are **sealed**: each one is encrypted with a key made from `SESSION_SECRET` (AES-GCM), and its name is a keyed hash of the collection and entry. Someone reading the bucket sees neither who is editing nor which entry.
- They live under `.bark/presence/` in the bucket and are tiny; an old one is ignored after two minutes, as today. No new account, no new variable.
- Without a bucket on Vercel or Amplify, presence works per instance only: the warning may not show, and saving still refuses to overwrite someone else's changes (FR-206). docs/deploying.md says so.

### `bark init`

- Asks where the site is hosted (Netlify, Vercel, Amplify, own server), or reads it from `netlify.toml` / `vercel.json` / `amplify.yml` / `.vercel`.
- Writes the matching build line, adds `.vercel` or `.amplify-hosting` to `.gitignore`, and lists the variables for that host's settings page. It sets them itself only on Netlify (its CLI), as today.

### Docs

- docs/deploying.md: GitHub sign-in for any host, then one section per host (Netlify, Vercel, AWS Amplify, Node) with its build line and limits.
- README: the hosts named, and the build line for Vercel and Amplify.

## Out of scope for 0.4.0

- Cloudflare (Workers/Pages), Lambda behind CloudFront, an official Docker image.
- Moving existing sites off Netlify.

## Proof

- Acceptance tests for each target's output folder: routes, function config, merging with an existing output, a static site, a base path and the root.
- Unit tests for sealed presence records against a fake S3 endpoint.
- A new test site deployed on Vercel (Manuel connects the Vercel project): sign in with GitHub, edit, save, upload to the bucket, and two browsers seeing each other.
- Amplify: the same on an Amplify app when one is available.
