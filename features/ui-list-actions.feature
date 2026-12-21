@ui @F065
Feature: Duplicate and delete from the list
  Spec: specs/065-list-actions/spec.md

  Background:
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: Posts
          folder: posts
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: slug, label: Address, type: string }
            - { name: draft, label: Draft, type: boolean }
            - { name: body, label: Text, type: markdown }
        - name: site
          label: Site
          files:
            - { name: about, label: About, file: about.md, fields: [ { name: title, label: Title, type: string } ] }
      """
    And the file "posts/moin.md" contains:
      """
      ---
      title: Moin
      slug: moin-north
      draft: false
      ---
      Hello from the north.
      """

  @US1
  Scenario: Delete from the list asks first, then deletes
    Given the editor opens "/posts" in the browser
    When they open the actions for "Moin"
    And they click "Delete…"
    Then a dialog asks "Delete “Moin”?"
    When they press "Delete entry"
    Then the file "posts/moin.md" does not exist
    And the page shows "Deleted “Moin”."

  @US1
  Scenario: Cancel keeps the entry
    Given the editor opens "/posts?delete=moin" in the browser
    Then a dialog asks "Delete “Moin”?"
    When they click "Cancel"
    Then the file "posts/moin.md" exists
    And there is no dialog

  @US2
  Scenario: Duplicate opens a draft copy, saved only with Save
    Given the editor opens "/posts" in the browser
    When they open the actions for "Moin"
    And they click "Duplicate"
    Then the "Title" field says "Moin (copy)"
    And the "Address" field says "moin-north-copy"
    And the "Draft" box is ticked
    And the file "posts/moin-copy.md" does not exist
    When they press "Save"
    Then the file "posts/moin-copy.md" has the line "title: Moin (copy)"
    And the file "posts/moin-copy.md" has the line "draft: true"
    And the file "posts/moin-copy.md" has the line "Hello from the north."
    And the file "posts/moin.md" has the line "draft: false"

  @US2 @js @F067
  Scenario: With JavaScript, the copy can be saved straight away
    Given the editor opens "/posts" in the browser
    When they open the actions for "Moin"
    And they click "Duplicate"
    Then the "Title" field says "Moin (copy)"
    When they press "Save"
    Then the file "posts/moin-copy.md" has the line "title: Moin (copy)"

  @US3
  Scenario: Single pages have no actions
    Given the editor opens "/site" in the browser
    Then there are no row actions

  @US1 @js
  Scenario: With JavaScript, Escape closes the menu
    Given the editor opens "/posts" in the browser
    When they open the actions for "Moin"
    And they press the key "Escape"
    Then the actions for "Moin" are closed
