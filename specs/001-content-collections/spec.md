# Feature Specification: Content Collections

**Feature Branch**: `001-content-collections`

**Created**: 2026-12-07

**Status**: Ready for planning

**Input**: User description: "A small git-based CMS in the spirit of Pages CMS / Sveltia CMS. Editors pick a collection (for example blog posts), see its entries, and create, edit and delete them through forms generated from a config file. Content is stored as Markdown files with frontmatter so it can live in a git repo next to a static site."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse collections and entries (Priority: P1)

An editor opens the CMS and sees the collections defined in the configuration (for example "Blog posts" and "Pages"). Choosing a collection shows its entries with their titles, newest first.

**Why this priority**: Without seeing what exists, nothing else is usable. This alone already replaces "open the folder in a file browser".

**Independent Test**: Put a config with one collection and two Markdown files in a content folder; the editor sees both titles in the right order.

**Acceptance Scenarios**:

1. **Given** a configuration with the collections "Blog posts" and "Pages", **When** the editor opens the CMS, **Then** both collections are listed by their labels.
2. **Given** the "Blog posts" collection contains "Hello Hamburg" dated 2026-11-01 and "Winter is coming" dated 2026-12-01, **When** the editor opens "Blog posts", **Then** the entries are listed as "Winter is coming", then "Hello Hamburg".
3. **Given** the "Blog posts" folder is empty or does not exist yet, **When** the editor opens "Blog posts", **Then** an empty state invites them to create the first entry.

---

### User Story 2 - Create an entry (Priority: P1)

The editor clicks "New entry", fills in a form whose fields come from the configuration, and saves. A new Markdown file appears in the collection's folder, named after the title.

**Why this priority**: Creating content is the core job of a CMS; together with Story 1 this is the MVP.

**Independent Test**: Submit the form for a collection and check that a correctly named file with the expected frontmatter and body exists.

**Acceptance Scenarios**:

1. **Given** the "Blog posts" collection has the fields Title, Date, Draft and Body, **When** the editor creates an entry titled "Über Hamburg" dated 2026-12-07 with the body "Moin!", **Then** a file `posts/ueber-hamburg.md` exists with that title and date in its frontmatter and "Moin!" as its body.
2. **Given** an entry with the slug `hello-hamburg` already exists, **When** the editor creates another entry titled "Hello Hamburg", **Then** it is saved as `hello-hamburg-2` and the existing entry is unchanged.
3. **Given** Title is a required field, **When** the editor saves without a title, **Then** nothing is written and the form shows "Title is required".

---

### User Story 3 - Edit an entry without losing data (Priority: P2)

The editor opens an existing entry, changes some fields and saves. Only what they changed is updated; anything else in the file, including frontmatter keys the CMS does not know about, stays as it was.

**Why this priority**: Editing is essential, but the "don't destroy hand-written data" guarantee is what makes a git-based CMS trustworthy alongside developers editing the same files.

**Independent Test**: Edit one field of a file that also contains an unconfigured key and check the key is still present afterwards.

**Acceptance Scenarios**:

1. **Given** the entry "Hello Hamburg" exists, **When** the editor changes its title to "Moin Hamburg" and saves, **Then** the file has the new title and keeps its original file name.
2. **Given** the entry "Hello Hamburg" has a frontmatter key `seo_image` that is not in the configuration, **When** the editor changes the body and saves, **Then** `seo_image` is still present with its original value.

---

### User Story 4 - Delete an entry (Priority: P3)

The editor deletes an entry they no longer need, after confirming.

**Why this priority**: Useful but rare, and files can always be removed by hand or restored from git.

**Independent Test**: Delete one entry and check that its file is gone and the other entries remain.

**Acceptance Scenarios**:

1. **Given** the entries "Hello Hamburg" and "Winter is coming" exist, **When** the editor deletes "Hello Hamburg" and confirms, **Then** its file is removed and "Winter is coming" is still listed.

---

### Edge Cases

- **Unsafe paths**: An entry identifier containing `..` or a path separator is rejected; nothing outside the collection folder is ever read or written.
- **Broken file**: A Markdown file with malformed frontmatter is still listed (by file name) and marked as unreadable instead of breaking the whole list.
- **Invalid configuration**: A missing config file, an unknown field type or a collection without a folder shows an error naming the problem.
- **Unknown collection or entry**: Opening a collection or entry that does not exist shows a "not found" page.
- **Titles that produce no slug** (e.g. only emoji): the entry is saved as `untitled`, following the duplicate rule.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST read collections and their fields from a single configuration file in the content root.
- **FR-002**: System MUST support the field types: short text, long text, date, yes/no, and Markdown body (at most one per collection).
- **FR-003**: System MUST list a collection's entries by title, sorted by date (newest first) when the collection has a date field, otherwise alphabetically by title.
- **FR-004**: System MUST store each entry as one Markdown file with frontmatter for all fields except the Markdown body, which becomes the file content.
- **FR-005**: System MUST derive the file name from the title: lower case, German umlauts transliterated (ä→ae, ö→oe, ü→ue, ß→ss), other accents removed, anything else non-alphanumeric replaced by single hyphens.
- **FR-006**: System MUST NOT overwrite an existing entry when creating; it appends `-2`, `-3`, … to the file name instead.
- **FR-007**: System MUST validate required fields and show a message per missing field without writing anything.
- **FR-008**: System MUST preserve frontmatter keys that are not described in the configuration when editing.
- **FR-009**: System MUST keep an entry's file name when its title changes.
- **FR-010**: System MUST ask for confirmation before deleting an entry.
- **FR-011**: System MUST refuse entry identifiers that could address files outside the collection folder.
- **FR-012**: All create, edit and delete flows MUST work without client-side JavaScript.

### Key Entities

- **Configuration**: The list of collections. Lives in the content root.
- **Collection**: A named group of entries with a label, a folder relative to the content root, and an ordered list of fields.
- **Field**: Name, label, type, and whether it is required.
- **Entry**: One Markdown file in a collection folder; identified by its slug (file name without extension); holds field values plus any extra frontmatter.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An editor who has never used the CMS can create and save a new blog post in under 2 minutes.
- **SC-002**: 100% of the acceptance scenarios in this spec pass as automated tests.
- **SC-003**: Editing any entry through the CMS changes no frontmatter key the editor did not touch (verified across all scenarios).
- **SC-004**: A collection with 500 entries lists in under 1 second on a typical laptop.

## Assumptions

- Single editor, running the CMS locally or on a trusted internal host; authentication and git commit/push are out of scope for this feature (git is used by the editor outside the CMS).
- Dates are calendar dates without time zones, stored as `YYYY-MM-DD`.
- Media uploads, rich-text toolbars, drafts/preview workflows and multi-language content are out of scope for v1.
- The title of an entry is the field named `title`; if a collection has none, the first short-text field is used.
