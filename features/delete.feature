@F001 @US4
Feature: Delete an entry
  Spec: specs/001-content-collections/spec.md — User Story 4

  Background:
    Given the default blog configuration
    And the "posts" collection contains:
      | slug             | title            | date       |
      | hello-hamburg    | Hello Hamburg    | 2026-11-01 |
      | winter-is-coming | Winter is coming | 2026-12-01 |

  Scenario: Deleting after confirming removes only that entry
    When the editor deletes "hello-hamburg" from "posts" and confirms
    Then the file "posts/hello-hamburg.md" does not exist
    And opening the "posts" collection shows only "Winter is coming"

  Scenario: Deleting without confirming does nothing
    When the editor deletes "hello-hamburg" from "posts" without confirming
    Then the file "posts/hello-hamburg.md" exists
