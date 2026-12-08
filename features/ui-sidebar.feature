@ui @F014
Feature: Collections in a sidebar, and an editor with a details column
  Spec: specs/014-sidebar/spec.md

  Background:
    Given a configuration with the collections:
      | name       | label      |
      | posts      | Blog posts |
      | pages      | Pages      |
      | characters | Characters |
      | items      | Items      |
      | locations  | Locations  |

  @US1
  Scenario: The sidebar lists every collection and marks the current one
    Given the browser is 1280 px wide
    When the editor opens "/posts" in the browser
    Then the sidebar lists "Blog posts, Pages, Characters, Items, Locations"
    And "Blog posts" is marked as the current collection

  @US1
  Scenario: Choosing a collection in the sidebar opens it
    Given the browser is 1280 px wide
    When the editor opens "/posts" in the browser
    And they choose "Characters" in the sidebar
    Then the page shows "Characters"
    And "Characters" is marked as the current collection

  @US1
  Scenario: Media and Settings are in the sidebar, the old menu is gone
    Given the browser is 1280 px wide
    When the editor opens "/posts" in the browser
    Then the sidebar has a "Settings" link
    And there is no collection menu

  @US2
  Scenario: Thirty collections scroll inside the sidebar
    Given a configuration with 30 collections
    And the browser is 1280 by 800 px
    When the editor opens "/c1" in the browser
    Then the collection list scrolls inside the sidebar
    And the "Settings" link is on screen

  @US2 @js
  Scenario: Find a collection by typing
    Given the browser is 1280 px wide
    When the editor opens "/" in the browser
    And they type "chara" into "Find a collection"
    Then the sidebar lists "Characters"

  @US2
  Scenario: Without JavaScript there is nothing to type into
    Given the browser is 1280 px wide
    When the editor opens "/" in the browser
    Then the "Find a collection" field is not shown
    And the sidebar lists "Blog posts, Pages, Characters, Items, Locations"

  @US3
  Scenario: Dates, choices and yes/no fields sit in the details column
    Given an entry with a date, a choice and a yes/no
    And the browser is 1280 px wide
    When the editor opens "/news/moin" in the browser
    Then "Date", "Game" and "Draft" are to the right of "Title" and "Body"

  @US3
  Scenario: Save in the top bar works without JavaScript
    Given an entry with a date, a choice and a yes/no
    When the editor opens "/news/moin" in the browser
    And they fill in "Title" with "Moin again"
    And they press "Save"
    Then the page shows "Saved"

  @US3
  Scenario: The details column holds the file and the delete form
    Given an entry with a date, a choice and a yes/no
    And the browser is 1280 px wide
    When the editor opens "/news/moin" in the browser
    Then the details column shows "/news/moin.md"
    And the details column has the "Delete entry" button

  @US4 @js
  Scenario: On a tablet the collections fold behind a Menu button
    Given the browser is 768 px wide
    When the editor opens "/posts" in the browser
    Then the sidebar is hidden
    When they press "Menu"
    Then the sidebar lists "Blog posts, Pages, Characters, Items, Locations"
    When they press Escape
    Then the sidebar is hidden

  @US4
  Scenario: On a phone without JavaScript the collections sit above the page
    Given the browser is 390 px wide
    When the editor opens "/posts" in the browser
    Then the sidebar lists "Blog posts, Pages, Characters, Items, Locations"
    And the page doesn't scroll sideways

  @US4
  Scenario: On a phone the details come after the body
    Given an entry with a date, a choice and a yes/no
    And the browser is 390 px wide
    When the editor opens "/news/moin" in the browser
    Then "Date" is below "Body"
