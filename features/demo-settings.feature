@F040
Feature: Turning the demo on
  Spec: specs/040-demo/spec.md

  Background:
    Given the default blog configuration

  Scenario: The demo is off until an admin turns it on
    Then the demo is off

  Scenario: Turning it on and off in Settings keeps live reload as it was
    When the editor turns live reload on
    And the editor turns the demo on
    Then the demo is on
    And live reload is on
    And the configuration file still contains "demo: true"
    When the editor turns the demo off
    Then the demo is off
    And live reload is on

  Scenario: The setting must be true or false
    Given the configuration file contains:
      """
      site:
        demo: "yes"
      collections:
        - name: posts
          folder: posts
          fields:
            - { name: title, type: string }
      """
    When the editor opens the CMS
    Then they see the configuration error "site.demo must be true or false"

  @ui
  Scenario: The checkbox and the way in
    Given the editor opens "/settings/publishing" in the browser
    When they tick "Demo for everyone"
    And they press "Save publishing"
    Then the demo is on
    And the page shows "/auth/demo"
