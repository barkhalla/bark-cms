@F015
Feature: Themes and dark mode
  Spec: specs/015-themes/spec.md

  Background:
    Given the default blog configuration

  @US1
  Scenario: Classic and matching the computer are the defaults
    Then the look is "classic" and "system"

  @US1
  Scenario: Choosing Soft and Always dark, then going back to the defaults
    When the admin sets the look to "soft" and "dark"
    Then the look is "soft" and "dark"
    And the configuration file still contains "theme: soft"
    And the configuration file still contains "appearance: dark"
    When the admin sets the look to "classic" and "system"
    Then the look is "classic" and "system"
    And the configuration file does not contain "site:"

  @US1
  Scenario: The look sits next to live reload
    When the editor turns live reload on
    And the admin sets the look to "soft" and "system"
    Then live reload is on
    And the configuration file still contains "live_reload: true"
    And the configuration file does not contain "appearance:"

  @US3
  Scenario Outline: A wrong value is named
    Given the configuration file contains:
      """
      site:
        <key>: <value>
      collections:
        - name: posts
          label: Posts
          folder: posts
          fields:
            - { name: title, label: Title, type: string, required: true }
      """
    When the editor opens the CMS
    Then they see the configuration error "<message>"

    Examples:
      | key        | value  | message                                      |
      | theme      | purple | site.theme must be classic or soft           |
      | appearance | dim    | site.appearance must be system, light or dark |
      | layout     | tabs   | site.layout must be sidebar or panes          |

  @ui @US1
  Scenario: Saving the look in Settings changes every page
    Given the editor opens "/settings/appearance" in the browser
    When they choose "Soft" and "Always dark"
    And they press "Save appearance"
    Then the look is "soft" and "dark"
    When the editor opens "/posts" in the browser
    Then the page is drawn in "soft" and "dark"

  @ui @US2
  Scenario Outline: Match the computer follows the computer
    Given the computer is set to <scheme>
    When the editor opens "/posts" in the browser
    Then the page background is <shade>

    Examples:
      | scheme | shade |
      | dark   | dark  |
      | light  | light |

  @ui @US2
  Scenario: Always light ignores a dark computer
    Given the look is set to "classic" and "light"
    And the computer is set to dark
    When the editor opens "/posts" in the browser
    Then the page background is light
