# Contract: `bark.config.yml`

Located in the content root (`BARK_ROOT`).

```yaml
collections:
  - name: posts            # required, ^[a-z0-9-]+$
    label: Blog posts      # optional
    folder: posts          # required, relative path
    fields:
      - { name: title, label: Title, type: string, required: true }
      - { name: date,  label: Date,  type: date,   required: true }
      - { name: draft, label: Draft, type: boolean }
      - { name: body,  label: Body,  type: markdown }
```

## Resulting file — `posts/ueber-hamburg.md`

```markdown
---
title: Über Hamburg
date: 2026-12-07
draft: false
---
Moin!
```

## Errors (shown to the user, never as a stack trace)
| Problem | Message |
|---|---|
| file missing | `Config file not found: <path>` |
| no collections | `Config must define at least one collection` |
| unknown type | `Field "<field>" in collection "<name>" has unknown type "<type>"` |
| missing folder | `Collection "<name>" needs a folder` |
| two markdown fields | `Collection "<name>" can only have one markdown field` |
| reserved name *(added in 002)* | `The collection name "settings" is reserved` |
| duplicate field *(added in 002)* | `Field "<field>" is defined twice in collection "<name>"` |
| bad field name *(added in 002)* | `Field name "<field>" in collection "<name>" may only use letters, digits, "_" and "-"` |
| select without options *(added in 008)* | `Field "<field>" in collection "<name>" needs options` |
| unknown shared list *(added in 008)* | `Field "<field>" in collection "<name>" uses the list "<list>", which is not defined` |
| duplicate option *(added in 008)* | `Field "<field>" in collection "<name>" lists "<option>" twice` |
| image field without media *(added in 009)* | `Collection "<name>" has an image field: set the media folder in Settings (media: folder and url)` |
| media folder outside the root *(added in 009)* | `The media folder must stay inside the content root` |
| `site.live_reload` not a boolean *(added in 012)* | `site.live_reload must be true or false` |

## Added in 008 and 009

```yaml
lists:                       # optional, shared options (008)
  platforms: [Steam, itch.io, Switch]

media:                       # required as soon as a field has type: image (009)
  folder: public/media       # inside the content root
  url: /media                # "/…" or "https://…", where the site serves the folder

collections:
  - name: posts
    folder: posts
    fields:
      - { name: game, type: select, options: [Dimenshaper, Hexactly] }       # → game: Hexactly
      - { name: platforms, type: select, options: platforms, multiple: true } # → platforms: [Steam, Switch]
      - { name: cover, type: image, preview: true }                          # → cover: /media/cover.png
```

`media` is a reserved collection name (the Media page).

## Added in 012

```yaml
site:                        # optional
  live_reload: true          # open pages of the site reload on a new deploy; off when missing
```

## Added in 037

```yaml
collections:
  - name: packs
    folder: content/packs
    extension: json          # md (default), json, yml or yaml; Sveltia's `format:` is read when it is missing
```

| Problem | Message |
|---|---|
| unknown extension | `Collection "<name>": the extension must be md, json, yml or yaml` |
| two markdown fields | only for `md`: JSON and YAML entries keep markdown fields as keys |

## Added in 038

```yaml
storage:
  bucket: feely-packs
  private: true      # no public_url; bucket fields store the object's key
```

| Problem | Message |
|---|---|
| private with a public_url | `storage: a private bucket has no public_url; remove it, or remove private: true` |
| neither | `storage needs the public_url the site serves the files from, e.g. https://media.example.com, or private: true for files the site hands out itself` |
| private not a boolean | `storage: private must be true or false` |
