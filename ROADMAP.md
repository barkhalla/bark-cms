# Bark CMS roadmap

What comes next, in order. Bark has no published release yet: **0.1.0 is the first one**, pushed to `barkhalla/bark-cms` and tagged `v0.1.0` once everything under "Before 0.1.0" works. Each item becomes a Spec Kit feature (`/speckit-specify` → clarify → plan → tasks → Cucumber red → green) when we start it. Items marked ✅ are built.

## Before 0.1.0

Already built: collections (001), schema editor (002), GitHub sign-in and roles (003), base path (004), `bark` CLI (005), collection menu (006), Settings layout and confirm dialog (007), `select` fields and shared lists (008), images in the repo (009), live reload for the site (012), phones and tablets (013), production hardening (011: fails closed, security headers, size limit).

### Redesign (decided 2026-12-08, before the remaining 0.1.0 checks)

The design is the canvas "Bark CMS — sidebar layouts" (claude.ai artifact). Four features, in this order:

- **014 · Sidebar and editor details** ✅ built: collections in a sidebar that scrolls, a filter, a folding menu on tablets and phones, the editor's details column and top-bar Save. Replaces 006's header menu. See `specs/014-sidebar/`.
- **015 · Themes and dark mode** ✅ built: Classic and Soft, each light and dark; Settings → Look: Theme and Appearance (match the computer / light / dark).
- **016 · Saving and loading states** ✅ built: nothing changed, unsaved, saving, saved, didn't save; a progress line and placeholder rows while pages load.
- **017 · Panes layout** ✅ built: collections, entries and the editor side by side; Settings → Look: Layout.

### 018 · Who is editing ✅ built

Decided 2026-12-11, before 0.1.0. Opening an entry someone else is editing shows their avatar and opens it read-only, with "Edit anyway"; the entries list shows who is editing what; a refused save says who saved in between and keeps what was typed. A hint, not a lock. Stored in Netlify Blobs on Netlify, in memory on a Node server. See `specs/018-editing-presence/`.

### 008 · `select` fields and shared lists ✅ built

See `specs/008-select-fields/`.

### 019 · Reference fields ✅ built

Decided 2026-12-11, before 0.1.0 (#23). `type: reference, collection: locations` points to entries of another collection: the editor picks by title, the file stores the slug; `multiple: true` stores a list. See `specs/019-reference-fields/`.

### 027 · Files in subfolders of the media folder ✅ built

Decided 2026-12-11: emotionalproducer keeps its uploads in `static/uploads/my-work/`, `solution/`… (made in Sveltia), and Bark showed them without previews and `bark check` called them missing. The media folder is now read with its subfolders: listed, previewed, served, accepted in fields, removable when unused. Uploads still go to the folder itself. See `specs/027-media-subfolders/`. Later: choosing the folder an upload goes to.

### 025 · Big files in a bucket (R2, S3) ✅ built

Decided 2026-12-11 for keenan-music-player, whose songs already live on Cloudflare R2. `storage:` names an S3-compatible bucket and `storage: bucket` sends a file field there; the browser uploads straight to it with a one-time link signed on the server, so the keys never reach the editors (Sveltia keeps the secret in each browser). Checked against the real R2 bucket. See `specs/025-bucket-uploads/`. Later: listing and choosing files already in the bucket.

### 026 · Labelled choices, colors, lists of plain values ✅ built

Decided 2026-12-11, comparing the two Keenan sites' Sveltia configs with Bark. Select options as `{ label, value }`, `type: color`, lists of plain values (`field:`), `min`/`max` items and `allow_add: false`. `bark init` writes lists of plain values instead of leaving them out. See `specs/026-field-gaps/`.

### 024 · Pages in several languages ✅ built

Decided 2026-12-11, after drawing it on the canvas (Sidebar, phone, dark). `i18n: { locales, default }` and `{locale}` in a single page's file make the files of every language one page: side by side when there is room, one language at a time otherwise, with what is missing marked and counted in the sidebar, **Copy from English**, **Only what's missing**, and `translate: false` for shared values. `bark init` sets it up when it finds `en.json` and `de.json`. See `specs/024-bilingual/`. Later: a folder per language for entries (`posts/{locale}/`), shown in the Panes board of the canvas.

### 023 · `bark init` ✅ built

Decided 2026-12-11, tried first on a client's Astro portfolio. One command writes a starter config from the content it finds, adds Bark to package.json, creates the GitHub App through GitHub's manifest flow, and hands over the environment variables (to Netlify when its CLI is linked). See `specs/023-bark-init/`.

### 022 · Content structures ✅ built

Decided 2026-12-11, before 0.1.0: what juanma-onse-portfolio uses in Sveltia CMS that Bark couldn't do. Single pages (`files:`, stored as JSON, YAML or Markdown), groups, repeating items with summaries, sections with an eye to hide them, numbers, file fields with an audio player, hints, defaults, and photos made smaller in the browser before upload. All of it works without JavaScript. See `specs/022-content-structures/`. Sections can also show two other pages pinned above and below them (`pinned: { first: hero, last: footer }`). Later: editing nested fields in Settings (they're written in the configuration for now).

### 009 · Media in the repo (small files) ✅ built

See `specs/009-media/`. `media: { folder, url }` is set explicitly (no default: SvelteKit serves `static/`, Vite and Astro `public/`). Limit 4 MB per image, because Netlify functions take 6 MB per request and the body arrives base64-encoded. Subfolders: 027. Non-image files: 022.

### `bark.config.yml` keeps the formatting of lines Settings didn't touch

Found on the test project: adding one field in Settings rewrote `[Steam, itch.io]` as `[ Steam, itch.io ]` elsewhere in the file. Nothing breaks, but it's noise in every diff, and the spec promises untouched lines stay as they are.

### Tagged ✅ v0.1.0, 2026-12-11

Checked against the real GitHub and Netlify on beat-heart-player.com/studio: a GitHub App sign-in, editing as a repo member, Bark's function next to a SvelteKit 2 site. Release: https://github.com/barkhalla/bark-cms/releases/tag/v0.1.0. Left for later: the test project switching to `github:barkhalla/bark-cms#v0.1.0`, and the formatting point above.

## 0.2.0 (done)

### 031 · Writing Markdown as formatted text

Decided 2026-12-11 for eldestape, whose long articles are rewritten in a branch so they don't read like AI. `markdown` fields get a ProseMirror editor: bold, quotes and headings shown as they look, toolbar, paste from Docs and Word, "Markdown" to see the source, the text box without JavaScript. Saving without changes gives the same bytes, and only edited blocks are written again, so diffs show just the sentences that changed. `[^n]` and `[TK: …]` survive and stand out. Gate: eldestape's 18 articles come back unchanged. See `specs/031-rich-text/`.

Done 2026-12-11: eldestape's 18 files, saved from the editor with and without JavaScript, come back byte for byte, and every text shows fully formatted. A sweep of 4,567 Markdown files (Bark's specs, the brain, every app and game, Unity's package docs) reads back byte for byte; an edited block only ever changes how it's written, never what it says.

## 0.5.6

### 032 · The date lines up in every row

In a list where some entries have badges and others don't, the date of a row without badges drifted towards the middle, because the row spread its parts evenly. Scenario 3 of `specs/032-list-badges/` already asked for the dates to line up. Now the date always sits right before the ⋯ menu, with or without badges or faces before it.

## 0.5.5

### 068 · Files and buttons in every item of a list

A colleague of Manuel's (2026-12-22), testing Floating Polaroids' chapters: a picture added to a question sometimes didn't stay, or showed up on another question. A file uploaded into any item of a list but the first was dropped while the save said it worked, and the buttons of a list inside an item (Floating Polaroids' "Add wrong answer") did nothing past the first item: both walked the path to the item wrongly since 022. After Save, a file field also kept showing the file picked on this device, so it looked saved, and after a move it showed on another item. Now uploads and buttons work in every item, and after a save file fields show what was saved. See `specs/068-list-item-files/`.

## 0.5.4

### 066 · Pictures in the text editor fit, with their caption under them

Manuel (2026-12-21), with eldestape's referendum article: a picture ran past the editor's edge on a narrow window, and its caption (the italic line right after it) sat beside it on a wide one. Pictures now fit the text box on their own line, and that italic line shows under them, smaller and muted, as the site shows it. The file doesn't change. See `specs/066-editor-images/`.

### 065 · Duplicate and delete from the list

Manuel (2026-12-21), with eldestape's 18 articles: duplicating one wasn't possible and deleting meant opening it first. Of three options mocked up on the real list (a ⋯ menu, actions always on the row, ticking rows) he chose the menu. Each row ends with ⋯: **Duplicate** opens the new-entry form with a copy, a draft, titled "… (copy)", its `slug` field with "-copy", saved only with Save; **Delete…** asks in the same dialog as Media's Remove…, deletes in every language, and the list then names the entry by its title. It works without JavaScript. See `specs/065-list-actions/`.

### 064 · The details column always stays

Manuel (2026-12-21), editing eldestape's long articles: with writing patterns the right column was taller than the window, so under 036's rule it scrolled away with the text. Now it always stays under the top bar, capped to the window, and a taller one scrolls on its own without moving the page. One column (narrow editors) is unchanged. See `specs/064-details-scroll/`.

## 0.5.3

### 063 · A preview for files in Media

Manuel (2026-12-18): the pictures on the Media page were small thumbnails, and clicking one did nothing. Of three options mocked up on the real page (a dialog, the row opening in place, a details pane), he chose the dialog. Clicking a file's thumbnail or path opens it large, with its path (Copy path), its size in pixels and bytes, the entries that use it, Open full size, and Remove… when nothing uses it. ‹ › and the arrow keys step through the files; Esc, × and Back close it, and the focus goes back to the file. The open file is in the address (`/media?file=…`), as Remove… is, so it works without JavaScript. On a phone it fills the screen. See `specs/063-media-preview/`.

## 0.5.2

### 061 · Rules lists (experimental)

A list whose items say when they apply ("when it rains, go inside"; opening hours with holiday exceptions) takes `look: rules` and `when: [fields]`: every row shows its conditions, a row the ones above always come before says it never applies, and a table shows which item applies in each case. `falls_through` names items the site may pass over. It changes what the editor sees, never the file; Bark doesn't run the rules. `bark check` notes rules that never apply, and Settings → Experimental → Rules lists names the lists that use it. Tried first on The Runic Edda's villager routines (2026-12-18). Later: "every item that applies", conditions that aren't choices, setting it in Settings. See `specs/061-rules-look/`.

### 062 · More writing patterns, and lists of three that show up

Manuel showed writing patterns to people (2026-12-18) and couldn't make "Three in a row" mark anything: it only took lists of single words, from three of them, and marked nothing in the 99 test texts. Lists of three now mean lists built the same way ("every page, every link and every image", "what…, where… or which…", single words), from two in a text. Sentences that announce the next one ("What happened is simple", "Here's how…") join Signpost. Two new patterns: **Punchline endings** (most paragraphs end on a short line) and **Even paragraphs** (six or more of the same shape). Settings says when a pattern needs more than one place. From a reviewer's list; left out: very short sentences, mirrored pairs and missing contractions (they marked careful posts), a personified joke and a closing callback (they need judgement, not counting). No AI service. See `specs/062-writing-rhythm/`.

## 0.5.1

### 060 · The install step can't be missed

From a real first setup (Manuel, 2026-12-17): the app was created and its values set, but it was never installed on the repository, and sign-in then said "You don't have access" to the person who runs the site. After the app is created, the three values now come first and installing the app is the one button, in a new tab; each value says whether it is secret, and Netlify's and Vercel's paths have a line each. When GitHub gives someone no role and the app isn't on the repository, the sign-in page says so and links to installing it: for certain to the repository's owner, as one of two reasons to anyone else. Released as 0.5.1 (Manuel, 2026-12-17). See `specs/060-install-step/`.

## 0.5.0

### 059 · Entries in several languages (#66)

A folder per language (`folder: posts/{locale}`) or the language in the file's name (`slug: "{{slug}}.{locale}"`), the same slug in every language, with the site's `i18n` block (Manuel, 2026-12-17). The list shows each entry once with a `DE missing` badge and the sidebar counts them (L1); an entry opens with tabs per language, every field missing named, and Copy from English (E2, as 024); Delete asks for one language or all of them (D1). Saving writes only the files that changed, and never an empty language. `bark check`, the media scan, renaming a field and moving the folder read every language. Released as 0.5.0 (Manuel, 2026-12-17). Left for later: one file with every language, a slug of its own per language, creating a new entry in another language first. See `specs/059-multilingual-entries/`.

### 057 · Alternative text and accessibility notes (#75, #76)

`alt: true | required` on image fields. The text has its own box under the file with a hint and a **Decorative** checkbox (X1), and the miniature uses it as its own text. Stored as `{ src, alt }`; `alt: ""` is decorative; old plain paths still read (Manuel, 2026-12-16; Figma: page Bark, section "Bark · alt text + accessibility notes"). `bark check` notes pictures without text, images in Markdown without alt, skipped heading levels, a second level-1 heading and links like "here"; `--strict` or `check: { accessibility: error }` makes them errors. Settings has an "Alternative text" select. Left for later: a text per language, a prompt in the Markdown editor's image dialog, a default text per file in Media, contrast pairs. See `specs/057-alt-text/`.

### 058 · Bark's own screens, accessible

An accessibility audit of Bark itself (axe over every screen in Classic and Soft, light and dark, phone and computer; keyboard walk-throughs; colours measured) found 21 problems, all fixed (Manuel, 2026-12-16): a title per page, Skip to content, a header landmark, headings in order; the phone menu takes the focus and the page behind is inert; dialogs, menus and the formatting toolbar give the focus back and move with the arrow keys; buttons are named by what they show and say their field; Soft fields get a `--field-border` of 3:1; placeholders use `--muted`; reduced motion stops the loops; the save status is one live region; filters say how many they show. Left for later: VoiceOver and NVDA by hand, forced colours. See `specs/058-own-accessibility/`.

## 0.4.9

### 055 · Character limits

`max_length`, `min_length` and `hard_limit` on string and text fields. The count on the label's line (C1); a warning by default, a limit with `hard_limit` (L3); an amber triangle for a warning and a red circle for a limit (I2) (Manuel, 2026-12-16; Figma: page Bark, section "Bark · character limits · proposals"). Settings has a Length group; the search preview uses the fields' limits; `bark check` reports them. Several fields to fix (option D): Save stays on, and pressing it lists the problems in a box above the form with the focus on it. Left for later: colouring the characters past the limit inside the box, and limits on Markdown fields. See `specs/055-character-limits/`.

## 0.4.8

### 054 · The first-run screen

Issue #72: a deployed Bark that knows its repository but has no GitHub App shows **Create the GitHub App** instead of a 503. GitHub's manifest flow runs from the browser (the same manifest as `bark init`), and Bark shows `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` and a new `SESSION_SECRET` once, with copy buttons, the install link and the next steps. No setup password (Manuel, 2026-12-16): the app belongs to whoever creates it and does nothing until the values are in the host. See `specs/054-first-run/`.

### 053 · The repository from the host

Issue #71: on Netlify, Vercel and AWS Amplify, `bark build` reads which GitHub repository the site is built from, so `GITHUB_REPO` can be left out. The branch only from production builds; the content folder from `--content`. An explicit `GITHUB_REPO` turns it off. See `specs/053-host-repo/`.

### The starter (#70) and deploy buttons (#73)

`barkhalla/bark-starter`: a small site with no framework (posts, authors, a home page from sections, pictures), pinned to this release, with Netlify and Vercel buttons that need no settings. The same site also exists as `bark-starter-astro` and `bark-starter-sveltekit`, with the same content and forms. Their pins move with each release, together with the example sites (Manuel, 2026-12-16).

## 0.4.7

### 052 · Front matter in TOML and JSON

Issue #77 (part): entries with TOML front matter between `+++` (as Hugo writes it) or a leading JSON object open in Bark and are saved back in their own format; saving without changes gives the same bytes, and comments, spacing and key order survive. New entries follow `frontmatter: yaml | toml | json` on the collection, else the format most of its entries have. TOML dates stay dates. Constitution 1.2.0 says so in principle I. Left for later: `---toml` fences, whole-file TOML entries, keeping comments when Settings renames a field. See `specs/052-toml-json-frontmatter/`.

### 051 · Labels in more than one language

Issue #68: `label`, `label_singular`, `hint`, option labels and badge texts can be one text per language, `{ en: Title, es: Título }`. An editor reads their interface language, then the content language (English when unset), then the first one written; `es-AR` finds `es`. Settings shows these labels read-only and keeps them. See `specs/051-label-languages/`.

### 050 · `bark init` pins its version

`npx github:barkhalla/bark-cms#v0.4.7 init` adds `github:barkhalla/bark-cms#v0.4.7` to the site, not an untagged dependency that follows `main`. A Bark dependency that's already there is kept. See `specs/050-init-pins-version/`.

### 049 · Writing patterns: openers only at the start

Stock openers and closers ("En resumen", "Hoy en día", "In summary", "Zusammenfassend"…) count only when they open a sentence or a line, so "encontrado en resumen de búsqueda" isn't marked. See `specs/049-writing-openers/`.

### 048 · Bark's website

`website/`: the landing page at bark.barkhallastudios.com, SvelteKit 3, static, with the version label read from the latest release. It's left out of the archive installs download. See `specs/048-website/`.

## 0.4.6

### 047 · The content language in Settings

Settings → Appearance → Content language picks the language the content is written in, from a list of 18 shown by their own names (العربية · ar) or as any code under "Another language…". English is the default: without `site.content_language`, fields get `lang="en" dir="ltr"` instead of `dir="auto"`. See `specs/047-content-language/`.

## 0.4.5

### 046 · Content written right to left

Issue #67, part 1: `site.content_language: ar` types titles, text boxes and the formatted editor right to left, with the right `lang` for spellcheck. In a page in several languages each column has its own `lang` and `dir`. Without a language, fields use `dir="auto"`. Entry titles in the list keep their punctuation on their own side. Writing patterns fall back to the content language. Part 2, Bark's own interface in Arabic (a translation and the CSS in logical properties), comes later. See `specs/046-rtl-content/`.

## 0.4.4

### 045 · Writing patterns (experimental)

Issue #80: `markdown` fields underline the phrases readers skim past («no es X, sino Y», "In today's world…", stacked connectors, lists of three…) in Spanish, English and German, each with a tip, a Writing patterns box with the counts, and Settings → Experimental → Writing patterns. It's marked experimental: the rules may change between patch releases, while `writing:` in the configuration stays. Calibrated 2026-12-15 on El Destape, manuelsanchezdev.com and unedited AI drafts: no set of rules told AI from human writing, so it's framed as patterns, not detection. The example sites' demos have it on, with a guide to try it. See `specs/045-writing-check/`.

## 0.4.3

### 042 · File names from titles in any alphabet

Issue #65: a Russian, Greek, Arabic or Japanese title became `untitled.md`. New entries keep the letters of any alphabet (`привет-гамбург.md`); Latin letters still lose their accents. See `specs/042-slugs/`.

### 043 · A collection's list order and the names of new files

Issue #79: `sort: { field: date, order: desc }` orders the entry list, and `slug: '{{year}}-{{month}}-{{day}}-{{slug}}'` names new files, in Decap's syntax. Both in Settings. See `specs/043-sort-and-names/`.

### 044 · A date and time field

Issue #78: `type: datetime`, with the browser's picker, stored as the editor sees it. See `specs/044-datetime/`.

## 0.4.2

### 041 · Vercel Blob

Found 2026-12-15: on Vercel a demo visitor's save came and went, because each copy of the function kept visitors in its own memory. With a private Vercel Blob store connected to the project, Bark keeps the demo's visitors and "who is editing" there, as it does with Netlify Blobs on Netlify. See `specs/041-vercel-blob/`.

## 0.4.1

### 040 · A demo anyone can try

Asked 2026-12-15 for the example sites: everybody should be able to see the CMS. With `site: { demo: true }` (Settings → Publishing), `/admin/auth/demo` and a **Try the demo** button let anyone in without signing in, as an admin of their own copy of the content as it was built. Changes stay with that visitor for a few hours (Netlify Blobs, or memory) and never reach the repository or the bucket. See `specs/040-demo/`.

## 0.4.0

### 039 · Vercel and AWS Amplify

Decided 2026-12-12: Bark runs where the site is hosted, not only on Netlify. `bark build` writes the folder each host deploys and adds the CMS to the site's own deploy under its path. On Vercel that folder is `.vercel/output` (Build Output API), with one function. On AWS Amplify it is `.amplify-hosting`, with Bark's Node server as the app's compute. It picks the host it builds on by itself, and `bark init` asks for the host, writes the build line and `amplify.yml`, and says where the variables go. Off Netlify, "who is editing" lives in the site's file storage bucket, encrypted with `SESSION_SECRET`, so a public bucket gives nothing away. Gate: a new site on Vercel signs in, edits, saves, uploads to the bucket, and two browsers see each other. See `specs/039-hosts/`.

## 0.3.9

### 023 · Other editors can sign in

Found 2026-12-12: a second editor on keenan-music-player got a 404 from GitHub when signing in, though he had write access. `bark init` made the GitHub App private ("Only on this account"), and GitHub lets only the owner sign in with a private app. New apps are public now, which grants nothing on the repos: the app reaches only the repos it is installed on, and Bark checks each person's access there. docs/deploying.md says how to make an existing app public.

## 0.3.8

### 038 · A private bucket

Asked 2026-12-12 for feely-piano: each pack's paid zip is uploaded from Bark, and buyers download it from a private Cloudflare bucket through the site. `storage: { private: true }` has no `public_url`; bucket fields store the object's key (`packs/lo-fi-chords.zip`), and the site makes the download link. The editor shows the file by name and loads nothing from the bucket. See `specs/038-private-bucket/`.

## 0.3.7

### 037 · Folders of JSON and YAML entries

Asked 2026-12-12 while adding Bark beside Sveltia on feely-piano, whose shop packs and bundles are folders of JSON files. A folder collection takes `extension: json | yml | yaml` (Sveltia's `format:` is read too); entries are `<slug>.json`, written like JSON pages, with markdown fields as keys. References, `bark check`, the Media page's "used by" and key renames in Settings read them. See `specs/037-json-folders/`.

## 0.3.6

### 036 · The details column needs less room to stay

Asked 2026-12-12: on El Destape's articles the column scrolled away in a normal laptop window. The page's 5rem of room at the end counted as space the column needed, so it only stayed in windows about 90 px taller than it. That room is inside the editor's grid now, and the column stays as long as it fits between the top bar and the bottom of the window.

## 0.3.5

### 036 · The details column stays in view

Asked 2026-12-12 on a long El Destape article. The column on the right (dates, categories, Draft, side groups, the file and Delete) stays under the top bar while the fields scroll, but only when all of it fits in the window; a taller column scrolls with the page as before, so Delete is never out of reach. Below the editor's two columns, in a page in two languages, and without JavaScript, nothing changes. See `specs/036-sticky-details/`.

## 0.3.4

### 035 · Audio rows, uploads in the field, section drawings, side groups

Asked 2026-12-12, chosen from proposals in Figma (Bark 0.3.4 · proposals). An audio file is one row with a play button, a waveform, its name and length. Image and file fields show their file with Replace…, a menu to upload, choose from a searchable Media list, type the path or remove, and take dropped files. Sections can be drawn by kind (`look`), and a group can sit in the details column (`side: true`) with a search preview and counters (`preview: search`). Without JavaScript, the fields stay as they were. Settings doesn't set `look`, `side` or `preview: search` yet. See `specs/035-media-sections-groups/`.

## 0.3.3

### 034 · The list remembers its filter, and saving keeps the place

Asked 2026-12-12 for eldestape's articles. The chosen filter stays chosen when coming back from an article, and the rows slide into place when it changes. Saving no longer scrolls back to the top. See `specs/034-list-memory/`.

## 0.3.2

### 033 · Short Markdown texts

Asked 2026-12-11 for Kseniia's portfolio, whose introduction and badge texts are typed as HTML. `inline: true` on a markdown field gives one paragraph of bold, italic and links. It also fixes markdown fields in JSON and YAML pages, which opened empty. See `specs/033-inline-markdown/`.

## 0.3.0

### 032 · Badges in the entry list

Asked 2026-12-11 for eldestape ("show something when borrador or when live") and tre-assets ("Needs fix", "Provisional"). Any yes/no or choice field can show in the list as a small label, with a filter above the list. See `specs/032-list-badges/`.

## After 0.1.0

*(Moved here 2026-12-08: nothing depends on it, and sites without videos or builds don't need it. 0.1.0 is everything that fits in the repo.)*

### 010 · External storage for big files (videos, game builds)

We will need this for sure: trailers, press kits and downloadable builds don't belong in git, and they don't fit through a function either (Netlify functions take at most 6 MB per request, and base64 adds a third on top).

The pattern is the one already running in `keenanprojects` (`packages/shared/src/server/files.ts`, the contact form's audio uploads to Cloudflare R2). Bark reuses it almost as is:

- **Only the URL goes into git.** A `file` field stores `{ key, url, size, type }` in the entry's frontmatter. The site reads it like any other field.
- **`aws4fetch`, not the AWS SDK.** One small dependency that signs S3 requests with `fetch`, so it runs in the Netlify function. R2's endpoint is `https://<account>.r2.cloudflarestorage.com/<bucket>`, region `auto`, service `s3`. Any other S3-compatible store (AWS S3, Backblaze B2) only changes the endpoint.
- **The browser uploads straight to the bucket.** Bark's server checks the request (size, type, role) and returns a presigned `PUT` URL, valid 15 minutes. `content-type` and `content-length` are part of the signature (`allHeaders: true`), so the bucket refuses a file that differs from what was checked. The browser sends it with `XMLHttpRequest` because it reports upload progress (`fetch` doesn't).
- **`pending/` first, final key on save.** Uploads land in `pending/<upload id>/…`. When the entry is saved, the server copies them to their final key (`media/<collection>/<slug>/<file>`, `x-amz-copy-source` + `DELETE`) and commits the entry with that URL. A form that is never saved leaves only `pending/` files, and an R2 lifecycle rule deletes those after 1 day.
- **A signed ticket links upload and save.** Like keenan's upload ticket: `HMAC(uploadId, issuedAt)` with a server secret, valid 1 hour, so a save can only move files from its own upload.
- **Public or private per field.** Public files (trailers, screenshots, demo builds) get a public URL (`public_url:`, e.g. an R2 custom domain). Private files (press kits before launch, beta builds) store only the key; the CMS and the site hand out signed links that redirect to a 5-minute download URL, like keenan's `fileLink` / `downloadUrl`.
- **Config**, with secrets only in env vars:

  ```yaml
  storage:
    bucket: barkhalla-media
    public_url: https://media.barkhallastudios.com   # leave out for private-only
  ```

  `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `FILES_LINK_SECRET` in `src/env.ts`, all optional: without them the `file` field falls back to a plain URL input, and `bark dev` works offline. On Netlify, add `R2_BUCKET` to `SECRETS_SCAN_OMIT_KEYS` (the bucket name isn't a secret, and the scan would fail the build).
- **Bucket setup** (to be documented in docs/deploying.md, done once in the Cloudflare dashboard → R2 → bucket → Settings):
  - An API token with Object Read & Write on that bucket only.
  - **CORS policy with the CMS URL.** Without it the browser's `PUT` is blocked. List every origin the CMS runs on (the production site, Netlify deploy previews if editors use them, and `localhost` for `bark dev`). Origins are scheme + host + port, without the `/admin` path:

    ```json
    [
      {
        "AllowedOrigins": ["https://barkhallastudios.com", "http://localhost:5173"],
        "AllowedMethods": ["PUT"],
        "AllowedHeaders": ["Content-Type"],
        "MaxAgeSeconds": 3600
      }
    ]
    ```

    Downloads don't need CORS: public files are plain links, private ones are redirects.
  - Lifecycle rule: `pending/` → delete after 1 day.
  - `bark check` warns when storage is configured: it sends a CORS preflight (`OPTIONS` with `Origin` = the site URL) to the bucket and reports if the origin is missing, so a wrong CORS policy shows up before an editor's upload fails.
- **Roles**: editors can upload; deleting a stored file is admin only, because entries in old commits may still point to it.
- **Without JavaScript**: a direct upload needs JS. The no-JS fallback is the URL input, so the field still works (Constitution V).
- **Limit: 100 MB per file** (decided 2026-12-07, same as keenan). A single presigned `PUT` handles that, no multipart upload. Checked on the server before signing, and enforced by the bucket through the signed `content-length`.
- **Open questions for `/speckit-clarify`**: keep old versions of a build or overwrite; which field types are private by default.
- **Testing**: a fake S3 server in `features/support/` (presigned PUT, HEAD, copy, DELETE), like the fake GitHub, so the scenarios run offline.

## Later

- Entry search and draft filter (the "Your first feature" exercise in CONTRIBUTING.md).
- Deleting an entry with the same `ConfirmDialog` as Settings.
- A review workflow: editors open pull requests instead of committing to main (deferred in 003, clarification Q2).
