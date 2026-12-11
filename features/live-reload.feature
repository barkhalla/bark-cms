@F012
Feature: Live reload for the site
  Spec: specs/012-live-reload/spec.md

  Background:
    Given the default blog configuration

  @US1
  Scenario: Live reload is off until an admin turns it on
    Then live reload is off

  @US1
  Scenario: Turning it on and off in Settings
    When the editor turns live reload on
    Then live reload is on
    And the configuration file still contains "live_reload: true"
    When the editor turns live reload off
    Then live reload is off
    And the configuration file does not contain "site:"

  @US1
  Scenario: The setting must be true or false
    Given the configuration file contains:
      """
      site:
        live_reload: "yes"
      collections:
        - name: posts
          folder: posts
          fields:
            - { name: title, type: string }
      """
    When the editor opens the CMS
    Then they see the configuration error "site.live_reload must be true or false"

  @US1 @ui
  Scenario: The checkbox and the tag to paste
    Given the editor opens "/settings/publishing" in the browser
    When they tick "Live reload"
    And they press "Save publishing"
    Then live reload is on
    And the page shows the script tag for "/live-reload.js"
    And "Save publishing" is on its own line under "Live reload"

  @US1 @ui
  Scenario: Off, the button still sits under the checkbox
    Given the editor opens "/settings/publishing" in the browser
    Then "Save publishing" is on its own line under "Live reload"

  @US3 @ui @js
  Scenario: A page reloads when a new deploy is live, and only then
    Given a site page that includes Bark's live reload script, with live reload on
    When the deploy stays the same and the tab becomes visible
    Then the page has not reloaded
    When a new deploy goes live and the tab becomes visible
    Then the page has reloaded

  @US3 @ui @js
  Scenario: A page opened while live reload was off reloads once a deploy turns it on
    Given a site page that includes Bark's live reload script, with live reload off
    When a new deploy turns live reload on and the tab becomes visible
    Then the page has reloaded

  @US3 @ui @js
  Scenario: With live reload off, a new deploy doesn't reload the page
    Given a site page that includes Bark's live reload script, with live reload off
    When a new deploy goes live and the tab becomes visible
    Then the page has not reloaded
