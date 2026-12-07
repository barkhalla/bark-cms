@F001 @US3
Feature: Edit an entry without losing data
  Only what the editor changed is updated; everything else in the file survives.
  Spec: specs/001-content-collections/spec.md — User Story 3

  Background:
    Given the default blog configuration
    And the "posts" collection contains:
      | slug          | title         | date       |
      | hello-hamburg | Hello Hamburg | 2026-11-01 |

  Scenario: Changing the title keeps the file name
    When the editor changes "hello-hamburg" in "posts" to:
      | title | Moin Hamburg |
    Then the file "posts/hello-hamburg.md" exists
    And its frontmatter has "title" set to "Moin Hamburg"

  Scenario: Frontmatter the CMS doesn't know about is preserved
    Given the entry "posts/hello-hamburg" also has "seo_image" set to "/img/elbe.jpg"
    When the editor changes "hello-hamburg" in "posts" to:
      | body | A new body |
    Then the file "posts/hello-hamburg.md" exists
    And its frontmatter has "seo_image" set to "/img/elbe.jpg"
    And its body is "A new body"
