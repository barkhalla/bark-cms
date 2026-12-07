# Example site using Hugin

This folder plays the role of **another project** (for example the Barkhalla website), the way it would look in its own repository.

```
src/content/          the data: hugin.config.yml + Markdown (Hugin edits these)
build.mjs             the site: reads src/content, writes dist/index.html (knows nothing about Hugin)
package.json          "hugin-cms" as a dev dependency + the hugin commands
```

```bash
npm install
npm run cms      # edit src/content locally at http://localhost:5173
npm run check    # validate the content (put this in CI)
npm run build    # dist/ = the site, dist/admin = the CMS
```

In a real project, replace `"hugin-cms": "file:../.."` with a pinned version:

```json
"hugin-cms": "github:manuelsanchez2/hugin-cms#v1.0.0"
```

On Netlify, also set the GitHub variables from Hugin's README (`GITHUB_REPO`, `GITHUB_CONTENT_DIR=src/content`, …) so the hosted CMS edits this repository.
