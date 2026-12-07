@F001 @US2
Feature: Create an entry
  Editors fill in a form generated from the config and get a Markdown file.
  Spec: specs/001-content-collections/spec.md — User Story 2

  Background:
    Given the default blog configuration

  Scenario: Creating a post writes a Markdown file named after the title
    When the editor creates a "posts" entry with:
      | title | Über Hamburg |
      | date  | 2026-12-07   |
      | body  | Moin!        |
    Then the file "posts/ueber-hamburg.md" exists
    And its frontmatter has "title" set to "Über Hamburg"
    And its frontmatter has "date" set to "2026-12-07"
    And its body is "Moin!"

  Scenario: An existing entry is never overwritten
    Given the "posts" collection contains:
      | slug          | title         | date       |
      | hello-hamburg | Hello Hamburg | 2026-11-01 |
    When the editor creates a "posts" entry with:
      | title | Hello Hamburg |
      | date  | 2026-12-07    |
    Then the entry is saved as "hello-hamburg-2"
    And the file "posts/hello-hamburg.md" still has "date" set to "2026-11-01"

  Scenario: A required field is missing
    When the editor creates a "posts" entry with:
      | date | 2026-12-07 |
    Then the form shows the error "Title is required"
    And the "posts" folder is empty
