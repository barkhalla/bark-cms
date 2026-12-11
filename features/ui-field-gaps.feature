@ui @F026
Feature: Labelled choices, colors and lists of plain values, in the browser
  Spec: specs/026-field-gaps/spec.md

  Background:
    Given the configuration file contains:
      """
      collections:
        - name: music
          label: Music
          files:
            - name: player
              label: Player
              file: content/player.json
              fields:
                - name: colors
                  label: Colors
                  type: list
                  allow_add: false
                  min: 2
                  max: 2
                  field: { name: color, label: Color, type: color }
                - name: rotate
                  label: Photo tilt
                  type: select
                  options:
                    - { label: 'Left (-4°)', value: '-4' }
                    - { label: 'Straight (0°)', value: '0' }
                - name: tags
                  label: Tags
                  type: list
                  field: { name: tag, label: Tag, type: string }
      """
    And the file "content/player.json" contains:
      """
      { "colors": ["#fae001", "#292929"], "rotate": "0", "tags": ["indie"] }
      """

  @US1
  Scenario: Without JavaScript, the choice shows its label and saves its value
    Given the editor opens "/music/player" in the browser
    When they choose "Left (-4°)" in "Photo tilt"
    And they press "Save"
    Then the file "content/player.json" says "-4" for "rotate"

  @US3
  Scenario: A list with a fixed number of values has no add or remove buttons
    Given the editor opens "/music/player" in the browser
    Then there is no "+ Add color" button
    And there is no "Remove Color 1" button
    And there is a "+ Add tag" button

  @US3
  Scenario: Without JavaScript, a value is added to a list of plain values
    Given the editor opens "/music/player" in the browser
    When they press "+ Add tag"
    And they fill in "Tag 2" with "pop"
    And they press "Save"
    Then the file "content/player.json" has the tags "indie, pop"
