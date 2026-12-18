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

An entry is `posts/<slug>.md`, with the fields in its frontmatter and the `markdown` field as the body. Frontmatter keys that aren't in the configuration are kept on every save. The slug comes from the title: `Über Hamburg` → `ueber-hamburg`, `Привет, Гамбург` → `привет-гамбург`. Letters of any alphabet stay; Latin ones lose their accents.

| `type` | In Settings | In the form | Stored as |
|---|---|---|---|
| `string` | Short text | one line | text |
| `text` | Long text | several lines | text |
| `date` | Date | a date picker | `2026-12-01` |
| `datetime` | Date and time | the browser's date and time picker | `2026-12-01T19:30:00` |
| `boolean` | Yes / no | a checkbox | `true` / `false` |
| `markdown` | Markdown | formatted text, with a toolbar | the file's body |
| `select` | Choice | a dropdown, or checkboxes | one value, or a list |
| `image` | Image | a path, a preview and an upload | the image's public URL |
| `reference` | Entry from a collection | a dropdown of titles, or checkboxes | the entry's file name (slug), or a list |
| `number` | Number | a number box (`min`, `max`, `step`) | a number |
| `file` | File | a path, an upload and, for audio, a player (`accept`) | the file's public URL |
| `object` | Group | its fields in a frame | an object |
| `list` | Repeating items, or Sections | rows to add, sort, duplicate and remove | a list of objects |

Any field can have a `hint` (shown under it) and a `default` (what a new entry, page or item starts with):

```yaml
- { name: previewSeconds, label: Seconds of each song, type: number, min: 5, max: 30, step: 1, default: 15, hint: How long each song plays on the site }
```

A `datetime` is stored as the editor picked it, with no time zone conversion: a concert in Hamburg at 19:30 is `19:30` whatever the editor's computer says. A value already in the file keeps its offset (`+01:00` or `Z`), its seconds and a space instead of `T` when it's saved again; only the date and minutes change. Decap's and Sveltia's `datetime` fields move over; their `format` options are ignored.

In Settings, renaming a field's key rewrites the existing entries, and changing a collection's folder moves its files.

### Character limits

A `string` or `text` field can say how long it should be. The count sits on the label's line, `39 / 60`, and follows the typing:

```yaml
- { name: title, label: Title, type: string, required: true, max_length: 70, hard_limit: true }
- { name: seo_title, label: SEO title, type: string, max_length: 60 }
- { name: description, label: Meta description, type: text, min_length: 50, max_length: 160 }
```

- `max_length` and `min_length` are a number of characters as a reader sees them: an emoji or an accented letter is one. Spaces at the start and end don't count. An empty field breaks no minimum; use `required` for that.
- Without `hard_limit` they are a **warning**: past the limit the count says `76 / 60 · 16 over` in amber with a triangle, and saving still works. Right for SEO, where a longer title is cut, not wrong.
- With `hard_limit: true` they are a **limit**: the count turns red with a circle, the status says "Shorten Title to save" and leads to the field, and a line under it says how much to remove. Save stays on: pressing it saves nothing and shows a box above the form with a link to each field to fix ("There are 2 problems"). The server checks the same, so it holds without JavaScript too.
- Under a minimum the count says `40 / 160 · 10 to go`.
- In **Settings → a collection → a field**, *Length* has *At least*, *At most* and *Don't save until it fits*.
- `bark check` reports a broken hard limit as an error and a broken warning as a note.

### The list's order and the names of new files

```yaml
collections:
  - name: posts
    folder: _posts
    sort: { field: date, order: desc }          # or `sort: title` for A–Z
    slug: '{{year}}-{{month}}-{{day}}-{{slug}}'  # 2026-12-15-hello-hamburg.md
```

- **`sort`** orders the entry list by a text, number, date, choice or yes/no field: `asc` (A–Z, oldest or smallest first, the default) or `desc`. Entries without a value come last. Without `sort`, the list is newest first when the collection has a date field, otherwise A–Z by title. Sveltia's `sortable_fields: { default: { field, direction } }` is read too.
- **`slug`** names a new entry's file, in Decap's and Sveltia's syntax: `{{slug}}` is the title as above, `{{year}}`, `{{month}}`, `{{day}}`, `{{hour}}` and `{{minute}}` come from the entry's first date field (today when it's empty), and `{{fields.name}}` is any field's value. Between them only letters, digits, `-` and `_`. Jekyll needs `{{year}}-{{month}}-{{day}}-{{slug}}`. Existing files keep their names.

Both are in Settings, on the collection's page. Renaming a field there carries over to them; removing it drops the order and its part of the name.

### Entries in JSON or YAML

A folder can hold JSON or YAML files instead of Markdown. Say which with `extension`: `md` (the default), `json`, `yml` or `yaml`. Sveltia's `format: json` works too when `extension` is missing.

```yaml
collections:
  - name: packs
    label: Packs
    folder: content/packs
    extension: json
    fields:
      - { name: title, label: Title, type: string, required: true }
      - { name: price, label: Price (€), type: number, min: 0 }
      - { name: description, label: Description, type: markdown }
```

An entry is then `content/packs/<slug>.json`, and files with another extension in the folder are left out. A JSON entry is written like a JSON page: two-space indents, the file's key order, unknown keys kept. It has no body, so a `markdown` field is a key like the rest, and a collection can have several. Saving without changes writes nothing.

### Front matter in TOML or JSON

Markdown entries can keep their fields in YAML between `---` lines, in TOML between `+++` lines, or as a JSON object at the top of the file, as Hugo does:

```markdown
+++
title = "Hello, Hamburg"
date = 2026-10-02    # a TOML date
+++
The body, in Markdown.
```

Bark reads each file by how it starts and writes it back in the same format. Saving changes only the keys you changed: the others keep their text, comments and order, and a save without changes writes the same bytes. In TOML a date stays an unquoted date (`2026-10-02`), and a date in quotes stays a string. TOML has no empty value, so a field you clear is removed from the file.

A new entry uses the format most of the collection's entries already have (YAML in an empty folder). To choose it, add `frontmatter`:

```yaml
collections:
  - name: posts
    folder: content/posts
    frontmatter: toml          # yaml, toml or json
```

Decap's and Sveltia's `format: toml-frontmatter` (or `yaml-frontmatter`, `json-frontmatter`) works too. `frontmatter` is only for Markdown entries, not with `extension: json`. Gray-matter's `---toml` and `---json` fences aren't read.

## Writing Markdown

A `markdown` field is written as formatted text: bold, italics, links, headings, quotes and lists look as they will on the site, and the toolbar, ⌘B, ⌘I and ⌘K add them. Typing `## `, `> `, `- ` or `1. ` at the start of a line starts a heading, a quote or a list. `[^1]` becomes a footnote number, and `[TK: …]` notes are highlighted until you replace them. "Markdown" at the end of the toolbar shows the text as it is in the file; Bark remembers the choice.

Saving changes only what you changed. Paragraphs you didn't touch are written back exactly as they were, so a commit shows only the sentences you edited, and new formatting follows the file's habits (`__bold__` stays `__bold__`). The frontmatter keeps its quotes, comments and order too.

Parts the editor can't show as formatting, such as tables, HTML or code, appear as Markdown inside the text, and you edit them as such. `bark check` lists the texts that have them. To keep the plain text box for a field, add `editor: plain`:

```yaml
- { name: body, label: Body, type: markdown, editor: plain }
```

Without JavaScript, every `markdown` field is a plain text box.

### Writing patterns

> **Experimental.** The patterns, their tips and when they fire may change between patch releases while we learn from real texts. The `writing:` settings themselves will keep working.

Bark can underline the phrases readers skim past, such as "It's not X, it's Y", "In today's world…", "Moreover" at the start of every sentence, or lists of three built the same way, and give a one-line tip for each. Turn it on in Settings → Experimental → Writing patterns, or in the configuration:

```yaml
writing:
  check: true
  language: en              # en, es or de; site.content_language when left out
  off: [same-length]        # patterns to leave out
  phrases:                  # the site's own phrases to avoid
    - best-in-class
    - { text: easy as pie, tip: Say what makes it easy. }
```

Some patterns look at a phrase, and one is enough. Others look at the whole text, so they need more than one place before anything is marked; Settings says which:

- **Lists of three**: lists whose items start alike ("every page, every link and every image"), are each a question ("what you liked, where you got stuck, or which part broke"), or are single words ("cold, wet and wonderful"). From two lists in one text.
- **Punchline endings**: paragraphs ending on a line of two to six words ("We know."). From three paragraphs, when they are at least half of those with two or more sentences.
- **Even paragraphs**: six or more paragraphs, every one two to four sentences long and of about the same length.
- **Same-length sentences**, **Nothing concrete** and **Ending that repeats** measure a paragraph or the whole text too.

Click a mark, or put the cursor in it and press Alt+Enter, to read its tip. **Next ›** goes to the next mark, **Ignore here** hides one, and Esc or typing closes the tip. The **Writing patterns** box beside the text counts the marks per pattern and jumps to each one, and its switch turns the marks off for that writer alone. A page in several languages uses each file's language.

The marks never change what is saved, and nothing leaves the browser: there is no AI service and no key. The same patterns turn up in AI drafts and in people's own writing, so Bark doesn't say who wrote a text; it points, and the writer decides.

### Short texts

For a sentence or two that sits inside a paragraph on the site, such as an introduction or a badge, add `inline: true`:

```yaml
- { name: HERO_ABOUT, label: Introduction, type: markdown, inline: true }
```

The toolbar then has only bold, italic and link. Enter doesn't start a new paragraph, and pasted paragraphs, headings and lists become one line of text. The site can render it as inline Markdown (for example `marked.parseInline`), with no `<p>` around it. `bark check` notes short texts that already have more than one paragraph.

A `markdown` field works in JSON and YAML pages too: its text is that key's value, and a value that ended without a newline keeps ending without one.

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

An option can show a label and store something else:

```yaml
- name: rotate
  label: Photo tilt
  type: select
  options:
    - { label: 'Left (-4°)', value: '-4' }
    - { label: 'Straight (0°)', value: '0' }
```

## Badges in the entry list

A yes/no or choice field can show in the entry list as a small label. Set `badge` on it, or tick "Show in the entry list" in Settings:

```yaml
- { name: draft, label: Borrador, type: boolean, badge: true }
- { name: status, label: Estado, type: select, options: [Borrador, En revisión, Publicado], badge: [Borrador, En revisión] }
- { name: labels, label: Labels, type: select, options: [Needs fix, Provisional], multiple: true, badge: true }
```

- **A yes/no field** shows its label ("Borrador") when the box is ticked, and nothing otherwise. `badge: { yes: Draft, no: Published }` names both states. The `no` name only adds a filter link and never shows on a row.
- **A choice field** shows the chosen option, or one badge per option of a multiple choice. A list shows only those options, so "Publicado" can stay unmarked.
- **A row** shows up to three badges, then "+2". On a phone they go under the title.
- **Above the list**, links filter it: "All 17 · Borrador 11 · Publicados 6". The address keeps the choice (`?show=draft:yes`), so it can be bookmarked. Bark remembers it until the browser closes: coming back from an entry, or from the sidebar, shows the same filter. "All" forgets it.

## Colors

`type: color` is the browser's color picker; the file stores the code, `#fae001`. A color already written in capitals (`#FAE001`) stays as it is until it's changed.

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

## Single pages

Some content is one file, not a folder of entries: the home page's header, the site's settings. A collection with `files` instead of `folder` lists each file in the sidebar under the collection's name, and opens it straight in the editor:

```yaml
collections:
  - name: home
    label: Pages
    files:
      - name: hero
        label: Header
        file: sections/hero.json     # .json, .yml, .yaml or .md
        fields:
          - { name: title, label: Title, type: string, required: true }
          - { name: subtitle, label: Subtitle, type: text }
      - name: settings
        label: Settings
        file: settings/general.yml
        fields:
          - { name: siteName, label: Site name, type: string }
```

A JSON file is written with two-space indents, its keys in their original order; keys Bark doesn't know are kept. A page whose file doesn't exist yet opens with its defaults, and saving creates the file. Pages can't be created, renamed or deleted from the editor, and their fields are written in the configuration (Settings shows them, **Edit as text** changes them).

### Pages in several languages

A site in two languages often keeps its texts in one file per language, `en.json` and `de.json`. Name the languages once, and put `{locale}` where the language goes in the file's name: the files become one page, with English and German side by side.

```yaml
i18n:
  locales: [en, de]
  default: en        # the language the others are translated from; the first one if left out
collections:
  - name: texts
    label: Texts
    files:
      - name: site
        label: Site texts
        file: src/i18n/{locale}.json
        fields:
          - { name: HERO, label: Hero, type: string }
          - name: DELOITTE
            label: Deloitte
            type: object
            fields:
              - { name: POSITION, label: Position, type: string }
              - { name: COMPANY, label: Company, type: string, translate: false }
```

- A field that is written in the default language and empty in another is marked **Missing in Deutsch**, with **Copy from English** as a start, and the sidebar counts them (`DE 1`). **Only what's missing** hides the rest. A missing text never stops a save.
- `translate: false` is for what is the same in every language: a company name, a date, a photo. It shows once, and is written to every file.
- Saving writes every language that changed in one commit. A language whose file doesn't exist yet gets one once something is written in it.
- Where there is room, the default language and one other sit side by side; in a narrow window, on a phone, or beside a list of entries, one language shows at a time, with the default language's text under each field.
- In the short `{ … }` form of YAML, quote the file: `{ name: site, file: "src/i18n/{locale}.json", … }`.

`bark init` writes this for you when it finds files named after languages next to each other.

### Entries in several languages

A blog in two languages keeps one file per post and language, with the same name in each. Bark reads both ways of laying them out; put `{locale}` where the language goes:

```yaml
i18n: { locales: [en, de], default: en }
collections:
  # a folder per language: posts/en/hello.md, posts/de/hello.md
  - name: posts
    label: Journal
    folder: posts/{locale}
    fields:
      - { name: title, label: Title, type: string }
      - { name: date, label: Date, type: date, translate: false }
      - { name: body, label: Text, type: markdown }

  # the language in the file's name: notes/hello.en.md, notes/hello.de.md
  - name: notes
    label: Notes
    folder: notes
    slug: "{{slug}}.{locale}"
    fields:
      - { name: title, label: Title, type: string }
```

- The files with the same name are one entry. The list shows each entry once, in the default language, with a badge where a language is missing (`DE missing`); the filter can show only those, and the sidebar counts them (`DE 3`).
- An entry opens like a page in several languages: **Missing in Deutsch**, **Copy from English**, **Only what's missing** and `translate: false` work the same.
- A new entry is written in the default language. To add German, open it, write, and save: the German file is created then, and not before.
- When an entry is in more than one language, **Delete** asks first: only the language you're in, or every language.
- `{locale}` goes once in `slug`, at the end, after a dot. The rest of the slug works as usual (`"{{year}}-{{slug}}.{locale}"`).
- `bark check` notes the entries not written in a language yet. It's a note, never an error.
- One file holding every language, and a different name per language (`/en/hello`, `/de/hallo`), aren't supported yet.

## Groups, repeating items and sections

A **group** (`object`) keeps related fields together, stored as one object:

```yaml
- name: seo
  label: SEO
  type: object
  fields:
    - { name: title, label: Title for search engines, type: string }
    - { name: description, label: Description, type: text }
```

`side: true` puts a group at the right of the text, under the dates and other details. A group with a `title` or a `description` field can take `preview: search`, which shows how the entry may look in a search result, with counters: the title's and the description's own `max_length`, else 60 and 160, and how many over. Without its own title the preview uses the entry's. Where the details go under the text (a phone, a narrow window), the group starts folded with its counters showing.

```yaml
- name: seo
  label: SEO
  type: object
  side: true
  preview: search
  fields:
    - { name: title, label: Title for search engines, type: string }
    - { name: description, label: Description, type: text }
```

**Repeating items** (`list` with `fields`) are rows the editor adds, drags into order, duplicates and removes. Each row shows a one-line `summary`, and opens to edit:

```yaml
- name: songs
  label: Songs
  label_singular: song        # "Add song"
  type: list
  summary: "{{fields.title}} · {{fields.tag}}"
  fields:
    - { name: title, label: Title, type: string, required: true }
    - { name: tag, label: Tag, type: string }
    - { name: audio, label: Audio, type: file, accept: audio/mpeg }
```

**Sections** (`list` with `types`) are items of different kinds, for pages built from blocks. Each item stores its kind as `type`. A kind with a boolean field named `hidden` gets an eye button: a hidden section stays in the file, with `hidden: true`, for the site to skip.

```yaml
- name: sections
  label: Sections
  type: list
  types:
    - name: textMedia
      label: Text + media
      summary: "{{fields.heading}}"
      fields:
        - { name: hidden, label: Hidden, type: boolean }
        - { name: heading, label: Heading, type: string }
        - { name: image, label: Image, type: image }
    - name: newsletter
      label: Newsletter
      fields:
        - { name: hidden, label: Hidden, type: boolean }
        - { name: cta, label: Button, type: string, default: Subscribe }
```

Each kind can take a `look`, a small drawing at the start of its row so the list reads like the page: `hero`, `list`, `text-media`, `grid` or `footer`. Once one kind has a look, kinds without one get a plain box, and pinned pages (below) are drawn as a header and a footer.

```yaml
    - name: textMedia
      label: Text + media
      look: text-media
```

In a collection of single pages, sections can show two of its other pages fixed above and below them, with a link to edit each on its own screen. Nothing about them is stored in the sections:

```yaml
  pinned: { first: hero, last: footer }
```

Everything works without JavaScript: the arrows, add, duplicate and remove buttons send the form and come back with the change, marked "Not saved yet". With JavaScript they happen in the page, and rows can also be dragged by their handle. Saving checks the fields inside items too, and names them: "Songs 2 · Title is required". Keys inside items that Bark doesn't know are kept.

These names follow Sveltia and Decap CMS (`files`, `list`, `object`, `types`, `summary`, `label_singular`, `hint`, `default`), so most of a Sveltia configuration moves over as it is.

### Lists of plain values

A list whose items are one value each (tags, two colors) takes `field:` instead of `fields:`, and is stored as plain values: `["indie", "pop"]`. `min` and `max` say how many there must be, and `allow_add: false` keeps the number as it is (the values can still change):

```yaml
- name: color
  label: Colors
  type: list
  allow_add: false
  min: 2
  max: 2
  default: ['#fae001', '#292929']
  field: { name: color, label: Color, type: color }
```

An emptied value is dropped when saving. `min` and `max` work on any list.

### Rules lists

*Experimental: what the editor sees, and its words, may change between releases. `look`, `when` and `falls_through` stay.*

Some lists are rules: each item says when it applies, and your site takes the first one that does. Opening hours with exceptions, which banner a page shows, what a character in a game does at each time of day. `look: rules` shows such a list as rules, and `when` names the items' fields that are their conditions:

```yaml
- name: hours
  label: Opening hours
  label_singular: rule
  type: list
  look: rules
  when: [day, season]
  summary: "{{fields.hours}}"
  fields:
    - { name: day, label: Day, type: select, options: [weekday, saturday, sunday], multiple: true }
    - { name: season, label: Season, type: select, options: [summer, winter], multiple: true }
    - { name: hours, label: Hours, type: string, required: true }
```

- **Every row shows its conditions** before its summary: `2  saturday  summer → 10–14`. An item with nothing chosen in any condition says "always".
- **A row that can never apply says so**: "Never applies: the ones above always come first." `bark check` notes it too.
- **A table, What applies when**, names the item that applies in each case, by its number. It is drawn with one or two conditions; with three or four, the rows and warnings are still shown.
- With JavaScript the rows, warnings and table follow the form as it changes, and pointing at a row marks its cells. Without it they are drawn again after every add, move, duplicate and remove.

What it takes:

- `when`: one to four fields of the items, each a `select` (with its own options or a shared list). In a condition, nothing chosen means "any". Together they can make at most 1,000 cases.
- `falls_through: { state: [maybe] }`, optional: an item whose `state` is `maybe` may be passed over by your site even when its conditions hold. The table then names the next item after it (`2 → 3`), and such an item never hides the ones below. The field is a `select` with one choice.
- The list has `fields`, not `types` or `field`.

The look changes what the editor sees, never the file: take `look` and `when` away and it is a plain list again. Bark doesn't run the rules; "the first that applies wins" is how your site has to read them. Settings → Experimental → Rules lists names the lists that use it.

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

An image field shows its file on one line with **Replace…** (or **Add an image…** when empty). The menu uploads from this device, chooses from Media in a searchable list, lets you type the path, or removes the file. On a computer, a file can also be dropped on the field. Without JavaScript it is a path box (with the uploaded files as suggestions) and the browser's file input. The upload and the entry are **one commit**. The entry stores the public URL (`/media/eytran.png`), so the site uses it as-is. `preview: true` ("Preview in the entry list" in Settings) shows a miniature next to each entry in the list.

The **Media** page lists the files, in subfolders too (`heroes/eytran.png`), which entries use them, and uploads more. New uploads go to the folder itself. Admins can remove files no entry uses. Bark serves the folder itself at `<cms>/media/<file>`, so previews work before the site is deployed.

Choose `folder` and `url` for your site: `static/media` + `/media` in SvelteKit, `public/media` + `/media` in Vite or Astro. If the content folder is a subfolder (`src/content`), point the site's static folder at it, e.g. Vite's `publicDir: 'src/content/public'` with `folder: public/media`.

Limits: PNG, JPEG, GIF, WebP or AVIF, 4 MB each (Netlify functions take 6 MB per request and the body arrives base64-encoded). SVG is refused, because it can carry scripts.

### Alternative text

```yaml
- { name: cover, label: Picture, type: image, alt: true }      # ask for it
- { name: hero, label: Hero, type: image, alt: required }      # a picture can't be saved without it
```

With `alt`, the field has a box under the file for the text people hear instead of seeing the picture, and a **Decorative** checkbox for pictures that add nothing the text doesn't say. In Settings it is "Alternative text": No, Ask for it or Required.

The entry stores the picture and its text together:

```yaml
cover:
  src: /media/harbor.webp
  alt: Container cranes at the port of Hamburg at dusk
```

`alt: ""` means decorative, so the site can write `alt=""` and screen readers skip the picture. No `alt` key means nobody has described it yet. Entries saved before `alt` was turned on keep their plain path (`cover: /media/harbor.webp`) and read the same until they are saved, so the site should accept both shapes:

```js
const src = typeof cover === 'string' ? cover : cover?.src;
const alt = typeof cover === 'string' ? undefined : cover?.alt;
```

`alt: required` refuses a picture with no text and not marked decorative. `alt` works on image fields only.

### Accessibility notes in `bark check`

`bark check` notes what makes the published site harder to use, and still passes:

- pictures in fields with `alt` that have no text yet;
- in Markdown: images without alternative text (`![](…)`, `<img>` without `alt`), headings that skip a level (`####` after `##`), a level-1 heading inside the text (the page title is already one), and links whose text doesn't say where they go ("here", "read more", "aquí", "hier", a bare address).

Lines count from the start of the field's text; code blocks are skipped. `bark check --strict` turns these notes into errors, for CI. To make them errors always:

```yaml
check:
  accessibility: error
```

### Smaller photos

```yaml
media:
  folder: public/media
  url: /media
  transform: { format: webp, quality: 85, max_size: 2000 }
```

With `transform` (**Settings → Media → When a photo is uploaded**), the browser turns a chosen PNG or JPEG into a WebP whose longest side is at most `max_size` pixels before it uploads, and says how much smaller it got. A 9 MB phone photo becomes a few hundred KB, under the 4 MB limit. GIFs and AVIF upload as they are, and so does everything when JavaScript is off.

### Other files

A `file` field uploads into the same folder: audio (MP3, M4A, AAC, WAV, OGG, FLAC, Opus), video (MP4, WebM), PDF, ZIP, TXT, CSV or Aseprite (`.aseprite`, `.ase`), up to 4 MB. `accept` narrows it, as in an HTML file input: `audio/mpeg`, `audio/*`, `.pdf`. An audio file is one row: a play button, its waveform, its name and length, and **Replace…**. In the Media list each file can be played before choosing it.

### Big files in a bucket

Songs and videos are too big for a repository. A file storage bucket — Cloudflare R2, Amazon S3, Backblaze B2 or anything else that speaks S3 — takes them instead, and the page stores the file's public address:

```yaml
storage:
  account_id: f13fd43e1f73b57376173b1b59caff8e   # Cloudflare R2; any other service gives endpoint: (and region:)
  bucket: keenan-music
  public_url: https://media.beat-heart-player.com # where the site serves the files
  prefix: assets/songs/                           # optional: the folder in the bucket
  max_size_mb: 500                                # optional, 500 if left out
collections:
  - name: music
    files:
      - name: songs
        file: content/songs.json
        fields:
          - { name: cover, label: Cover, type: image }                        # in the repository, as before
          - { name: audio, label: Audio file, type: file, storage: bucket }   # in the bucket
```

- The keys stay on the server, in `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` (`R2_…` works too). `bark dev` reads just these two from the project's `.env` or `.env.local`. Editors never see them.
- Choosing a file uploads it straight from the browser to the bucket, with a link from Bark that works once, for 15 minutes; Saving waits for it. A name already in the bucket gets a number: `wisdom-2.mp3`.
- For that, the bucket needs a CORS rule that lets Bark's address send `PUT` with a `content-type` header. Without it, or without JavaScript, the file goes with the page and Bark passes it on, up to 4 MB on Netlify (no limit with `bark dev`).
- Files are never deleted from the bucket by Bark.

### A private bucket

For files people pay for, the bucket shouldn't be readable from the web. Set `private: true` instead of `public_url`:

```yaml
storage:
  account_id: f13fd43e1f73b57376173b1b59caff8e
  bucket: feely-packs
  private: true
  prefix: packs/
collections:
  - name: packs
    folder: content/packs
    extension: json
    fields:
      - { name: fileKey, label: Download (zip), type: file, storage: bucket, accept: .zip }
```

Uploads work the same way, but the field stores the file's key, `packs/lo-fi-chords.zip`, not an address. Your site turns the key into a short-lived download link (an S3 presigned GET) after checking that the buyer may have it. Bark shows the file by its name, without playing or loading it, and the page is only allowed to upload to the bucket. Keep the bucket's public access off.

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

`bark build --content` reads the setting and writes `<cms>/version.json` with the deploy id (Netlify's `DEPLOY_ID`, Vercel's `VERCEL_DEPLOYMENT_ID`, Amplify's branch and job id, else `COMMIT_REF`, else a random id). The script reads it on load, every 20 seconds while the tab is visible and whenever the tab comes back, and reloads when the setting is on and the id has changed. While the box is unticked it reloads nothing, so the line can stay. Under `bark dev` there's no `version.json`, and the script does nothing.

## A demo anyone can try

With **Settings → Publishing → Demo for everyone** ticked, anyone can open the CMS without signing in and try everything an admin can: edit and save, upload pictures, add fields in Settings. Each visitor works on their own copy of the content, as it was when the site was last built. Nothing they do reaches your site, your repository or your bucket.

```yaml
site:
  demo: true
```

The way in is `<cms>/auth/demo` (`/admin/auth/demo`), and the sign-in page gets a **Try the demo** button. Link to it from your site, for example from an "Open the CMS" button. A band at the top tells visitors it's a demo, with a link to sign in. People with access sign in with GitHub as before and edit the real site.

- `bark build --content` reads the setting and puts the content folder into Bark's server, so turning the demo on or off takes effect with the next deploy.
- A visitor's changes are kept for 8 hours, up to 3 MB each: in Netlify Blobs on Netlify, in a [Vercel Blob store](deploying.md#vercel) on Vercel when one is connected, in memory elsewhere. Without shared storage (Amplify, or Vercel without a Blob store), a visitor who lands on another copy of the server starts from the site's content again.
- A visitor never has a GitHub token, never sees who else is editing, and can't upload to the bucket: a bucket field says the demo doesn't upload there.
- Everything in the content folder becomes readable by anyone, so turn it on only for content that may be public.

## Bark's own language

Bark's menus, buttons and messages come in English, German and Spanish. An admin picks the language in **Settings → Appearance → Bark's language**, for everyone who edits the site:

```yaml
site:
  language: es   # en, de or es
```

Without it ("Each person's browser"), everyone sees their browser's language, or English when Bark doesn't have that language. The sign-in page always follows the browser, because the configuration can't be read before signing in. Your site's content is never translated: this only changes Bark itself. Settings is translated too. Only the messages about mistakes in `bark.config.yml` itself stay in English.

### Labels in more than one language

The labels and hints you write in `bark.config.yml` can follow Bark's language too. Write one text per language instead of one text:

```yaml
collections:
  - name: posts
    label: { en: Blog posts, es: Artículos, de: Artikel }
    folder: posts
    fields:
      - { name: title, label: { en: Title, es: Título }, type: string, hint: { en: Shown on the page, es: Se ve en la página } }
      - { name: draft, label: Draft, type: boolean, badge: { yes: { en: Draft, es: Borrador } } }
```

- This works for a collection's, page's, field's and section type's `label`, `label_singular`, `hint`, the `label` of an option written as `{ label, value }`, and a badge's `yes` and `no`.
- A plain text is the same in every language, so you can translate one label at a time.
- Each editor reads the text in Bark's language for them. When a label doesn't have it, the content language is used (`site.content_language`, English when it isn't set), then the first language written. A code with a region finds the label without one: with `content_language: es-AR`, an `es` label is used when there is no `es-AR`.
- Any language code works as a key, not only the three Bark speaks.
- Settings shows a label written this way read-only and keeps it as it is; change it in **Settings → Configuration file**.

## Your content's language, and right-to-left text

Tell Bark which language the content is written in, and its fields follow that language: Arabic, Hebrew, Persian and Urdu are typed right to left, and the browser spellchecks in the right language. An admin picks it in **Settings → Appearance → Content language**, from a list or as a code under **Another language…**. Without it, the content is English.

```yaml
site:
  content_language: ar   # any language code: ar, he, fa, ur, es, pt-BR…
```

- Titles, text boxes and the formatted editor are typed in that direction. The toolbars, labels and buttons stay in Bark's own language and direction.
- In a page in several languages, each language's column has its own direction, so English and Arabic sit side by side, each the right way round.
- English is the default and isn't written to the file; choosing English again in Settings takes the line out.
- Writing patterns use it when it's set and `writing.language` isn't (`content_language: es-AR` checks Spanish). The English default doesn't turn on the English patterns by itself.
- The saved files don't change: Markdown has no direction of its own, so the site decides how to show it (`<html lang="ar" dir="rtl">`).
- Bark's own menus aren't available in Arabic or Hebrew yet.
