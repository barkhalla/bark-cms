# Configuration

Everything Bark knows about your content is in one file, `bark.config.yml`, at the root of your content folder. Admins can change it in **Settings**, or edit it as text there (**Edit as text**); either way it's checked before it's saved, and an invalid configuration is never written.

The full contract, with every error message, is [`specs/001-content-collections/contracts/bark-config.md`](../specs/001-content-collections/contracts/bark-config.md).

## Collections and fields

```yaml
collections:
  - name: posts            # used in URLs, can't change later
    label: Blog posts      # shown in the menu
    folder: posts          # where the Markdown files are, inside the content folder
    fields:
      - { name: title, label: Title, type: string, required: true }
      - { name: date, label: Date, type: date, required: true }
      - { name: summary, label: Summary, type: text }
      - { name: draft, label: Draft, type: boolean }
      - { name: body, label: Body, type: markdown }
```

An entry is `posts/<slug>.md`, with the fields in its frontmatter and the `markdown` field as the body. Frontmatter keys that aren't in the configuration are kept on every save.

| `type` | In Settings | In the form | Stored as |
|---|---|---|---|
| `string` | Short text | one line | text |
| `text` | Long text | several lines | text |
| `date` | Date | a date picker | `2026-12-01` |
| `boolean` | Yes / no | a checkbox | `true` / `false` |
| `markdown` | Markdown | a large text box | the file's body |
| `select` | Choice | a dropdown, or checkboxes | one value, or a list |
| `image` | Image | a path, a preview and an upload | the image's public URL |
| `reference` | Entry from a collection | a dropdown of titles, or checkboxes | the entry's file name (slug), or a list |

In Settings, renaming a field's key rewrites the existing entries, and changing a collection's folder moves its files.

## Choices and shared lists

A `select` field offers fixed options: a dropdown, or checkboxes with `multiple: true` (stored as a YAML list). Options can come from a shared list that several collections reuse:

```yaml
lists:
  platforms: [Steam, itch.io, Switch]

collections:
  - name: posts
    folder: posts
    fields:
      - { name: title, label: Title, type: string, required: true }
      - { name: game, label: Game, type: select, options: [Dimenshaper, Hexactly] }
      - { name: platforms, label: Platforms, type: select, options: platforms, multiple: true }
```

A value that isn't an option is refused, except the value an entry already has, so removing an option never loses data. Lists are edited in Settings → Shared lists. `bark check` reports values outside the options.

## References to other entries

A `reference` field points to entries of another collection: a character's home, the locations they visited. The editor picks by title; the file stores the entry's file name without `.md`, which is what your site uses to find it.

```yaml
collections:
  - name: characters
    folder: characters
    fields:
      - { name: title, label: Name, type: string, required: true }
      - { name: home, label: Home, type: reference, collection: locations }
      - { name: visited, label: Visited, type: reference, collection: locations, multiple: true }
  - name: locations
    folder: locations
    fields:
      - { name: title, label: Name, type: string, required: true }
```

```yaml
# characters/eytran.md
home: the-shire
visited: [hamburg, the-shire]
```

A value that isn't an entry is refused, except the value an entry already has: if a location is deleted or renamed, the character keeps the old slug, shown as "(missing)", until someone picks another. A collection that other fields point to can't be removed in Settings. `bark check` reports references to missing entries.

## Images

```yaml
media:
  folder: public/media   # where Bark writes uploads, inside the content folder
  url: /media            # where your site serves that folder

collections:
  - name: characters
    folder: characters
    fields:
      - { name: title, label: Name, type: string, required: true }
      - { name: portrait, label: Portrait, type: image, preview: true }
```

An image field has a path box (with the uploaded files as suggestions) and an upload. The upload and the entry are **one commit**. The entry stores the public URL (`/media/eytran.png`), so the site uses it as-is. `preview: true` ("Preview in the entry list" in Settings) shows a miniature next to each entry in the list.

The **Media** page lists the files, which entries use them, and uploads more. Admins can remove files no entry uses. Bark serves the folder itself at `<cms>/media/<file>`, so previews work before the site is deployed.

Choose `folder` and `url` for your site: `static/media` + `/media` in SvelteKit, `public/media` + `/media` in Vite or Astro. If the content folder is a subfolder (`src/content`), point the site's static folder at it, e.g. Vite's `publicDir: 'src/content/public'` with `folder: public/media`.

Limits: PNG, JPEG, GIF, WebP or AVIF, 4 MB each (Netlify functions take 6 MB per request and the body arrives base64-encoded). SVG is refused, because it can carry scripts.

## Live reload for your site

Every save in Bark is a commit, and the commit rebuilds the site. With **Settings → Publishing → Live reload** ticked, pages that are open reload by themselves once the new deploy is live.

```yaml
site:
  live_reload: true
```

The site needs two things, once:

```html
<script src="/admin/live-reload.js" defer></script>   <!-- your CMS path; Settings shows the exact line -->
```

```json
"build": "<your site's build> && bark build --base /admin --out dist/admin --content src/content"
```

`bark build --content` reads the setting and writes `<cms>/version.json` with the deploy id (`DEPLOY_ID` on Netlify, else `COMMIT_REF`, else a random id). The script reads it on load, every 20 seconds while the tab is visible and whenever the tab comes back, and reloads when the setting is on and the id has changed. While the box is unticked it reloads nothing, so the line can stay. Under `bark dev` there's no `version.json`, and the script does nothing.
