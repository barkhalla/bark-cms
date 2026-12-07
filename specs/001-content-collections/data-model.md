# Data Model: Content Collections

## Config
| Attribute | Type | Rules |
|---|---|---|
| collections | Collection[] | at least one; names unique |

## Collection
| Attribute | Type | Rules |
|---|---|---|
| name | string | `^[a-z0-9-]+$`, used in URLs |
| label | string | shown in UI; defaults to name |
| folder | string | relative to content root; must not contain `..` |
| fields | Field[] | at least one; names unique; at most one `markdown` |

## Field
| Attribute | Type | Rules |
|---|---|---|
| name | string | frontmatter key |
| label | string | defaults to name |
| type | `string` \| `text` \| `date` \| `boolean` \| `markdown` | |
| required | boolean | default false; ignored for `boolean` |

## Entry
| Attribute | Type | Notes |
|---|---|---|
| slug | string | file name without `.md`; immutable after creation |
| data | Record<string, unknown> | full frontmatter, including keys not in config |
| body | string | content after frontmatter (the `markdown` field) |
| title | string | `data.title`, or first `string` field, or slug |
| error | string? | set when the file could not be parsed (edge case "broken file") |

## State transitions
`(none) --create--> exists --update--> exists --delete--> (none)`
