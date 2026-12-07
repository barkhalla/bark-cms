@F001 @US1
Feature: Browse collections and entries
  Editors see the collections from the config and the entries inside them,
  so they know what content exists.
  Spec: specs/001-content-collections/spec.md — User Story 1

  Background:
    Given the default blog configuration

  Scenario: Collections are listed by their labels
    When the editor opens the CMS
    Then they see the collections:
      | Blog posts |
      | Pages      |

  Scenario: Entries are sorted newest first
    Given the "posts" collection contains:
      | slug             | title            | date       |
      | hello-hamburg    | Hello Hamburg    | 2026-11-01 |
      | winter-is-coming | Winter is coming | 2026-12-01 |
    When the editor opens the "posts" collection
    Then they see the entries in this order:
      | Winter is coming |
      | Hello Hamburg    |

  Scenario: An empty collection shows an empty state
    When the editor opens the "posts" collection
    Then they see no entries
    And they are invited to create the first entry

  Scenario: A broken file does not break the list
    Given the "posts" collection contains:
      | slug          | title         | date       |
      | hello-hamburg | Hello Hamburg | 2026-11-01 |
    And the file "posts/broken.md" contains malformed frontmatter
    When the editor opens the "posts" collection
    Then they see 2 entries
    And the entry "broken" is marked as unreadable
