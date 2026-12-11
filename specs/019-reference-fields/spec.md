# Feature Specification: Reference Fields

**Feature Branch**: `019-reference-fields`

**Created**: 2026-12-11

**Status**: Implemented

**Input**: Issue #23, left open from 008: "a `reference` type that points to entries of another collection (e.g. a character's home location)". The user chose to build it before 0.1.0.

## Decisions

- Stored value: the entry's slug (its file name without `.md`), which a static site can use to find the entry; a list with `multiple: true`.
- The editor picks by title; choices are A–Z by title.
- A renamed or deleted entry is never silently dropped: the old slug stays and shows as "(missing)" (as select values outside the options, FR-803).
- A collection that a reference points to can't be removed in Settings.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Pointing to an entry (Priority: P1)

1. **Given** `home: { type: reference, collection: locations }`, **Then** the form offers the locations by title, A–Z.
2. **When** the editor picks "The Shire", **Then** the file stores `home: the-shire`.
3. **When** a value that is not a location is submitted, **Then** "Home must be one of the Locations entries".
4. **Given** an entry whose `home` points to a deleted location, **When** it is saved, **Then** the value stays.

### User Story 2 - Several entries (Priority: P2)

1. **Given** `multiple: true`, **Then** the form shows checkboxes and stores a list of slugs, A–Z by title.

### User Story 3 - Settings and config (Priority: P2)

1. **Given** a reference to an unknown collection, **Then** the configuration error names the field and the collection.
2. **When** the admin removes a collection others point to, **Then** it is refused, naming the fields.
3. **When** the admin adds a field of type "Entry from a collection", **Then** Settings asks for the collection ("Entries from") and writes `collection:`; changing the type drops it.
4. `bark check` reports references to missing entries.

## Requirements *(mandatory)*

- **FR-1901**: `type: reference` needs `collection:` naming a collection of the config; `multiple: true` is allowed.
- **FR-1902**: Forms list the target's readable entries, A–Z by title; the target collection is read once per form.
- **FR-1903**: Saves accept a slug of the target, or the value the entry already has.
- **FR-1904**: Removing a collection that a reference points to is refused.
- **FR-1905**: `bark check` reports slugs that are not entries of the target.
