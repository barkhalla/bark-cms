@F026
Feature: Choices with labels, colors and lists of plain values
  Spec: specs/026-field-gaps/spec.md
  What the Keenan sites use in Sveltia CMS that Bark couldn't do.

  Background:
    Given the configuration file contains:
      """
      collections:
        - name: music
          label: Music
          files:
            - name: songs
              label: Songs
              file: content/songs.json
              fields:
                - name: songs
                  label: Songs
                  type: list
                  fields:
                    - { name: name, label: Title, type: string }
                    - name: color
                      label: Colors
                      type: list
                      allow_add: false
                      min: 2
                      max: 2
                      default: ['#fae001', '#292929']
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

  @US1
  Scenario: A choice is stored as its value and shown with its label
    Given the file "content/songs.json" contains:
      """
      { "songs": [ { "name": "Wisdom", "rotate": "0", "color": ["#FAE001", "#292929"] } ] }
      """
    When the editor saves the page "songs" of "music" with:
      | songs          | 0      |
      | songs.0.name   | Wisdom |
      | songs.0.rotate | -4     |
      | songs.0.color  | 0      |
      | songs.0.color.0.color | #fae001 |
      | songs.0.color  | 1      |
      | songs.0.color.1.color | #111111 |
    Then the file "content/songs.json" has "songs" set to:
      """
      [ { "name": "Wisdom", "rotate": "-4", "color": ["#FAE001", "#111111"] } ]
      """
    And the field "rotate" of "songs" in "music" shows "-4" as "Left (-4°)"

  @US1
  Scenario: A choice that isn't a value of the list is refused
    When the editor saves the page "songs" of "music" with:
      | songs          | n1                |
      | songs.n1.name  | Wisdom            |
      | songs.n1.rotate | Left (-4°)       |
    Then the form shows the error "Songs 1 · Photo tilt must be one of the options"

  @US2
  Scenario: A color must be a color
    When the editor saves the page "songs" of "music" with:
      | songs          | n1      |
      | songs.n1.name  | Wisdom  |
      | songs.n1.color | a       |
      | songs.n1.color.a.color | yellow |
      | songs.n1.color | b       |
      | songs.n1.color.b.color | #292929 |
    Then the form shows the error "Songs 1 · Colors 1 must be a color like #fae001"

  @US3
  Scenario: A list of plain values is stored as plain values, without the emptied ones
    When the editor saves the page "songs" of "music" with:
      | tags       | 0     |
      | tags.0.tag | indie |
      | tags       | 1     |
      | tags.1.tag |       |
      | tags       | n1    |
      | tags.n1.tag | pop  |
    Then the file "content/songs.json" has "tags" set to:
      """
      [ "indie", "pop" ]
      """

  @US3
  Scenario: A list with a fixed number of values refuses another number
    When the editor saves the page "songs" of "music" with:
      | songs          | n1      |
      | songs.n1.name  | Wisdom  |
      | songs.n1.color | a       |
      | songs.n1.color.a.color | #fae001 |
    Then the form shows the error "Songs 1 · Colors needs at least 2 items"

  @US3
  Scenario: A new item starts with the list's default values
    When the editor presses "add|songs" in the page "songs" of "music" with:
      | tags | |
    Then the form has 1 item in "songs"
    And the new item in "songs" has the colors "#fae001, #292929"

  @US4
  Scenario: The check knows colors and plain values
    Given the file "content/songs.json" contains:
      """
      { "songs": [ { "name": "Wisdom", "color": ["yellow"] } ], "tags": ["indie"] }
      """
    When the content is checked
    Then the check reports 'content/songs.json: Songs 1 · Colors needs at least 2'
    And the check reports 'content/songs.json: Songs 1 · Colors 1 must be a color like #fae001'
