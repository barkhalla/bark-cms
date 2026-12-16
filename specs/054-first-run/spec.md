# 054 · The first-run screen

Issue #72. A freshly deployed Bark without its GitHub App answered every request with a 503 naming what was missing. That's right for a site that broke, and a dead end for someone who just pressed a deploy button. `bark init` already creates the GitHub App through GitHub's manifest flow from a terminal; the same flow now starts from the browser.

## Decisions (2026-12-16)

- **When it shows**: the repository is known (`GITHUB_REPO`, or the host's, 053) and none of `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` and `SESSION_SECRET` is set. Every page of the CMS then leads to the first-run screen. With some of them set and others not, the 503 names what's missing, as before: that's a broken setup, not a new one.
- **Anyone may open it** (Manuel, 2026-12-16): no setup password. The app belongs to whoever creates it on GitHub, Bark stores nothing from the flow, and nothing changes until the site's owner sets the values in the host. A stranger going through it only makes an app on their own GitHub account.
- **One flow, not two**: the manifest is the one `bark init` uses (`src/lib/github-app.js`): a public app (0.3.9: other editors can sign in), contents read and write, the callback at the site's `…/auth/callback`, no active webhook. Its name is `Bark <owner> <name>`, cut to GitHub's 34 characters, so two copies of the starter don't ask for the same name.
- **No JavaScript needed**: the button is a plain form post to GitHub (the organization's page when the owner is one). The copy buttons are the only enhancement.
- **Shown once, never stored**: back from GitHub, Bark exchanges the code and shows `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` and a newly generated `SESSION_SECRET`, with what to do next: install the app on the repository, set the three variables in the host, redeploy. The private key GitHub sends is not shown. The page isn't cached. If the tab is closed, the way back is to delete the unused app on GitHub and start again, and the screen says so when a code can't be exchanged.
- **Setting the variables for the person** through the hosts' APIs is left out: it would need a token of theirs.

## Requirements

- FR-5401 With a repository and none of the three values, every CMS page leads to the first-run screen; with only some of them, the 503 as before.
- FR-5402 The screen names the repository and has one button, **Create the GitHub App**, a form that posts the manifest to GitHub with a state that Bark keeps in a cookie.
- FR-5403 The manifest is shared with `bark init`.
- FR-5404 GitHub's answer with a different or missing state is refused; one whose code can't be exchanged says to delete the unused app and start again.
- FR-5405 After the exchange the screen shows the three values with copy buttons, the link to install the app on the repository, and the next steps; never the private key; `Cache-Control: no-store`.
- FR-5406 Once the values are set, the screen isn't there anymore.
- FR-5407 In English, German and Spanish, like the rest of Bark.

## Tests

`features/first-run.feature` (@F054 @ui: the screen instead of the 503, the button posting the manifest, the values after GitHub's answer, a wrong state refused, a half setup still naming what's missing, the screen gone once set up).
