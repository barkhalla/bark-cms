@ui @F016
Feature: Saving and loading say what they are doing
  Spec: specs/016-save-states/spec.md

  Background:
    Given the default blog configuration
    And the "posts" collection contains:
      | slug          | title         | date       |
      | hello-hamburg | Hello Hamburg | 2026-11-01 |

  @US1 @js
  Scenario: Nothing changed, then something changed
    When the editor opens "/posts/hello-hamburg" in the browser
    Then the save status says "No unsaved changes"
    And the "Save" button is switched off
    When they fill in "Title" with "Moin Hamburg"
    Then the save status says "Unsaved changes"
    And the "Save" button is switched on

  @US1 @js
  Scenario: Saving shows at once, then Saved, then back to nothing changed
    Given the server answers saves after 1 second
    When the editor opens "/posts/hello-hamburg" in the browser
    And they fill in "Title" with "Moin Hamburg"
    And they press "Save" without waiting
    Then the save button says "Saving…" and is switched off
    And the save status says "Saving…"
    And the title field kept its width
    Then the save button says "Saved"
    And the save status says "Saved just now"
    And the file "posts/hello-hamburg.md" still has "title" set to "Moin Hamburg"
    Then within 4 seconds the save status says "No unsaved changes"

  @US1 @js
  Scenario: A save that can't reach the server keeps what was typed
    Given saves can't reach the server
    When the editor opens "/posts/hello-hamburg" in the browser
    And they fill in "Title" with "Moin Hamburg"
    And they press "Save" without waiting
    Then the save status says "Not saved. Nothing is lost."
    And there is a "Try again" button
    And the "Title" field still says "Moin Hamburg"

  @US2 @js
  Scenario: Opening a collection shows placeholder rows while it loads
    Given the server answers page data after 1 second
    When the editor opens "/" in the browser
    And they choose "Blog posts" in the sidebar without waiting
    Then the page shows the loading line and placeholder rows
    And then the page shows "Hello Hamburg"

  @US3
  Scenario: Without JavaScript Save is always on
    When the editor opens "/posts/hello-hamburg" in the browser
    Then the "Save" button is switched on
