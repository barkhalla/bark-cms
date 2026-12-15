# 044 · A date and time field

Issue #78. Only `date` existed. Events, scheduled posts and anything sorted within a day need a time. Decap and Sveltia call it `datetime`, so their configurations move over.

## Decisions (2026-12-15)

- **Stored as the editor sees it**, without an offset: `2026-12-20T19:30:00`. A concert in Hamburg is at 19:30 there whatever the editor's computer says, and static site generators read the value as local time. Seconds are written (`:00`) because some generators don't read a time without them.
- **A value already in the file keeps its style:** offset (`+01:00`, `Z`), seconds and a space instead of `T`. Changing the time replaces only the date and minutes; an unchanged value isn't touched (031).
- **The control is `<input type="datetime-local">`**: no JavaScript, the browser's own picker, no time zone. A value with `Z` shows as written, not converted.
- **Not now:** `timezone:` on a field or the site, `default: now`, a time-only field, Decap's `format`/`date_format`/`time_format`/`picker_utc`. Later if asked.

## Requirements

- FR-4401 `type: datetime` (Settings: "Date and time"). A `default` must be a date and time.
- FR-4402 The form shows a date and time picker; the details column holds it like a date.
- FR-4403 A save writes `YYYY-MM-DDTHH:MM:SS`, keeping an existing value's separator, seconds and offset as above; anything else is refused with "{field} must be a date and time (YYYY-MM-DD HH:MM)".
- FR-4404 Without `sort` (043), a collection whose first date-like field is a `datetime` lists newest first by it. The list shows `2026-12-20 19:30`. `sort` and `{{hour}}`/`{{minute}}` in `slug` use it.
- FR-4405 `bark check` reports a value that isn't a date and time.

## Tests

`features/datetime.feature` (@F044), local and GitHub mode, one @ui scenario with the picker.
