@F044
Feature: A date and time field
  For events and scheduled posts. The editor picks a date and a time; Bark
  stores the time as they see it, with no time zone conversion.
  Spec: specs/044-datetime/spec.md

  Background:
    Given the configuration file contains:
      """
      collections:
        - name: events
          label: Events
          folder: events
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: starts, label: Starts, type: datetime }
      """

  Scenario: A new event stores its date and time
    When the editor creates a "events" entry with:
      | title  | Hafenkonzert     |
      | starts | 2026-12-20T19:30 |
    Then the file "events/hafenkonzert.md" has the line "starts: 2026-12-20T19:30:00"

  Scenario: Changing the time keeps the file's offset
    Given the file "events/konzert.md" contains:
      """
      ---
      title: Konzert
      starts: 2026-12-20T19:30:00+01:00
      ---
      """
    When the editor changes "konzert" in "events" to:
      | starts | 2026-12-20T20:00 |
    Then the file "events/konzert.md" has the line "starts: 2026-12-20T20:00:00+01:00"

  Scenario: A time written another way is kept when it doesn't change
    Given the file "events/konzert.md" contains:
      """
      ---
      title: Konzert
      starts: 2026-12-20 19:30:45
      ---
      """
    When the editor changes "konzert" in "events" to:
      | title  | Konzert!         |
      | starts | 2026-12-20T19:30 |
    Then the file "events/konzert.md" has the line "starts: 2026-12-20 19:30:45"

  Scenario: Something that isn't a date and time is refused
    When the editor creates a "events" entry with:
      | title  | Konzert  |
      | starts | tomorrow |
    Then the form shows the error "Starts must be a date and time (YYYY-MM-DD HH:MM)"

  Scenario: The list is newest first by date and time
    Given the "events" collection contains:
      | slug  | title | starts              |
      | early | Early | 2026-12-20T09:00:00 |
      | late  | Late  | 2026-12-20T21:00:00 |
    When the editor opens the "events" collection
    Then they see the entries in this order:
      | Late  |
      | Early |

  Scenario: The check finds a broken date and time
    Given the file "events/broken.md" contains:
      """
      ---
      title: Broken
      starts: next friday
      ---
      """
    When the content is checked
    Then the check has 1 problem

  Scenario: A wrong default is explained
    Given the configuration file contains:
      """
      collections:
        - name: events
          folder: events
          fields:
            - { name: starts, label: Starts, type: datetime, default: soon }
      """
    When the editor opens the CMS
    Then they see the configuration error "Field "starts" in collection "events": the default must be a date and time (YYYY-MM-DDTHH:MM)"

  @ui
  Scenario: The browser's date and time picker shows and saves it
    Given the file "events/konzert.md" contains:
      """
      ---
      title: Konzert
      starts: 2026-12-20T19:30:00+01:00
      ---
      """
    When the editor opens "/events/konzert" in the browser
    Then the "Starts" picker shows "2026-12-20T19:30"
    When they fill in "Starts" with "2026-12-21T18:00"
    And they press "Save"
    Then the file "events/konzert.md" has the line "starts: 2026-12-21T18:00:00+01:00"
