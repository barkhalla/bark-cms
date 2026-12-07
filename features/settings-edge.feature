@F002 @edge
Feature: Schema editor edge cases
  Spec: specs/002-schema-editor/spec.md — Edge Cases

  Scenario: Comments in the config survive a save
    Given the example site configuration
    When the editor adds a "boolean" field labelled "Featured" to "posts"
    Then the configuration file still contains "# Hugin configuration"

  Scenario: A config changed by hand in the meantime is not overwritten
    Given the default blog configuration
    And the editor has the settings open
    And someone edits the configuration file by hand
    When the editor adds a collection labelled "Games"
    Then the settings form shows the error 'The configuration was changed elsewhere — reload to see the latest version'

  Scenario: The last field of a collection can't be removed
    Given the configuration file contains:
      """
      collections:
        - name: notes
          folder: notes
          fields:
            - { name: title, type: string }
      """
    When the editor removes the field "title" from "notes" and confirms
    Then the settings form shows the error 'Collection "notes" needs at least one field'

  Scenario: "settings" is a reserved collection name
    Given the default blog configuration
    When the editor adds a collection labelled "Settings"
    Then the settings form shows the error 'The collection name "settings" is reserved'

  Scenario: Removing needs confirmation
    Given the default blog configuration
    When the editor removes the field "draft" from "posts" without confirming
    Then the settings form shows the error 'Tick the box to confirm.'
    And the "posts" collection has a field "draft" of type "boolean"
