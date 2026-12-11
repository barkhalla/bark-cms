@F007 @ui
Feature: Collection settings with sections, a field table and a confirm dialog
  Spec: specs/007-settings-layout/spec.md

  Background:
    Given the default blog configuration
    And the "posts" collection contains:
      | slug          | title         | date       | draft |
      | hello-hamburg | Hello Hamburg | 2026-11-01 | false |
    And the editor opens "/settings/collections/posts" in the browser

  @US1
  Scenario: Three sections you can tell apart
    Then they see the sections "Collection, Fields, Danger zone"

  @US2
  Scenario: Fields are a table
    Then the field table lists:
      | Title | title | Short text |
      | Date  | date  | Date       |
      | Draft | draft | Yes / no   |
      | Body  | body  | Markdown   |

  @US2
  Scenario: Editing a field in its row
    When they open the field "Date"
    And they fill in "Label" with "Published on" in the "Date" editor
    And they press "Save" in the "Date" editor
    Then the field table lists "Published on" with key "date"

  @US3
  Scenario: Removing a field asks first, and Cancel keeps it
    When they open the field "Draft"
    And they choose "Remove field…" in the "Draft" editor
    Then a dialog asks "Remove “Draft”?"
    And the dialog says "Existing entries keep their values"
    When they choose "Cancel" in the dialog
    Then there is no dialog
    And the field table has "Draft"

  @US3
  Scenario: Confirming removes the field, entries keep their values
    When they open the field "Draft"
    And they choose "Remove field…" in the "Draft" editor
    And they choose "Remove field" in the dialog
    Then there is no dialog
    And the field table has no "Draft"
    And the file "posts/hello-hamburg.md" still has "draft" set to "false"

  @US3 @js
  Scenario: With JavaScript the dialog is modal and Escape closes it
    When they open the field "Draft"
    And they choose "Remove field…" in the "Draft" editor
    Then a dialog asks "Remove “Draft”?"
    When they press Escape
    Then there is no dialog
    And the field table has "Draft"

  @US3
  Scenario: Removing the collection asks first
    When they choose "Remove collection…" in the danger zone
    Then a dialog asks "Remove “Blog posts”?"
    When they choose "Remove collection" in the dialog
    Then the configuration has no collection "posts"
