# Implementation Plan: Collection Menu

**Branch**: `006-collection-menu` | **Date**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

## Summary

A new `CollectionMenu.svelte` built on `<details>` and `<summary>`: the browser handles open/close, keyboard and focus without any script. `<summary>` is styled like a select (label + chevron, 1px black border), and the open list is an absolutely positioned panel of links with `aria-current="page"` on the current collection. A small `$effect` adds the JS niceties: Escape and click-outside close it. The layout renders the menu when `collections.length >= 4` (`MENU_FROM = 4`), otherwise the existing links.

## Constitution Check

| Principle | How | Status |
|---|---|---|
| V. Simple, progressive, accessible | `<details>` works without JS; real links; current item marked with `aria-current` | ✅ |
| III. Spec → Scenario → Code | `features/collection-menu.feature` (`@ui`, one `@js` scenario) | ✅ |

## Structure

```text
src/lib/components/CollectionMenu.svelte   the menu
src/routes/+layout.svelte                  links ≤ 3, menu ≥ 4
features/collection-menu.feature
```
