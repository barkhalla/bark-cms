# 048 · Bark's own website

A landing page for Bark, in `website/` of this repository: a SvelteKit 3 site built as static files and deployed on its own (Netlify or Vercel, with `website` as the base directory). Designs: Figma, "Pixel + Steam & Itch Assets", page "Bark", section "Bark website · landing page ideas (Dec 2026)".

## Decisions (2026-12-15)

- **Order of the page:** hero → three facts → "Your files, your repo" → the switch → the Soft half (feature cards, phones, hosts, the closing call, footer). The top half is Classic (Lora, black on white, rules); after the switch the page is Soft (warm greys, rounded cards).
- **Hero:** a 12-second loop recorded on the demo (Journal list → open "Recording 'Slow Water' in one take" → change the summary → Save → Saving… → Saved), with a pause button; phones get their own recording at 390 × 844 in a phone frame, and only the video shown is downloaded. It shows a different screen and entry from the switch, so the switch's starting screen is new when it arrives. With reduced motion the loop doesn't start by itself.
- **The setup command** is `npx github:barkhalla/bark-cms#vX.Y.Z init` (Manuel: as little friction as possible), not `npm i`: `bark init` writes the config, adds Bark to `package.json` and the build, and creates the GitHub App.
- **The switch, option B (Manuel):** the stage stays in place while the page scrolls past it. It starts on the real Classic + Sidebar editor, which thins out to its lines and fields; the sidebar line splits into the three Panes lines, the title and the fields slide to where Soft + Panes has them, the details fields fold away downward, lines turn warm grey and corners round off, the columns fill, and the real Soft + Panes screenshot takes over. Positions are measured on the two demos at 1440 × 900. On narrow screens the same change plays as a short clip (`switch.mp4`, recorded from the page itself); with reduced motion the clip is there but doesn't start by itself, and the hero loop doesn't either. Without JavaScript both screens are shown side by side.
- **The version label is always current:** the header chip, the setup command, the release card and the footer show the latest release. The build reads GitHub's `releases/latest`; if GitHub doesn't answer, it uses `package.json`'s version, so the label is never empty. In the browser the page asks GitHub again (kept for an hour) and shows a newer tag if there is one.
- **Installs stay small:** `.gitattributes` marks `website/` `export-ignore`, so the GitHub archive that `npm i github:barkhalla/bark-cms#…` downloads doesn't contain the website's pictures and videos. Netlify and Vercel clone the repository, so they still see the folder.
- **Address:** `https://bark.barkhallastudios.com` (Manuel, 2026-12-15): the canonical link, `og:url` and the 1200 × 630 preview image (`og.png`: the headline beside the Journal list) use it; the README links to it.
- **Spacing:** one gap between sections, 160 px on desktop, 120 on tablets, 80 on phones (`--gap`).
- **The cards on phones** are a row you swipe, with previous/next buttons and dots that move it too, for everyone who can't swipe.
- Light only for now; a dark version needs dark recordings of the hero and the switch.

## Requirements

- FR-4801 The repository archive (what installs from GitHub download) has no `website/` folder; the archive still has everything `package.json` `files` lists.
- FR-4802 The version shown is the latest release's tag, with its date and link, when GitHub answers.
- FR-4803 When GitHub doesn't answer, or answers with something that isn't a release, the version is `package.json`'s, with a `v` in front and no date.
- FR-4804 The browser only replaces the version with a newer one, never an older one.

## Tests

`features/website.feature` (@F048): the archive without `website/` (FR-4801), and the release label from GitHub, from `package.json`, and the newer-only rule (FR-4802–4804). The page's look is checked against the Figma designs with screenshots at 1440, 834 and 390 px.
