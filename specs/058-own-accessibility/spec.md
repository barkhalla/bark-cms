# 058 · Bark's own screens, accessible

Decided 2026-12-16: Manuel asked for an accessibility check of Bark's own screens (keyboard, focus, contrast, screen readers), then "please fix all the audit findings". The audit ran axe (WCAG 2.0–2.2 A/AA and best practice) over every screen in Classic and Soft, light and dark, at 1440 and 390 px, plus keyboard walk-throughs and colour measurements. It found 21 problems; this feature fixes all of them.

## User stories

- **US1 · Where am I.** A screen-reader user hears the page they arrived at, can skip the sidebar, and finds one main heading and headings in order.
- **US2 · The keyboard goes where the eye goes.** Opening the phone menu moves into it and keeps the page behind out of reach; closing a dialog or a menu returns to what opened it; menus and toolbars move with the arrow keys.
- **US3 · Names match what is shown.** A voice-control user can say what a button shows ("Replace…", "H2"), and repeated buttons say which field they belong to.
- **US4 · Visible.** Field borders, focus on menu items, and placeholders have enough contrast in every look; motion stops when the computer asks for less.
- **US5 · Said once, when it changes.** The save status is one live region whose text changes; filters say how many results they show.

## Requirements

| # | Finding | Requirement |
|---|---|---|
| FR-5801 | 1 | Every page has its own title, most specific first, ending in "Bark": "Hello – Posts – Bark", "New entry – Posts – Bark", "Appearance – Settings – Bark", "Media – Bark". The home page is "Bark". |
| FR-5802 | 2 | Opening the phone menu moves the focus to its Close button. While it is open, the top bar and the main content are `inert`. Closing it, by Close, the scrim or Escape, returns the focus to Menu. |
| FR-5803 | 3, 20 | Soft has a `--field-border` for inputs, selects, textareas, the Markdown box and the quiet buttons' ring: at least 3:1 against the field and the page, light and dark. `--rule` stays for dividers. |
| FR-5804 | 4 | The image or file field's button is named by what it shows, then the field: "Replace… Cover", "Add an image… Cover". |
| FR-5805 | 5, 17 | A focused item in the file menu has the focus outline. The menu moves with ↑ ↓ Home End, one Tab stop; Tab closes it. |
| FR-5806 | 6 | Cancelling a Remove… dialog (Cancel or Escape) puts the focus back on the Remove… link that opened it. |
| FR-5807 | 7, 16 | The formatting toolbar's names start with what the buttons show: "H2 Heading", "H3 Subheading", "[1] Source". It is one Tab stop; ← → Home End move between its buttons. |
| FR-5808 | 8 | Placeholders use `--muted` in every look. |
| FR-5809 | 9 | "Skip to content" is the first thing Tab reaches, and goes to the main content. |
| FR-5810 | 10 | The media picker is a list of buttons with `aria-pressed`, not a listbox. |
| FR-5811 | 11, 12 | Every page has one level-1 heading (the Panes list too), and headings don't skip a level (Shared lists: "Add a list" is level 2; each list has a level-2 heading). |
| FR-5812 | 13 | The phone top bar is a `header` landmark. |
| FR-5813 | 14 | A field row in Settings says what its columns are: "Title, key title, Short text, required". |
| FR-5814 | 15 | Repeated buttons say their field: "Add item to Links", "Save field Title", "Remove field Title…", "Move field Title up". |
| FR-5815 | 18 | With reduced motion, the loading line, the placeholder rows and the Save spinner don't move. |
| FR-5816 | 19 | The sidebar filter and the media picker's search say how many results they show, in a polite status. |
| FR-5817 | 21 | The save status is one `role="status"` element that stays on the page; only its text changes. A failed save makes it assertive. |

## Not in this feature

Testing with real screen readers (VoiceOver, NVDA), forced colours, and the writing-patterns tip's colours: the audit couldn't check them, and they are noted for later.
