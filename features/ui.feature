@ui
Feature: The real UI works without JavaScript
  The same journeys as US1–US3, but through a real browser with JavaScript
  turned off (FR-012). Slower, so these run separately: npm run test:ui

  Background:
    Given the default blog configuration
    And the "posts" collection contains:
      | slug          | title         | date       |
      | hello-hamburg | Hello Hamburg | 2026-11-01 |

  Scenario: Creating a post through the form
    Given the editor is on the "Blog posts" page in the browser
    When they click "New entry"
    And they fill in "Title" with "Über Hamburg"
    And they fill in "Date" with "2026-12-07"
    And they fill in "Body" with "Moin!"
    And they press "Save"
    Then the file "posts/ueber-hamburg.md" exists
    And the page shows "Saved"

  Scenario: Editing a post through the form
    Given the editor is on the "Blog posts" page in the browser
    When they click "Hello Hamburg"
    And they fill in "Title" with "Moin Hamburg"
    And they press "Save"
    Then the file "posts/hello-hamburg.md" exists
    And its frontmatter has "title" set to "Moin Hamburg"

  @F003 @US5
  Scenario: Local mode needs no sign-in
    Given the editor opens "/settings/collections" in the browser
    Then the page shows "New collection"
