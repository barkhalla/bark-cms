@F040 @local-only
Feature: The demo's own copy of the content
  Spec: specs/040-demo/spec.md
  A visitor's changes sit on top of the content the site was built with, and
  behave like saves on GitHub: versions are checked, deletes hide files.

  Background:
    Given the demo starts from:
      | bark.config.yml        | site:\n  demo: true\ncollections:\n  - { name: posts, folder: posts, fields: [{ name: title, type: string }] }\n |
      | posts/hello-hamburg.md | ---\ntitle: Hello Hamburg\n---\n      |

  Scenario: A save changes the visitor's copy only
    When the visitor saves "posts/hello-hamburg.md" as "---\ntitle: Hallo\n---\n"
    And the visitor saves "posts/new.md" as "---\ntitle: New\n---\n"
    Then the visitor reads "posts/hello-hamburg.md" as "---\ntitle: Hallo\n---\n"
    And a new visitor reads "posts/hello-hamburg.md" as "---\ntitle: Hello Hamburg\n---\n"
    And the visitor's changes are only in their drafts

  Scenario: A deleted file is gone for the visitor
    When the visitor deletes "posts/hello-hamburg.md"
    Then the visitor no longer finds "posts/hello-hamburg.md"
    And a new visitor reads "posts/hello-hamburg.md" as "---\ntitle: Hello Hamburg\n---\n"

  Scenario: A save from an old version is stopped, like on GitHub
    When the visitor saves "posts/hello-hamburg.md" from a version that is no longer there
    Then the save is stopped as a conflict

  Scenario: The demo keeps a few megabytes of changes per visitor
    When the visitor uploads a picture of 4 MB
    Then the demo says it keeps up to 3 MB

  Scenario: The configuration says whether the demo is on
    Then the demo configuration says the demo is on
