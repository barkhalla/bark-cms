# Security

## Bark fails closed

A built server never falls back to local mode on its own. Without `GITHUB_REPO` (and without `BARK_LOCAL=1`), or with GitHub mode half set up, every request gets a 503 that lists what's missing, never the values. A forgotten variable can't leave `/admin` open to everyone.

## What protects the CMS

- Sign-in through a GitHub App: the token only reaches the repositories the app is installed on. The role is asked from GitHub on every request.
- Session in an encrypted cookie (AES-256-GCM), `HttpOnly`, `SameSite=Lax`, `Secure` on HTTPS, 8 hours, sent only to the CMS path, never to the public site.
- OAuth `state`; after sign-in Bark only redirects inside the CMS. If GitHub refuses the sign-in (for example a wrong client secret), the person sees a message on the sign-in page and the cause goes to the server log.
- SvelteKit's CSRF check refuses form posts from other sites.
- Every response carries a Content-Security-Policy (only the CMS's own scripts, images only from the CMS and from `avatars.githubusercontent.com` for people's GitHub pictures, `frame-ancestors 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin` and `X-Robots-Tag: noindex, nofollow`.
- Requests over 512 KB are refused with 413; forms with an image upload may be 4 MB + 64 KB. On a self-hosted Node server, also set `BODY_SIZE_LIMIT=5M`: adapter-node refuses bodies over 512 KB on its own.
- Uploaded images are checked by their bytes (PNG, JPEG, GIF, WebP, AVIF). SVG is refused, because it can carry scripts.
- Paths can't leave the content folder: slugs and collection folders refuse `..` and `/`.
- Two editors can't overwrite each other: saves carry the file's git SHA.

## What your site must do: sanitize HTML

Bark stores what editors write, and Markdown may contain HTML such as `<script>`. Bark never renders it as HTML, but your site does. Escape fields you print (like [`examples/site/build.mjs`](../examples/site/build.mjs) does), and run Markdown bodies through a sanitizer, for example `marked` + `sanitize-html`, DOMPurify, or `rehype-sanitize`. Editors are trusted people, but an editor account can be stolen.

## Reporting a vulnerability

Please don't open a public issue for a security problem. Use GitHub's private [security advisory form](https://github.com/barkhalla/bark-cms/security/advisories/new) instead.
