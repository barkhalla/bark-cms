@F034 @ui
Feature: The list remembers its filter, and saving keeps the place
  Spec: specs/034-list-memory/spec.md

  Background:
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: Artículos
          folder: posts
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: date, label: Date, type: date }
            - { name: draft, label: Borrador, type: boolean, badge: { no: Publicados } }
            - { name: f1, label: Field 1, type: string }
            - { name: f2, label: Field 2, type: string }
            - { name: f3, label: Field 3, type: string }
            - { name: f4, label: Field 4, type: string }
            - { name: f5, label: Field 5, type: string }
            - { name: f6, label: Field 6, type: string }
            - { name: f7, label: Field 7, type: string }
            - { name: f8, label: Field 8, type: string }
            - { name: f9, label: Field 9, type: string }
            - { name: f10, label: Field 10, type: string }
            - { name: f11, label: Field 11, type: string }
            - { name: f12, label: Field 12, type: string }
            - { name: f13, label: Field 13, type: string }
            - { name: f14, label: Field 14, type: string }
            - { name: f15, label: Field 15, type: string }
      """
    And the file "posts/one.md" contains:
      """
      ---
      title: One
      date: 2026-12-03
      draft: true
      ---
      """
    And the file "posts/two.md" contains:
      """
      ---
      title: Two
      date: 2026-12-02
      ---
      """
    And the file "posts/three.md" contains:
      """
      ---
      title: Three
      date: 2026-12-01
      draft: true
      ---
      """

  Scenario: Back from an entry, the list shows the same filter
    Given the editor opens "/posts" in the browser
    When they show "Borrador"
    And they open the entry "One" from the list
    And they go back to the list through "Artículos" in the page bar
    Then the list shows "One, Three"
    And the address ends with "?show=draft%3Ayes"

  Scenario: The sidebar also opens the list with the filter
    Given the editor opens "/posts" in the browser
    When they show "Publicados"
    And the editor opens "/" in the browser
    And they open "Artículos" in the sidebar
    Then the list shows "Two"

  Scenario: "All" forgets the filter
    Given the editor opens "/posts" in the browser
    When they show "Borrador"
    And they show "All"
    And the editor opens "/posts" in the browser
    Then the list shows "One, Two, Three"

  @js
  Scenario: Changing the filter with JavaScript keeps it too
    Given the editor opens "/posts" in the browser
    When they show "Borrador"
    And they open the entry "Three" from the list
    And they go back to the list through "Artículos" in the page bar
    Then the list shows "One, Three"

  @js
  Scenario: Saving keeps the page where it was
    Given the editor opens "/posts/one" in the browser
    When they scroll down to "Field 15" and type "Last words" into it
    And they press "Save"
    Then within 10 seconds the save status says "Saved just now"
    And the page is still scrolled down to "Field 15"
    And the file "posts/one.md" has the line "f15: Last words"
