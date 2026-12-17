@F054 @ui
Feature: The first-run screen
  Spec: specs/054-first-run/spec.md
  A Bark that knows its repository but has no GitHub App yet leads to a screen
  that creates the app, instead of a 503.

  Scenario: Every page of the CMS leads to the first-run screen
    Given a Bark deployed for the fake repository without its GitHub App
    When someone opens "/posts" on it
    Then the page shows "Bark isn't connected to GitHub yet"
    And the page names the fake repository
    And there is a "Create the GitHub App" button

  Scenario: The button asks GitHub for Bark's app, without JavaScript
    Given a Bark deployed for the fake repository without its GitHub App
    When someone opens "/" on it
    And they press "Create the GitHub App"
    Then GitHub was asked for a public app called "Bark barkhalla site" that signs in at "/auth/callback"
    And GITHUB_CLIENT_ID says "Iv1.fakeclientid"
    And GITHUB_CLIENT_SECRET says "fake-client-secret"
    And the page shows a new SESSION_SECRET
    And the page links to installing the app on the fake repository
    And GITHUB_CLIENT_ID is marked "Not secret"
    And GITHUB_CLIENT_SECRET is marked "Secret"
    And SESSION_SECRET is marked "Secret"
    And the values come before the link "Install the app on GitHub", which opens in a new tab
    And the page shows "nobody can sign in, not even you"
    And the page's HTML has no "PRIVATE KEY"

  Scenario: The values are never cached
    Given a Bark deployed for the fake repository without its GitHub App
    When someone opens "/" on it
    And they press "Create the GitHub App"
    Then the last page was not to be cached

  Scenario: An answer that isn't for this browser is refused
    Given a Bark deployed for the fake repository without its GitHub App
    When someone opens "/auth/setup?code=manifest-code&state=someone-else" on it
    Then the page shows "This answer from GitHub isn't for this browser"
    And the page's HTML has no "Iv1.fakeclientid"

  Scenario: A code GitHub doesn't take anymore says how to start again
    Given a Bark deployed for the fake repository without its GitHub App
    When someone opens "/" on it
    And GitHub answers with the code "already-used"
    Then the page shows "GitHub didn't hand over the app"
    And the page shows "delete"

  @github
  Scenario: Once Bark is set up, the screen is gone
    Given the editor opens "/auth/setup" in the browser
    Then they are on the sign-in page
