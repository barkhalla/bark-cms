@F032 @ui
Feature: Badges in the entry list, in the browser
  Spec: specs/032-list-badges/spec.md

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
            - { name: labels, label: Labels, type: select, options: [Needs fix, Provisional, Ready, Old], multiple: true, badge: true }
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
      title: Three, a long title that has to wrap onto a second line on a phone
      date: 2026-12-01
      draft: true
      labels: [Needs fix, Provisional, Ready, Old]
      ---
      """

  Scenario: Rows show their badges, and past three a count
    Given the editor opens "/posts" in the browser
    Then the row "One" shows the badges "Borrador"
    And the row "Two" shows no badges
    And the row "Three" shows the badges "Borrador, Needs fix, Provisional, +2"

  Scenario: The filter keeps only the entries with a badge, without JavaScript
    Given the editor opens "/posts" in the browser
    Then the filter offers "All 3, Borrador 2, Publicados 1, Needs fix 1, Provisional 1, Ready 1, Old 1"
    When they show "Borrador"
    Then the list shows "One, Three"
    And the address ends with "?show=draft%3Ayes"
    When they show "Publicados"
    Then the list shows "Two"

  @js
  Scenario: The filter works the same with JavaScript
    Given the editor opens "/posts" in the browser
    When they show "Borrador"
    Then the list shows "One, Three"

  Scenario: The date lines up in rows with and without badges
    Given the editor opens "/posts" in the browser
    Then the dates of "One, Two, Three" end at the same place

  Scenario: On a phone the badges go under the title
    Given the browser is 390 px wide
    And the editor opens "/posts" in the browser
    Then the badges of "Three" sit under its title
    And the page doesn't scroll sideways

  Scenario: Settings turns a badge on
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: Artículos
          folder: posts
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: draft, label: Borrador, type: boolean }
      """
    And the editor opens "/settings/collections/posts" in the browser
    When they open the field "Borrador"
    And they tick "Show in the entry list" in the "Borrador" editor
    And they press "Save" in the "Borrador" editor
    Then the configuration has the text "badge: true"
