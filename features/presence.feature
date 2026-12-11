@F018 @ui @github
Feature: Who is editing
  Spec: specs/018-editing-presence/spec.md
  Two people on the hosted CMS, each in their own browser, against the fake GitHub.

  Background:
    Given the default blog configuration
    And the "posts" collection contains:
      | slug          | title         | date       |
      | hello-hamburg | Hello Hamburg | 2026-11-01 |
    And the GitHub user "ana" named "Ana" has the "write" role
    And the GitHub user "max" named "Max" has the "maintain" role

  @US2
  Scenario: An entry someone is editing opens read-only
    Given "max" is editing "/posts/hello-hamburg"
    And "ana" signs in with GitHub
    When the editor opens "/posts/hello-hamburg" in the browser
    Then the page shows "Max is editing this entry."
    And the "Title" field is read-only
    And there is no "Save" button
    When they click "Edit anyway"
    Then the page shows "Max is also editing this entry."
    And the "Title" field can be changed

  @US2
  Scenario: The entries list shows who is editing
    Given "max" is editing "/posts/hello-hamburg"
    And "ana" signs in with GitHub
    When the editor opens "/posts" in the browser
    Then "Hello Hamburg" is marked "Max is editing"

  @US2
  Scenario: Reading an entry doesn't count as editing it
    Given "max" is editing "/posts/hello-hamburg"
    And "ana" signs in with GitHub
    And the editor opens "/posts/hello-hamburg" in the browser
    When "max" opens "/posts" again
    Then "max" sees nobody editing "Hello Hamburg"

  @US1
  Scenario: A refused save says who saved in between, and keeps what was typed
    Given "ana" signs in with GitHub
    And the editor opens "/posts/hello-hamburg" in the browser
    And "max" saves "/posts/hello-hamburg" with the title "Moin from Max"
    When they fill in "Title" with "Hallo from Ana"
    And they press "Save"
    Then the page shows "Max changed this entry just now"
    And the "Title" field says "Hallo from Ana"
    And the page links to "Open the latest version" in a new tab

  @US2 @js
  Scenario: Closing the editor stops counting as editing
    Given "ana" signs in with GitHub
    And the editor opens "/posts/hello-hamburg" in the browser
    When they click "Posts"
    And "max" opens "/posts/hello-hamburg"
    Then "max" can edit the entry
