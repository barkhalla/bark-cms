@ui @F002
Feature: Settings work in the browser without JavaScript
  Spec: specs/002-schema-editor/spec.md — FR-112

  Background:
    Given the default blog configuration

  Scenario: Adding a collection and a field through Settings
    Given the editor opens "/settings/collections?new" in the browser
    When they fill in "Label" with "Games"
    And they press "Add collection"
    Then the page shows "Saved"
    When they fill in "Label" with "Steam link" in the "Add a field" form
    And they press "Add field"
    Then the "games" collection has a field "steam_link" of type "string"
    And the page lists the field "Steam link"
