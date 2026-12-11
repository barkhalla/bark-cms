@F019
Feature: Reference fields
  Spec: specs/019-reference-fields/spec.md
  A field whose choices are the entries of another collection: the editor
  sees titles, the file stores slugs.

  Background:
    Given the configuration file contains:
      """
      collections:
        - name: characters
          label: Characters
          folder: characters
          fields:
            - { name: title, label: Name, type: string, required: true }
            - { name: home, label: Home, type: reference, collection: locations }
            - { name: visited, label: Visited, type: reference, collection: locations, multiple: true }
        - name: locations
          label: Locations
          folder: locations
          fields:
            - { name: title, label: Name, type: string, required: true }
      """
    And the "locations" collection contains:
      | slug        | title          |
      | hamburg     | Hamburg        |
      | the-shire   | The Shire      |
      | hexa-island | Hexa Island    |

  @US1
  Scenario: The choices are the entries of the other collection, by title
    Then the "characters" field "home" offers the entries "Hamburg, Hexa Island, The Shire"

  @US1
  Scenario: Choosing an entry stores its slug
    When the editor creates a "characters" entry with:
      | title | Eytran    |
      | home  | the-shire |
    Then the entry is saved as "eytran"
    And its frontmatter has "home" set to "the-shire"

  @US1
  Scenario: An entry that doesn't exist is refused
    When the editor creates a "characters" entry with:
      | title | Eytran   |
      | home  | mordor   |
    Then the form shows the error "Home must be one of the Locations entries"

  @US1
  Scenario: A reference to a deleted entry survives a save
    Given the "characters" collection contains:
      | slug   | title  | home   |
      | eytran | Eytran | mordor |
    When the editor changes "eytran" in "characters" to:
      | title | Eytran the Brave |
    Then the file "characters/eytran.md" still has "home" set to "mordor"

  @US2
  Scenario: Several entries are stored as a list of slugs
    When the editor creates a "characters" entry with:
      | title   | Eytran             |
      | visited | the-shire, hamburg |
    Then the entry is saved as "eytran"
    And its frontmatter has "visited" set to the list "hamburg, the-shire"

  @US3
  Scenario: A reference to an unknown collection is a configuration error
    Given the configuration file contains:
      """
      collections:
        - name: characters
          folder: characters
          fields:
            - { name: title, type: string }
            - { name: home, label: Home, type: reference, collection: planets }
      """
    When the editor opens the CMS
    Then they see the configuration error "Field "home" in collection "characters" points to the collection "planets", which is not defined"

  @US3
  Scenario: A collection that others point to can't be removed
    When the editor removes the collection "locations" and confirms
    Then the settings form shows the error 'Locations is used by characters.home, characters.visited: change those fields first'

  @US3
  Scenario: Adding a reference field in Settings
    When the editor adds a reference field labelled "Birthplace" to "characters" pointing to "locations"
    Then the "characters" collection has a field "birthplace" of type "reference"
    And the configuration file still contains "{ name: birthplace, label: Birthplace, type: reference, collection: locations }"

  @US3
  Scenario: Changing a reference field to text drops its collection
    When the editor changes the type of "home" in "characters" to "string"
    Then the "characters" collection has a field "home" of type "string"
    And the configuration file still contains "{ name: home, label: Home, type: string }"

  Scenario: The check reports references to missing entries
    Given the "characters" collection contains:
      | slug   | title  | home   |
      | eytran | Eytran | mordor |
    When the content is checked
    Then the check reports 'characters/eytran.md: Home "mordor" is not one of the Locations entries'

  @ui
  Scenario: The editor picks an entry by its title
    When the editor opens "/characters/new" in the browser
    Then the "Home" dropdown offers "—, Hamburg, Hexa Island, The Shire"
    When they fill in "Name" with "Eytran"
    And they choose "The Shire" in the "Home" dropdown
    And they press "Save"
    Then the file "characters/eytran.md" still has "home" set to "the-shire"

  @ui
  Scenario: Settings asks which collection a reference points to
    When the editor opens "/settings/collections/characters" in the browser
    And they open the field "Home"
    Then the "Entries from" dropdown says "Locations"
