# Example site using Bark

This folder plays the role of **another project** (for example the Barkhalla website), the way it would look in its own repository.

```
src/content/          the data: bark.config.yml + Markdown (Bark edits these)
build.mjs             the site: reads src/content, writes dist/index.html (knows nothing about Bark)
package.json          "bark-cms" as a dev dependency + the bark commands
```

```bash
npm install
npm run cms      # edit src/content locally at http://localhost:5173
npm run check    # validate the content (put this in CI)
npm run build    # dist/ = the site, dist/admin = the CMS
```

In a real project, replace `"bark-cms": "file:../.."` with a pinned version:

```json
"bark-cms": "github:barkhalla/bark-cms#v0.2.1"
```

On Netlify, also set the GitHub variables from Bark's docs/deploying.md (`GITHUB_REPO`, `GITHUB_CONTENT_DIR=src/content`, …) so the hosted CMS edits this repository.
