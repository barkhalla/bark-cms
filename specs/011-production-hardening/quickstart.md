# Before going live: test against the real GitHub and Netlify

The automated scenarios run against a fake GitHub. Do this once by hand before the first real deploy, and again after changing sign-in or hosting. Takes about 30 minutes.

## Setup

- [ ] A **test content repo** (private), e.g. `barkhalla/bark-test-content`, with a `bark.config.yml` and a few entries.
- [ ] A **GitHub App** for the test site (docs/deploying.md, "Netlify with GitHub sign-in"), installed **only** on that repo.
- [ ] Three GitHub accounts: you (Admin), one with **Write** (Editor), one with **Read** (no access). A second account of yours or a colleague's is enough.
- [ ] A Netlify site with the CMS at `/admin` and the variables set. `SESSION_SECRET` from `openssl rand -base64 32`.

## Fail closed

- [ ] Remove `GITHUB_REPO` in Netlify, redeploy, open `/admin` → 503 "GITHUB_REPO is not set". Put it back.
- [ ] Set `SESSION_SECRET` to `short`, redeploy → 503 naming `SESSION_SECRET`, the value isn't shown. Put it back.

## Sign-in and roles

- [ ] Open `/admin` signed out → sign-in page. Sign in → GitHub asks to authorize the app → back in Bark, on the page you wanted.
- [ ] As **Admin**: Settings is visible; add a field, rename it, remove it with the dialog. Each change is one commit in the repo, authored by you.
- [ ] As **Editor**: no Settings link; `/admin/settings` shows 403. Create, edit and delete an entry → commits by the editor's account.
- [ ] As **Read**: signing in ends on "no access".
- [ ] Remove the Editor from the repo while they are signed in → their next click goes to sign-in.
- [ ] Sign out → `/admin` asks to sign in again. The `bark_session` cookie is gone (DevTools → Application → Cookies), and it was never sent to `/` (path `/admin`).

## Conflicts

- [ ] Open the same entry in two browsers, save in one, then the other → the second gets the conflict message, nothing is lost.
- [ ] Edit a file directly on GitHub while it's open in Bark, then save in Bark → conflict message.

## Browser protection

- [ ] DevTools → Network → any `/admin` page: response headers include `content-security-policy` (with `frame-ancestors 'none'`), `x-frame-options: DENY`, `x-robots-tag: noindex, nofollow`.
- [ ] DevTools → Console on Settings with JavaScript on: no CSP errors; the collection menu and the remove dialog work.
- [ ] An `<iframe src="https://YOUR-SITE/admin">` on another page stays empty.

## The public site

- [ ] Put `<script>alert(1)</script>` in an entry body as Editor, let the site rebuild → the site shows the text or drops it, no alert. If an alert appears, the site needs a sanitizer (docs/security.md).
- [ ] `https://YOUR-SITE/` is your site, untouched; only `/admin` is Bark.
