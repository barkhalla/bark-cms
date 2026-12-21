@ui @F036
Feature: The details column stays in view while the fields scroll
  Spec: specs/036-sticky-details/spec.md

  Background:
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: Posts
          folder: posts
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: date, label: Date, type: date }
            - { name: draft, label: Draft, type: boolean }
            - { name: a, label: Part A, type: text }
            - { name: b, label: Part B, type: text }
            - { name: c, label: Part C, type: text }
            - { name: d, label: Part D, type: text }
            - { name: e, label: Part E, type: text }
            - { name: f, label: Part F, type: text }
            - { name: g, label: Part G, type: text }
            - { name: h, label: Part H, type: text }
        - name: notes
          label: Notes
          folder: notes
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: date, label: Date, type: date }
            - { name: a, label: Part A, type: text }
            - { name: b, label: Part B, type: text }
            - { name: c, label: Part C, type: text }
            - { name: d, label: Part D, type: text }
            - { name: e, label: Part E, type: text }
            - { name: f, label: Part F, type: text }
            - { name: g, label: Part G, type: text }
            - { name: h, label: Part H, type: text }
            - { name: seo, label: SEO, type: object, side: true, preview: search, fields: [ { name: title, label: Search title, type: string }, { name: description, label: Meta description, type: text }, { name: one, label: One, type: text }, { name: two, label: Two, type: text }, { name: three, label: Three, type: text } ] }
      """
    And the file "posts/moin.md" contains:
      """
      ---
      title: Moin
      date: 2026-12-01
      ---
      """
    And the file "notes/moin.md" contains:
      """
      ---
      title: Moin
      date: 2026-12-01
      ---
      """

  @US1 @js
  Scenario: A column that fits stays under the top bar
    Given the browser is 1280 by 800 px
    And the editor opens "/posts/moin" in the browser
    When they scroll to the end of the page
    Then the details column stays
    And the "Date" field is in view
    And the "Delete entry" button is in view

  @US1 @js @F064
  Scenario: A column taller than the window stays too, and scrolls on its own
    Given the browser is 1280 by 600 px
    And the editor opens "/notes/moin" in the browser
    When they scroll to the end of the page
    Then the details column stays
    And the "Date" field is in view
    And the "Delete entry" button is not in view
    When they scroll the details column to its end
    Then the "Delete entry" button is in view
    And the "Date" field is not in view

  @US1 @js
  Scenario: Below the editor's two columns nothing stays
    Given the browser is 700 by 800 px
    And the editor opens "/posts/moin" in the browser
    Then the details column does not stay

  @US2 @js
  Scenario: Ticking Delete is not a change to the entry, and Delete still works
    Given the browser is 1280 by 800 px
    And the editor opens "/posts/moin" in the browser
    When they tick "Yes, delete “Moin”."
    Then the save status says "No unsaved changes"
    When they press "Delete entry"
    Then the address is "/posts"
