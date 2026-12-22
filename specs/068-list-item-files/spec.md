# Feature Specification: Files and buttons in every item of a list

**Feature Branch**: `068-list-item-files`

**Created**: 2026-12-22

**Status**: Implemented

**Input**: A colleague of Manuel's (2026-12-22), testing Floating Polaroids' chapters: a picture added to a question sometimes didn't stay, or showed up on another question. Found while checking it on a copy of the game's content:

- A file uploaded into any item of a list but the first was received and then dropped: the JSON kept the old path, the save said it worked, and the file was sometimes left in the media folder with nothing using it. Choosing a file already in Media worked.
- The buttons of a list inside an item (Floating Polaroids' "Add wrong answer") did nothing in any item but the first.
- After Save, a file field kept showing the file picked on this device, so it looked saved; after moving or removing an item, that leftover showed on another item.

The first two came from one mistake, repeated in the two places that follow a path like `questions.2.photo` down the lists (since 022).

## Decisions

- Fixes only; nothing in the configuration or the files changes.
- After a save, a file field shows what was saved, not what was picked before.

## User Scenarios & Testing *(mandatory)*

1. **Given** a page with three questions, **When** a picture is uploaded into the second or the third and saved, **Then** that question holds the picture and the others don't change.
2. **Given** the third question, **When** "Add wrong answer" or a wrong answer's Remove is pressed, **Then** that question's wrong answers change.
3. **Given** a picture uploaded into question 2, **When** it is saved with JavaScript, **Then** question 2 shows the saved picture.
4. **Given** a picture uploaded into question 3, **When** question 3 is moved up and saved, **Then** question 2 shows the new picture and question 3 its own.

## Requirements *(mandatory)*

- **FR-6801** A file uploaded into any item of a list, at any depth, is saved in that item.
- **FR-6802** The buttons of a list inside an item work in every item.
- **FR-6803** After a save, file fields show the saved values.

Tests: `features/list-item-files.feature`, `features/ui-list-item-files.feature`.
