@F003 @ui @github
Feature: Sign-in and roles on the hosted CMS
  Spec: specs/003-access-control/spec.md — User Stories 1, 2 and 3
  Runs the real app in GitHub mode against the fake GitHub, in Chrome without JavaScript.

  Background:
    Given the default blog configuration
    And the "posts" collection contains:
      | slug          | title         | date       |
      | hello-hamburg | Hello Hamburg | 2026-11-01 |
    And the GitHub user "ana" named "Ana" has the "write" role
    And the GitHub user "max" named "Max" has the "maintain" role
    And the GitHub user "rita" named "Rita" has the "read" role

  @US1
  Scenario: Visitors must sign in first
    Given the editor opens "/posts" in the browser
    Then they are on the sign-in page
    And the page does not show "Hello Hamburg"

  @US1
  Scenario: Writing without a session is refused
    When they send an "default" request to "/posts/new" without the UI
    Then the request is refused with 303
    And the "posts" folder has 1 file

  @US1 @js
  Scenario: Signing in also works with JavaScript on
    Given "ana" signs in with GitHub
    And the editor opens "/posts" in the browser
    Then the page shows "Hello Hamburg"

  @US1
  Scenario: Signing out
    Given "ana" signs in with GitHub
    When they sign out
    And the editor opens "/posts" in the browser
    Then they are on the sign-in page

  @US1
  Scenario: In Panes, the account menu says who is signed in before signing out
    Given the layout is set to "panes"
    And the browser is 1440 by 900 px
    And "max" signs in with GitHub
    When they open the account menu
    Then the account menu shows "Max", "@max" and "Admin"
    When they sign out
    And the editor opens "/posts" in the browser
    Then they are on the sign-in page

  @US1 @js
  Scenario: The account menu also works with JavaScript on
    Given the layout is set to "panes"
    And the browser is 1440 by 900 px
    And "ana" signs in with GitHub
    When they open the account menu
    Then the account menu shows "Ana", "@ana" and "Editor"
    When they press Escape
    Then the account menu is closed

  @F028
  Scenario: The sign-in page says which Bark this is
    Given the editor opens "/posts" in the browser
    Then they are on the sign-in page
    And the page shows Bark's version with a link to its release notes

  @F028
  Scenario: In Sidebar, the version sits under the account
    Given "ana" signs in with GitHub
    And the editor opens "/posts" in the browser
    Then the page shows Bark's version with a link to its release notes

  @F028
  Scenario: In Panes, the version is in the account menu
    Given the layout is set to "panes"
    And the browser is 1440 by 900 px
    And "max" signs in with GitHub
    When they open the account menu
    Then the account menu shows Bark's version

  @F028
  Scenario: In Panes, a newer Bark puts a dot on an admin's avatar and the notice in the menu
    Given Bark "99.0.0" is out
    And the layout is set to "panes"
    And the browser is 1440 by 900 px
    And "max" signs in with GitHub
    Then the account button says a Bark update is out
    When they open the account menu
    Then the update notice says "Bark 99.0.0 is out" and "#v99.0.0"

  @F028
  Scenario: Editors don't hear about updates, since they can't update the site
    Given Bark "99.0.0" is out
    And "ana" signs in with GitHub
    And the editor opens "/posts" in the browser
    Then the page shows Bark's version with a link to its release notes
    And there is no update notice

  @US2
  Scenario: Editors can create entries
    Given "ana" signs in with GitHub
    And the editor opens "/posts/new" in the browser
    When they fill in "Title" with "Moin"
    And they fill in "Date" with "2026-12-07"
    And they press "Save"
    Then the page shows "Saved"
    And the latest change to "posts/moin.md" is "Create posts/moin.md" by "Ana"

  @US2
  Scenario: Editors don't see or reach Settings
    Given "ana" signs in with GitHub
    Then there is no "Settings" link
    When they send an "addCollection" request to "/settings/collections" without the UI
    Then the request is refused with 403
    And the response says "You don't have permission to change the configuration"
    And the configuration has no collection "hacked"

  @US3
  Scenario: Admins can use Settings
    Given "max" signs in with GitHub
    And the editor opens "/settings/collections?new" in the browser
    When they fill in "Label" with "Games"
    And they press "Add collection"
    Then the page shows "Saved"
    And the latest change to "bark.config.yml" is 'Add collection "Games"' by "Max"

  Scenario: GitHub refusing the sign-in shows a message, not an error page
    Given GitHub refuses the next sign-in
    When "max" signs in with GitHub
    Then they are on the sign-in page
    And the page shows "GitHub refused the sign-in"

  @US3
  Scenario: People with only Read access are turned away
    Given "rita" signs in with GitHub
    Then the page shows "You don't have access to this CMS"
    And the page does not show "Hello Hamburg"

  @F040
  Scenario: Without the demo, the sign-in page offers none
    Given the editor opens "/auth/signin" in the browser
    Then there is no "Try the demo" link
    When they ask for "/auth/demo" without the UI
    Then the request is refused with 404

  # Spec: specs/060-install-step/spec.md
  @F060
  Scenario: The repository's owner is told that the app isn't installed
    Given the GitHub user "barkhalla" named "Barkhalla" has the "admin" role
    And Bark's GitHub App is not installed on the repository
    When "barkhalla" signs in with GitHub
    Then they are on the sign-in page
    And the page shows "Bark's GitHub App isn't installed on barkhalla/site yet, so nobody can sign in."
    And the page links to installing the app "bark-barkhalla-site"
    And the page does not show "You don't have access to this CMS"

  @F060
  Scenario: Someone else is told that the app may not be installed
    Given Bark's GitHub App is not installed on the repository
    When "ana" signs in with GitHub
    Then they are on the sign-in page
    And the page shows "GitHub doesn't show barkhalla/site to Bark for your account."
    And the page links to installing the app "bark-barkhalla-site"

  @F060
  Scenario: With the app installed, too little access is still "no access"
    When "rita" signs in with GitHub
    Then the page shows "You don't have access to this CMS"
    And the page does not show "Install the app on GitHub"
