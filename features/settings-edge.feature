@F002 @edge
Feature: Schema editor edge cases
  Spec: specs/002-schema-editor/spec.md — Edge Cases

  Scenario: Comments in the config survive a save
    Given the example site configuration
    When the editor adds a "boolean" field labelled "Featured" to "posts"
    Then the configuration file still contains "# Bark configuration"

  Scenario Outline: Lines a save didn't touch keep their spacing (<style>)
    Given the configuration file contains:
      """
      lists:
        platforms: <list>

      collections:
        - name: posts
          folder: posts
          fields:
            - <title>
            - <game>
      """
    When the editor adds a "boolean" field labelled "Featured" to "posts"
    Then the configuration file still contains "platforms: <list>"
    And the configuration file still contains "- <title>"
    And the configuration file still contains "- <game>"

    Examples:
      | style                    | list               | title                         | game                                                       |
      | lists tight, maps spaced | [Steam, itch.io]   | { name: title, type: string } | { name: game, type: select, options: [Dimenshaper, Hexactly] } |
      | both spaced              | [ Steam, itch.io ] | { name: title, type: string } | { name: game, type: select, options: [ Dimenshaper, Hexactly ] } |
      | both tight               | [Steam, itch.io]   | {name: title, type: string}   | {name: game, type: select, options: [Dimenshaper, Hexactly]} |
      | lists spaced, maps tight | [ Steam, itch.io ] | {name: title, type: string}   | {name: game, type: select, options: [ Dimenshaper, Hexactly ]} |

  Scenario: Site settings go below the comment that opens the file
    Given the configuration file contains:
      """
      # The contract between this site and Bark.
      collections:
        - name: posts
          folder: posts
          fields:
            - { name: title, type: string }
      """
    When the admin sets the layout to "panes"
    Then the configuration file starts with:
      """
      # The contract between this site and Bark.
      site:
        layout: panes
      collections:
      """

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
