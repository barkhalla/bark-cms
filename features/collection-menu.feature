@F006 @ui
Feature: A collection menu when there are many collections
  Spec: specs/006-collection-menu/spec.md

  Background:
    Given a configuration with the collections:
      | name       | label      |
      | posts      | Blog posts |
      | pages      | Pages      |
      | characters | Characters |
      | items      | Items      |
      | locations  | Locations  |

  @US1
  Scenario: The menu replaces the links and names the current collection
    Given the editor opens "/posts" in the browser
    Then the header shows the collection menu "Blog posts"
    And the header has no "Pages" link outside the menu

  @US1
  Scenario: The menu lists every collection and marks the current one
    Given the editor opens "/posts" in the browser
    When they open the collection menu
    Then the menu lists "Blog posts, Pages, Characters, Items, Locations"
    And "Blog posts" is marked as the current collection

  @US1 @US2
  Scenario: Choosing a collection opens it (without JavaScript)
    Given the editor opens "/posts" in the browser
    When they open the collection menu
    And they choose "Characters" in the menu
    Then the page shows "No entries yet"
    And the header shows the collection menu "Characters"

  @US1
  Scenario: Outside a collection the menu says "Collections"
    Given the editor opens "/settings" in the browser
    Then the header shows the collection menu "Collections"

  @US2 @js
  Scenario: Escape and a click outside close the menu
    Given the editor opens "/posts" in the browser
    When they open the collection menu
    And they press Escape
    Then the collection menu is closed
    When they open the collection menu
    And they click outside the menu
    Then the collection menu is closed

  @US1
  Scenario: Three collections stay as links
    Given a configuration with the collections:
      | name       | label      |
      | posts      | Blog posts |
      | pages      | Pages      |
      | characters | Characters |
    And the editor opens "/" in the browser
    Then the header has no collection menu
    And there is a "Characters" link in the header
