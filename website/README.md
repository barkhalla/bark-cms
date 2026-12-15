# Bark's website

The landing page for Bark at https://bark.barkhallastudios.com (spec [048](../specs/048-website/spec.md)): SvelteKit 3, prerendered to plain files in `build/`.

```sh
cd website
npm install
npm run dev      # http://localhost:5173
npm run build    # writes build/
```

## Deploying

The site lives at `bark.barkhallastudios.com`: add that domain to the project, and a CNAME record from `bark` to the host's address. The canonical link and the social preview image (`static/og.png`, 1200 × 630) name this address; change them in `src/routes/+page.svelte` if it moves.

Create a Netlify or Vercel project from this repository and set **Base directory** (Netlify) or **Root Directory** (Vercel) to `website`. `netlify.toml` and `vercel.json` in this folder do the rest, and skip builds when nothing in `website/` changed.

Optional: a `GITHUB_TOKEN` environment variable (any read-only token) lifts GitHub's rate limit for the build's release lookup. Without it the build still works.

## The version label

Every label with `data-version` shows the latest release. The build asks GitHub's `releases/latest` and falls back to the `version` in Bark's `package.json`; in the browser the page asks again (kept for an hour) and only ever shows a newer tag. A new release therefore needs no rebuild.

## Pictures and clips

`static/media/` holds screenshots and clips of the demo sites at 1440 × 900 (phones at 390 × 844), with the demo banner hidden:

- `hero.mp4` (desktop and tablets) and `hero-phone.mp4` (phones, recorded at 390 × 844 with a fingertip instead of a cursor): 12 s, the Classic demo: open "Recording 'Slow Water' in one take", change the summary, Save.
- `switch.mp4`: the scroll switch from Classic + Sidebar to Soft + Panes, recorded from this page, for phones and reduced motion.
- `classic-entry.webp` / `soft-entry.webp`: the switch's first and last screen. If you retake them, the positions in `src/lib/Switch.svelte` were measured on these screens.

This folder is left out of the archive that installs from GitHub download (`.gitattributes`), so Bark's installs don't carry these files.
