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
