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
  <a href="LICENSE"><img src="https://img.shields.io/github/license/barkhalla/bark-cms?color=111111" alt="License: MIT"></a>
  <a href="https://github.com/barkhalla/bark-cms/issues"><img src="https://img.shields.io/github/issues/barkhalla/bark-cms?color=111111" alt="Open issues"></a>
  <a href="https://github.com/barkhalla/bark-cms/discussions"><img src="https://img.shields.io/github/discussions/barkhalla/bark-cms?color=111111" alt="Discussions"></a>
  <img src="https://img.shields.io/badge/node-%E2%89%A522-111111" alt="Node.js 22 or newer">
  <a href="https://bark-cms-example.netlify.app"><img src="https://api.netlify.com/api/v1/badges/f9b118e2-d46e-40cd-afbf-1af95d5e0624/deploy-status" alt="Netlify status of the example site"></a>
</p>

## What you get

- **Your files, your repo.** Collections are declared in `bark.config.yml`; entries are Markdown files with frontmatter. There is no database, and fields Bark doesn't know about survive every save.
- **The CMS lives on your site.** `bark build` adds it to your site's build under `/admin` (or any path). On Netlify that's one function that answers only `/admin`, so the rest of the domain stays your site.
- **GitHub decides who can edit.** People sign in with GitHub. Write access on the content repo makes them an editor, Maintain or Admin makes them an admin, and the role is checked on every request. Bark keeps no user list of its own.
- **Edit the schema in the app.** Admins add collections and fields in Settings, or edit `bark.config.yml` as text. Comments in the YAML survive.
- **Text, dates, yes/no, Markdown, choices and images.** Choices can share a list across collections. An uploaded image and the entry that uses it go in one commit.
- **Works without JavaScript, and on a phone.** Every form is a plain HTML form; JavaScript only adds comfort.
- **Live reload for your site.** Tick one box in Settings, and open pages reload once the deploy with an editor's change is live.

## Get started

You need Node.js 22 or newer and a site that can read Markdown files at build time.

```bash
npm i -D github:barkhalla/bark-cms

npx bark dev   --content src/content     # edit locally at http://localhost:5173, no sign-in
npx bark check --content src/content     # validate the content, e.g. in CI
```

Then add the CMS to your site's build. Run your site's build first, so it can't clean away the CMS:

```json
"build": "<your site's build> && bark build --base /admin --out dist/admin --content src/content"
```

[`examples/site`](examples/site) is a complete project: 30 lines read the content, and `bark build` adds the CMS.

To put it online with GitHub sign-in, follow [Deploying](docs/deploying.md): one GitHub App, six environment variables, and the people who should edit added to the repo.

Bark is at **0.1.0** and installs straight from this repository; there's no npm package yet. Until 1.0, a minor release (0.2, 0.3) may change the file format, and its release notes will say how.

## Documentation

- [Configuration](docs/configuration.md): `bark.config.yml`, field types, shared lists, images, live reload
- [Deploying](docs/deploying.md): the `bark` command, Netlify with GitHub sign-in, a Node server, versions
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
