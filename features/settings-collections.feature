@F002
Feature: Manage collections in Settings
  Spec: specs/002-schema-editor/spec.md — User Stories 1 and 5

  Background:
    Given the default blog configuration

  @US1
  Scenario: Adding a collection by label
    When the editor adds a collection labelled "Games"
    Then the configuration has a collection "games" with folder "games"
    And the "games" collection has the fields:
      | name  | type     | required |
      | title | string   | yes      |
      | body  | markdown | no       |
    When the editor opens the CMS
    Then they see the collections:
      | Blog posts |
      | Pages      |
      | Games      |

  @US1
  Scenario: Collection names must be unique
    When the editor adds a collection labelled "Posts"
    Then the settings form shows the error 'A collection named "posts" already exists'

  @US5
  Scenario: Changing a label keeps the URL
    When the editor changes the label of "pages" to "Static pages"
    And the editor opens the CMS
    Then they see the collections:
      | Blog posts   |
      | Static pages |
    And the configuration has a collection "pages" with folder "pages"

  @US5
  Scenario: Removing a collection keeps its files
    Given the "pages" collection contains:
      | slug  | title |
      | about | About |
    When the editor removes the collection "pages" and confirms
    And the editor opens the CMS
    Then they see the collections:
      | Blog posts |
    And the file "pages/about.md" exists

  @US5
  Scenario: Changing the folder moves the files
    Given the "posts" collection contains:
      | slug          | title         | date       |
      | hello-hamburg | Hello Hamburg | 2026-11-01 |
    When the editor changes the folder of "posts" to "blog"
    Then the file "blog/hello-hamburg.md" exists
    And the file "posts/hello-hamburg.md" does not exist
    When the editor opens the "posts" collection
    Then they see the entries in this order:
      | Hello Hamburg |

  @US5
  Scenario: Moving into a folder that has files is refused
    Given the "posts" collection contains:
      | slug          | title         | date       |
      | hello-hamburg | Hello Hamburg | 2026-11-01 |
    And the file "blog/other.md" contains "hello"
    When the editor changes the folder of "posts" to "blog"
    Then the settings form shows the error 'Folder "blog" already contains files'
    And the file "posts/hello-hamburg.md" exists
