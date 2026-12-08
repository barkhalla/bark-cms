@F008
Feature: Select fields and shared lists
  Spec: specs/008-select-fields/spec.md

  Background:
    Given the configuration file contains:
      """
      lists:
        platforms: [Steam, itch.io, Switch]

      collections:
        - name: posts
          label: News
          folder: posts
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: game, label: Game, type: select, options: [Dimenshaper, Hexactly] }
            - { name: platforms, label: Platforms, type: select, options: platforms, multiple: true }
            - { name: body, label: Body, type: markdown }
        - name: games
          label: Games
          folder: games
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: platforms, label: Platforms, type: select, options: platforms, multiple: true }
      """

  @US1
  Scenario: Choosing one value
    When the editor creates a "posts" entry with:
      | title | Launch   |
      | game  | Hexactly |
    Then the entry is saved as "launch"
    And its frontmatter has "game" set to "Hexactly"

  @US1
  Scenario: A value outside the options is refused
    When the editor creates a "posts" entry with:
      | title | Launch |
      | game  | Tetris |
    Then the form shows the error "Game must be one of the options"

  @US1
  Scenario: A stored value outside the options survives a save
    Given the "posts" collection contains:
      | slug   | title  | game     |
      | launch | Launch | Old game |
    When the editor changes "launch" in "posts" to:
      | title | Launch day |
    Then the file "posts/launch.md" still has "game" set to "Old game"

  @US2
  Scenario: Several values are stored as a list, in option order
    When the editor creates a "posts" entry with:
      | title     | Launch        |
      | platforms | Switch, Steam |
    Then the entry is saved as "launch"
    And its frontmatter has "platforms" set to the list "Steam, Switch"

  @US2
  Scenario: Unticking every value removes the key
    Given the "posts" collection contains:
      | slug   | title  |
      | launch | Launch |
    And the entry "posts/launch" also has "platforms" set to the list "Steam"
    When the editor changes "launch" in "posts" to:
      | platforms |  |
    Then the file "posts/launch.md" has no "platforms"

  @US2
  Scenario: A required multiple choice needs at least one value
    Given the field "platforms" of "posts" is required
    When the editor creates a "posts" entry with:
      | title | Launch |
    Then the form shows the error "Platforms is required"

  @US3
  Scenario: A shared list changes every form that uses it
    When the editor sets the list "platforms" to "Steam, itch.io, Switch, Switch 2"
    Then the "posts" field "platforms" offers "Steam, itch.io, Switch, Switch 2"
    And the "games" field "platforms" offers "Steam, itch.io, Switch, Switch 2"

  @US3
  Scenario: A field that uses an unknown list
    Given the configuration file contains:
      """
      collections:
        - name: posts
          folder: posts
          fields:
            - { name: title, type: string }
            - { name: platforms, label: Platforms, type: select, options: consoles }
      """
    When the editor opens the CMS
    Then they see the configuration error "Field "platforms" in collection "posts" uses the list "consoles", which is not defined"

  @US3
  Scenario: A list that is in use can't be removed
    When the editor removes the list "platforms"
    Then the settings form shows the error 'The list "platforms" is used by posts.platforms, games.platforms'

  @US3
  Scenario: An unused list can be removed
    Given the editor sets the list "colours" to "Red, Blue"
    When the editor removes the list "colours"
    Then the configuration file does not contain "colours"

  @US4
  Scenario: Adding a choice field with its options
    When the editor adds a choice field labelled "Mood" to "games" with options "Happy, Sad"
    Then the "games" collection has a field "mood" of type "select"
    And the "games" field "mood" offers "Happy, Sad"

  @US4
  Scenario: Switching a field to a shared list with several values
    When the editor changes the options of "game" in "posts" to the list "platforms" with several values
    Then the "posts" field "game" offers "Steam, itch.io, Switch"
    And the "posts" field "game" allows several values
    And the configuration file still contains "options: platforms"

  @US4
  Scenario: A choice field needs options
    When the editor adds a "select" field labelled "Mood" to "games"
    Then the settings form shows the error 'Field "mood" in collection "games" needs options'

  @US4
  Scenario: Changing a choice field to text drops its options
    When the editor changes the type of "game" in "posts" to "string"
    Then the "posts" collection has a field "game" of type "string"
    And the configuration file does not contain "Dimenshaper"

  Scenario: The check reports values outside the options
    Given the "posts" collection contains:
      | slug   | title  | game   |
      | launch | Launch | Tetris |
    When the content is checked
    Then the check reports 'posts/launch.md: Game "Tetris" is not one of the options'
