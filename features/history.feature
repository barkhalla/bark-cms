@F003 @US4 @github-only
Feature: Know who changed what
  Spec: specs/003-access-control/spec.md — User Story 4
  Every save is a commit authored by the signed-in person.

  Background:
    Given the default blog configuration
    And the "posts" collection contains:
      | slug          | title         | date       |
      | hello-hamburg | Hello Hamburg | 2026-11-01 |
    And the GitHub user "ana" named "Ana" has the "write" role

  Scenario: An edit is a commit by the editor
    Given "ana" is the signed-in person
    When the editor changes "hello-hamburg" in "posts" to:
      | title | Moin Hamburg |
    Then the latest change to "posts/hello-hamburg.md" is "Update posts/hello-hamburg.md" by "Ana"

  Scenario: A key rename is one commit for config and content
    Given the "posts" collection contains:
      | slug          | title         | date       | summary    |
      | hello-hamburg | Hello Hamburg | 2026-11-01 | First post |
    And the editor saves the configuration text:
      """
      collections:
        - name: posts
          folder: posts
          fields:
            - { name: title, type: string }
            - { name: summary, type: text }
      """
    When the editor renames the field "summary" of "posts" to "excerpt"
    Then the latest change to "posts/hello-hamburg.md" is 'Update field "summary" in "posts"' by "Manuel"
    And the latest change to "hugin.config.yml" is 'Update field "summary" in "posts"' by "Manuel"
