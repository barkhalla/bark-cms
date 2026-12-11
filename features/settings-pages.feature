@F020 @ui
Feature: Settings is a set of pages, one per topic
  Spec: specs/020-settings-pages/spec.md

  Background:
    Given the default blog configuration

  Scenario: The overview says how each part is set up
    Given the editor opens "/settings" in the browser
    Then the page shows "Live reload off"
    And the page shows "Classic · Sidebar · match the computer"
    When they click "Shared lists"
    Then the page shows "Options shared by Choice fields"

  Scenario: In Settings the sidebar is the settings menu
    Given the editor opens "/settings/media" in the browser
    Then "Media" is marked as the current settings page
    And the sidebar has a "Back to content" link
    And the sidebar has a "Collections" link
    When they choose "Appearance" in the sidebar
    Then "Appearance" is marked as the current settings page

  Scenario: A collection's settings keep Collections marked
    Given the editor opens "/settings/collections/posts" in the browser
    Then "Collections" is marked as the current settings page

  Scenario: New collection opens a form, Cancel closes it
    Given the editor opens "/settings/collections" in the browser
    When they click "New collection"
    And they click "Cancel"
    Then the page does not show "Add collection"

  Scenario: Old links to a collection's settings still work
    Given the editor opens "/settings/posts" in the browser
    Then the address is "/settings/collections/posts"
