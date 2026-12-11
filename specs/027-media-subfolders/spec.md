# Feature Specification: Files in subfolders of the media folder

**Feature Branch**: `027-media-subfolders`

**Created**: 2026-12-11

**Status**: Implemented

**Input**: emotionalproducer keeps its uploads in `static/uploads/my-work/`, `solution/`, `safe-space/`… In Bark they had no preview and `bark check` reported them as not in the media folder. "media subfolders you can do now".

## Decisions

- The media folder is read with every subfolder. A file's name is its path inside the folder: `my-work/alien.mp3`, stored as `/uploads/my-work/alien.mp3`.
- Every part of the name must be a plain name: no `..`, no hidden files or folders, no empty parts, at most six levels.
- New uploads still go to the media folder itself; choosing a folder is for later.
- On GitHub, one request reads the branch's whole tree (`git/trees/<branch>?recursive=1`) instead of one per folder.
- The Media page shows files that aren't images by their type ("MP3") instead of a broken picture.

## User Scenarios & Testing *(mandatory)*

1. **Given** `heroes/eytran.png` in the media folder, **Then** the Media page lists it with the entries that use it, the entry shows its preview and the list its miniature.
2. **When** a field is set to `/media/heroes/eytran.png`, **Then** saving accepts it; a file that isn't there is still refused.
3. **When** the content is checked, **Then** files in subfolders count as there.
4. **When** an admin removes an unused file in a subfolder, **Then** it is deleted.
5. **Then** names with `..`, hidden parts or empty parts are never read.

Tests: `features/media-subfolders.feature` (local and GitHub), `features/ui-media-subfolders.feature`.
