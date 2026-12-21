<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/barkhalla/bark-cms/main/static/brand/bark-logo-dark.svg">
    <img src="static/brand/bark-logo-light.svg" alt="Bark CMS" height="84">
  </picture>
</h1>

<p align="center">
  A small CMS for sites whose content lives in a Git repository.<br>
  Editors fill in forms; Bark saves every change as a commit of Markdown files in your repo, and your site rebuilds from them.
</p>

<p align="center">
  <a href="https://bark.barkhallastudios.com"><b>bark.barkhallastudios.com</b></a> · <a href="https://bark-cms-vercel.vercel.app/admin/auth/demo">Try the demo</a>
</p>

<p align="center">
  <a href="https://github.com/barkhalla/bark-cms/releases/latest"><img src="https://img.shields.io/github/v/release/barkhalla/bark-cms?color=111111&label=release" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/barkhalla/bark-cms?color=111111" alt="License: MIT"></a>
  <a href="https://github.com/barkhalla/bark-cms/issues"><img src="https://img.shields.io/github/issues/barkhalla/bark-cms?color=111111" alt="Open issues"></a>
  <a href="https://github.com/barkhalla/bark-cms/discussions"><img src="https://img.shields.io/github/discussions/barkhalla/bark-cms?color=111111" alt="Discussions"></a>
  <img src="https://img.shields.io/badge/node-%E2%89%A522-111111" alt="Node.js 22 or newer">
</p>

<p align="center">
  <a href="https://bark-cms-example.netlify.app"><img src="https://api.netlify.com/api/v1/badges/f9b118e2-d46e-40cd-afbf-1af95d5e0624/deploy-status" alt="Netlify status of the example site"></a>
  <a href="https://bark-cms-vercel.vercel.app"><img src="https://img.shields.io/website?url=https%3A%2F%2Fbark-cms-vercel.vercel.app&label=vercel&logo=vercel&logoColor=white&color=4ade80&labelColor=555555&up_message=success" alt="Vercel example site"></a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/barkhalla/bark-cms/main/docs/images/editor-dark.webp">
    <img src="docs/images/editor.webp" alt="Bark editing an article: the text in a formatted editor, the date, draft switch and tags beside it, and a search-result preview with title and description counters" width="900">
  </picture>
</p>

## What you get

- **Your files, your repo.** Collections are declared in `bark.config.yml`; entries are Markdown files with frontmatter. There is no database, and fields Bark doesn't know about survive every save.
- **The CMS lives on your site.** `bark build` adds it to your site's build under `/admin` (or any path), on Netlify, Vercel, AWS Amplify or your own Node server. It answers only `/admin`, so the rest of the domain stays your site.
- **GitHub decides who can edit.** People sign in with GitHub. Write access on the content repo makes them an editor, Maintain or Admin makes them an admin, and the role is checked on every request. Bark keeps no user list of its own.
- **Edit the schema in the app.** Admins add collections and fields in Settings, or edit `bark.config.yml` as text. Comments in the YAML survive.
- **Fields for real sites.** Text, numbers, dates, yes/no, colors, choices (with lists shared across collections), references to other entries, groups, repeating items, and pages built from sections. Markdown is edited as formatted text, and saving an unchanged text gives back the same bytes.
- **Images, audio and big files.** Upload, choose from Media, or drop a file on the field. An upload and the entry that uses it go in one commit, photos can be made smaller in the browser first, audio gets a player with its waveform, and big files can go to an S3 or R2 bucket.
- **A list you can scan.** Miniatures, badges such as "Draft", and filters that stay chosen while you work.
- **More than one language.** Pages and posts can hold their text in several languages, side by side, with what isn't translated yet marked. Arabic, Hebrew and Persian are typed right to left, Bark's own interface speaks English, German and Spanish, and the labels in `bark.config.yml` can be written in each language.
- **Writing patterns (experimental).** Bark can underline the phrases readers skim past ("In today's world…", «no es X, sino Y») in English, Spanish and German, with a tip for each. It runs in the browser, with no AI service, and never changes what's saved.
- **Rules lists (experimental).** A list whose items say when they apply, such as opening hours with exceptions, shows its conditions on every row, warns about a row that can never apply, and draws a table of what applies in each case. The file stays the same.
- **Made for teams.** Bark shows who else is editing an entry, and a save that would overwrite someone else's says who saved in between.
- **Works without JavaScript, and on a phone.** Every form is a plain HTML form; JavaScript only adds comfort. Light and dark themes follow the computer.
- **Live reload for your site.** Tick one box in Settings, and open pages reload once the deploy with an editor's change is live.

<table>
  <tr>
    <td width="50%"><img src="docs/images/list.webp" alt="The list of articles with cover miniatures, Draft badges and a filter: All, Draft, Published"></td>
    <td width="50%"><img src="docs/images/sections.webp" alt="A home page built from sections, each drawn by its kind, between a pinned header and footer"></td>
  </tr>
  <tr>
    <td>Entries with miniatures, badges and a filter</td>
    <td>Pages built from sections, drawn by their kind</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/song.webp" alt="A song with its cover and two audio files, each one row with a play button, waveform and Replace"></td>
    <td width="50%"><img src="docs/images/picker.webp" alt="Choosing an audio file from Media: a searchable list where each file can be played first"></td>
  </tr>
  <tr>
    <td>Images and audio, each on one line</td>
    <td>Choose from Media, and listen first</td>
  </tr>
</table>

<p align="center">
  <img src="docs/images/phones.webp" alt="Bark on a phone: the list of articles, and a song with its cover and audio player" width="560">
</p>

## Try it

The example site, a set of guides to Bark written in Bark, has a demo anyone can open: [try the CMS](https://bark-cms-vercel.vercel.app/admin/auth/demo). No sign-in: you edit, upload and change Settings on your own copy of the content, and nothing reaches the site or its repository. Any site can turn the same demo on (`site.demo: true`).

## Start a new site

Pick a starter and a host. The button copies the starter into your GitHub account and deploys it; there's nothing to fill in.

| Starter | Netlify | Vercel |
| --- | --- | --- |
| [No framework](https://github.com/barkhalla/bark-starter) | [![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/barkhalla/bark-starter) | [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fbarkhalla%2Fbark-starter) |
| [Astro](https://github.com/barkhalla/bark-starter-astro) | [![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/barkhalla/bark-starter-astro) | [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fbarkhalla%2Fbark-starter-astro) |
| [SvelteKit](https://github.com/barkhalla/bark-starter-sveltekit) | [![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/barkhalla/bark-starter-sveltekit) | [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fbarkhalla%2Fbark-starter-sveltekit) |

Each is the same small site: posts with authors and pictures, and a home page built from sections. Open `/admin` on the new site: its first screen creates the GitHub App and shows the three values to add to the host. Redeploy, and you edit the site in Bark.

## Add Bark to your site

You need Node.js 22 or newer and a site that can read Markdown files at build time.

```bash
npm i -D github:barkhalla/bark-cms#v0.5.4

npx bark dev   --content src/content     # edit locally at http://localhost:5173, no sign-in
npx bark check --content src/content     # validate the content, e.g. in CI
```

Then add the CMS to your site's build. Run your site's build first, so it can't clean away the CMS:

```json
"build": "<your site's build> && bark build --base /admin --out dist/admin --content src/content"
```

That line is for Netlify; on Vercel and Amplify it's `bark build --base /admin --static dist --content src/content` ([Deploying](docs/deploying.md) has each host).

[`examples/site`](examples/site) is a complete project: 30 lines read the content, and `bark build` adds the CMS.

To put it online with GitHub sign-in, deploy the site. On Netlify, Vercel and AWS Amplify, Bark finds its repository by itself, and its first screen creates the GitHub App and shows the three values to set. Then add the people who should edit to the repo. [Deploying](docs/deploying.md) has the details, and the manual way.

Bark installs straight from this repository; there's no npm package yet. Pin a [release](https://github.com/barkhalla/bark-cms/releases) tag as above, and change the tag to update. Until 1.0, a minor release (0.4, 0.5) may change the file format, and its release notes will say how.

## Documentation

- [Configuration](docs/configuration.md): `bark.config.yml`, field types, sections, badges, languages and right-to-left text, writing patterns, images and files, live reload, the demo
- [Deploying](docs/deploying.md): the `bark` command, GitHub sign-in, Netlify, Vercel, AWS Amplify, a Node server, versions
- [Security](docs/security.md): what Bark protects, and what your site must do
- [Roadmap](ROADMAP.md): what's built and what's next

## Ideas and contributions

Bark is open source, and ideas are as welcome as code.

- **Have an idea or a question?** Start a [discussion](https://github.com/barkhalla/bark-cms/discussions).
- **Found a bug?** Open an [issue](https://github.com/barkhalla/bark-cms/issues) with the steps and what you expected.
- **Want to build something?** Read [CONTRIBUTING.md](CONTRIBUTING.md) first.

Bark is built spec-first: every feature starts as a plain-language spec in [`specs/`](specs), its acceptance scenarios run as [Cucumber](features) tests against a fake GitHub and in a real browser, and only then is the code written. A proposal that comes with a scenario ("Given… When… Then…") is the easiest one to say yes to.

Bark owes its shape to [Pages CMS](https://github.com/pagescms/pagescms) and [Sveltia CMS](https://github.com/sveltia/sveltia-cms).

## License

[MIT](LICENSE)

The licence covers the code. The name "Bark CMS" and the Bark logo belong to Barkhalla Studios and aren't part of it: fork and adapt the code as you like, but give your version its own name and logo.
