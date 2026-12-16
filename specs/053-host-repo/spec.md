# 053 · The repository from the host

Issue #71. Someone who deploys the starter (#70) with a button doesn't know their new repository's name when the host asks for variables, and shouldn't have to type it. Netlify, Vercel and AWS Amplify all tell the build which repository it came from.

| Host | Repository | Branch, production builds only |
|---|---|---|
| Netlify | `REPOSITORY_URL` (`https://github.com/owner/name`) | `BRANCH` when `CONTEXT=production` |
| Vercel | `VERCEL_GIT_REPO_OWNER` + `VERCEL_GIT_REPO_SLUG` when `VERCEL_GIT_PROVIDER=github` | `VERCEL_GIT_COMMIT_REF` when `VERCEL_ENV=production` |
| AWS Amplify | `AWS_CLONE_URL` | (none: Amplify has no production marker) |

## Decisions (2026-12-16)

- **Read during the build, written into it.** These variables exist while the host builds, not all of them while the CMS runs. The repository, branch and content folder aren't secrets, so `bark build` (through the Vite build) writes them into the CMS.
- **An explicit `GITHUB_REPO` wins, and turns the host's values off as a whole**: a site that already sets it works exactly as before, `GITHUB_BRANCH` and `GITHUB_CONTENT_DIR` included. Each of `GITHUB_BRANCH` and `GITHUB_CONTENT_DIR` also wins over the host's value on its own.
- **The production branch only** (issue #71): a deploy preview or a branch deploy must not start editing its own branch without anyone asking, so outside production the branch stays `main` unless `GITHUB_BRANCH` says otherwise.
- **The content folder** comes from `bark build --content`, relative to the repository's top folder when the build has the Git checkout, else to the project folder.
- **Local mode still never turns on by itself** (feature 011). With a repository and no GitHub App, the CMS shows the first-run screen (054), not the content.
- **GitHub only**: a GitLab or Bitbucket repository is ignored, and the 503 says `GITHUB_REPO` is missing as before.

## Requirements

- FR-5301 Without `GITHUB_REPO`, a build on Netlify, Vercel or Amplify takes the repository from the host's variables in the table above.
- FR-5302 The branch comes from the host only for a production build; otherwise `main`.
- FR-5303 `GITHUB_REPO` set at run time turns all of this off; `GITHUB_BRANCH` and `GITHUB_CONTENT_DIR` each win over the host's value.
- FR-5304 `bark build --content <dir>` gives the content folder, relative to the repository.
- FR-5305 A repository that isn't on github.com is not taken.

## Tests

`features/host-repo.feature` (@F053: each host's variables, previews keep `main`, explicit settings win, non-GitHub repositories ignored) and `features/cli-hosts.feature` (@F053: a Vercel build without `GITHUB_REPO` carries the repository into the CMS).
