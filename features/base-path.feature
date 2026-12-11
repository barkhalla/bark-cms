@F004 @ui
Feature: The CMS lives under a path of the site
  Spec: specs/004-base-path/spec.md
  Run the whole UI suite under a path with: BARK_BASE_PATH=/admin npm run test:ui

  Background:
    Given the default blog configuration
    And the "posts" collection contains:
      | slug          | title         | date       |
      | hello-hamburg | Hello Hamburg | 2026-11-01 |

  @US1
  Scenario: Every page keeps links and forms inside the CMS
    Given the editor opens "/" in the browser
    Then every link and form on the page stays inside the CMS
    When they click "Blog posts"
    Then every link and form on the page stays inside the CMS
    When they click "Hello Hamburg"
    Then every link and form on the page stays inside the CMS
    When the editor opens "/settings/collections/posts" in the browser
    Then every link and form on the page stays inside the CMS

  @US1
  Scenario: Paths outside the CMS belong to the public site
    Then the CMS does not answer "/posts"

  @US1 @github
  Scenario: Signing in comes back under the CMS path
    Given the GitHub user "ana" named "Ana" has the "write" role
    And "ana" signs in with GitHub
    And the editor opens "/posts" in the browser
    Then the page shows "Hello Hamburg"
    And every link and form on the page stays inside the CMS
