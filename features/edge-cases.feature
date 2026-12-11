@edge
Feature: Edge cases
  Spec: specs/001-content-collections/spec.md — Edge Cases

  Scenario: Entry identifiers cannot escape the collection folder
    Given the default blog configuration
    When the editor opens the entry "../bark.config" in "posts"
    Then the request is refused as not found

  Scenario: A title without letters or digits is saved as "untitled"
    Given the default blog configuration
    When the editor creates a "posts" entry with:
      | title | 🎉🎉        |
      | date  | 2026-12-07 |
    Then the entry is saved as "untitled"

  Scenario Outline: Invalid configuration explains the problem
    Given the configuration file contains:
      """
      <config>
      """
    When the editor opens the CMS
    Then they see the configuration error "<message>"

    Examples:
      | config                                                                         | message                                                     |
      | collections: []                                                                | Config must define at least one collection                  |
      | collections: [{ name: posts, fields: [{ name: title, type: string }] }]        | Collection "posts" needs a folder                           |
      | collections: [{ name: posts, folder: p, fields: [{ name: x, type: colour }] }]  | Field "x" in collection "posts" has unknown type "colour"    |
