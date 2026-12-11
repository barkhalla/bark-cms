@F017
Feature: The Panes layout
  Spec: specs/017-panes/spec.md

  Background:
    Given the default blog configuration

  @US1
  Scenario: Panes is written, and Sidebar removes it again
    When the admin sets the layout to "panes"
    Then the layout is "panes"
    And the configuration file still contains "layout: panes"
    When the admin sets the layout to "sidebar"
    Then the layout is "sidebar"
    And the configuration file does not contain "site:"

  @US1
  Scenario: The layout keeps the theme
    Given the look is set to "soft" and "dark"
    When the admin sets the layout to "panes"
    Then the look is "soft" and "dark"

  @ui
  Scenario: An entry opens next to the entries of its collection
    Given the "posts" collection contains:
      | slug          | title         | date       |
      | hello-hamburg | Hello Hamburg | 2026-11-01 |
      | moin          | Moin          | 2026-11-02 |
    And the admin sets the layout to "panes"
    And the browser is 1440 by 900 px
    When the editor opens "/posts/hello-hamburg" in the browser
    Then the entries pane lists "Moin, Hello Hamburg"
    And "Hello Hamburg" is marked in the entries pane
    And there is a rail with "Settings"
    When they choose "Moin" in the entries pane
    Then the "Title" field says "Moin"
    And "Moin" is marked in the entries pane

  @ui
  Scenario: A collection in Panes asks to choose an entry
    Given the "posts" collection contains:
      | slug          | title         | date       |
      | hello-hamburg | Hello Hamburg | 2026-11-01 |
    And the admin sets the layout to "panes"
    And the browser is 1440 by 900 px
    When the editor opens "/posts" in the browser
    Then the entries pane lists "Hello Hamburg"
    And the page shows "Choose an entry"

  @ui
  Scenario: Choosing Panes in Settings
    Given the browser is 1440 by 900 px
    When the editor opens "/settings/appearance" in the browser
    And they choose the layout "Panes"
    And they press "Save appearance"
    Then the layout is "panes"
    When the editor opens "/posts" in the browser
    Then there is an entries pane

  @ui
  Scenario: A narrow screen keeps the Sidebar
    Given the "posts" collection contains:
      | slug          | title         | date       |
      | hello-hamburg | Hello Hamburg | 2026-11-01 |
    And the admin sets the layout to "panes"
    And the browser is 800 by 1000 px
    When the editor opens "/posts" in the browser
    Then there is no entries pane
    And the page shows "Hello Hamburg"
