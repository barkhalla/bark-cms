# Quickstart: Content Collections

```bash
npm install
npm run dev                    # http://localhost:5173, edits ./site
HUGIN_ROOT=../my-blog npm run dev   # point it at any folder with a hugin.config.yml

npm run test:acceptance        # all Cucumber scenarios except @ui (fast)
npm run test:ui                # builds the app and runs the @ui scenarios in Chrome
npm run check                  # svelte-check / TypeScript
```

Verify manually: open "Blog posts", create "Über Hamburg", check `site/posts/ueber-hamburg.md` and `git diff`.
