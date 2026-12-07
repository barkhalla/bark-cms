@F003
Feature: Two people editing at the same time
  Spec: specs/003-access-control/spec.md — Edge case "Two people edit the same entry", FR-206
  Runs on disk and on GitHub.

  Background:
    Given the default blog configuration
    And the "posts" collection contains:
      | slug          | title         | date       |
      | hello-hamburg | Hello Hamburg | 2026-11-01 |

  Scenario: The second save does not overwrite the first
    Given the editor opened "hello-hamburg" in "posts"
    And someone else changes the title of "posts/hello-hamburg" to "Moin from Ben"
    When the editor changes "hello-hamburg" in "posts" to:
      | title | Moin from Ana |
    Then the form shows the error "This entry was changed by someone else — reload to see the latest version"
    And the file "posts/hello-hamburg.md" still has "title" set to "Moin from Ben"
