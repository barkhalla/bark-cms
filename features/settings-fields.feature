@F002
Feature: Manage fields in Settings
  Spec: specs/002-schema-editor/spec.md — User Stories 2, 3 and 4

  @US2
  Scenario: Adding a field suggests its key from the label
    Given the default blog configuration
    When the editor adds a "string" field labelled "Steam link" to "posts"
    Then the "posts" collection has a field "steam_link" of type "string"

  @US2
  Scenario: Moving a field changes the form order
    Given the default blog configuration
    When the editor moves the field "body" of "posts" up
    Then the fields of "posts" are in this order:
      | title |
      | date  |
      | body  |
      | draft |

  @US2
  Scenario: Only one markdown field per collection
    Given the default blog configuration
    When the editor adds a "markdown" field labelled "Notes" to "posts"
    Then the settings form shows the error 'Collection "posts" can only have one markdown field'

  @US3
  Scenario: Removing a field keeps existing data
    Given the example site configuration
    And the "posts" collection contains:
      | slug          | title         | date       | summary    |
      | hello-hamburg | Hello Hamburg | 2026-11-01 | First post |
    When the editor removes the field "summary" from "posts" and confirms
    Then the "posts" form no longer shows "Summary"
    And the file "posts/hello-hamburg.md" still has "summary" set to "First post"

  @US4
  Scenario: Renaming a key rewrites existing entries
    Given the example site configuration
    And the "posts" collection contains:
      | slug          | title         | date       | summary    |
      | hello-hamburg | Hello Hamburg | 2026-11-01 | First post |
    When the editor renames the field "summary" of "posts" to "excerpt"
    Then the "posts" collection has a field "excerpt" of type "text"
    And the file "posts/hello-hamburg.md" still has "excerpt" set to "First post"
    And the file "posts/hello-hamburg.md" has no "summary"

  @US4
  Scenario: Renaming onto a key that entries already use is refused
    Given the example site configuration
    And the "posts" collection contains:
      | slug          | title         | date       | summary    | excerpt |
      | hello-hamburg | Hello Hamburg | 2026-11-01 | First post | Old     |
    When the editor renames the field "summary" of "posts" to "excerpt"
    Then the settings form shows the error 'Can't rename: 1 entry already has "excerpt" (hello-hamburg)'
    And the file "posts/hello-hamburg.md" still has "summary" set to "First post"
