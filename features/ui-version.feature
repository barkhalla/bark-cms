@F028 @ui
Feature: Which Bark this is
  Canvas "Bark — where the version goes", direction 2: the version sits with the
  account. With bark dev there is no account, so it sits alone at the bottom of the menu.

  Background:
    Given the default blog configuration

  Scenario: Editing locally, the version is at the bottom of the sidebar
    Given the editor opens "/posts" in the browser
    Then the page shows Bark's version with a link to its release notes

  Scenario: Editing locally in Panes, it is at the bottom of the collections
    Given the layout is set to "panes"
    And the browser is 1440 by 900 px
    And the editor opens "/posts" in the browser
    Then the page shows Bark's version with a link to its release notes

  Scenario: A newer Bark: Sidebar shows "Update available", which opens how to update
    Given Bark "99.0.0" is out
    And the editor opens "/posts" in the browser
    When they press "Update available"
    Then the update notice says "Bark 99.0.0 is out" and "#v99.0.0"

  @js
  Scenario: The update popover also works with JavaScript on
    Given Bark "99.0.0" is out
    And the editor opens "/posts" in the browser
    When they press "Update available"
    Then the update notice says "Bark 99.0.0 is out" and "#v99.0.0"

  Scenario: No newer Bark, no button
    Given Bark's own version is the latest
    And the editor opens "/posts" in the browser
    Then there is no update notice

  Scenario: GitHub can't be reached, so nothing shows and nothing breaks
    Given the editor opens "/posts" in the browser
    Then the page shows Bark's version with a link to its release notes
    And there is no update notice
