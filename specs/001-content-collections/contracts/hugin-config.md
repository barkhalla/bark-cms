# Contract: `hugin.config.yml`

Located in the content root (`HUGIN_ROOT`).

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
