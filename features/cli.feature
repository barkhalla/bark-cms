@F005 @cli
Feature: The hugin command in another project
  Spec: specs/005-hugin-cli/spec.md
  Each scenario creates a temporary project that "installed" Hugin and runs
  the real command in it. Slow (real Vite builds): npm run test:cli

  Background:
    Given a project with Hugin installed and the example content in "src/content"

  @US3
  Scenario: Valid content passes the check
    When the developer runs "hugin check --content src/content"
    Then the command succeeds
    And it prints "✓ 2 collections, 3 entries"

  @US3
  Scenario: A broken entry fails the check
    Given the project file "src/content/posts/broken.md" contains malformed frontmatter
    When the developer runs "hugin check --content src/content"
    Then the command fails with exit code 1
    And it prints "posts/broken.md: unreadable frontmatter"

  @US3
  Scenario: A missing required field fails the check
    Given the project file "src/content/posts/hello.md" contains:
      """
      ---
      date: 2026-12-07
      ---
      No title here.
      """
    When the developer runs "hugin check --content src/content"
    Then the command fails with exit code 1
    And it prints "posts/hello.md: Title is required"

  @US1
  Scenario: Building the CMS into a site keeps the site's files
    Given the project file "dist/index.html" contains "<h1>Barkhalla</h1>"
    When the developer runs "hugin build --base /admin --out dist/admin --adapter netlify"
    Then the command succeeds
    And the project has the folder "dist/admin/_app"
    And the project file "dist/index.html" still contains "<h1>Barkhalla</h1>"
    And the project's Netlify function "hugin-render.mjs" only answers "/admin" and "/admin/*"

  @US1
  Scenario: Building twice gives the same result
    When the developer runs "hugin build --base admin/ --out dist/admin --adapter netlify"
    And the developer runs "hugin build --base /admin --out dist/admin --adapter netlify"
    Then the command succeeds
    And the project has the folder "dist/admin/_app"

  @US1
  Scenario: A plain Node server for self-hosting
    When the developer runs "hugin build --base /studio --out cms-server --adapter node"
    Then the command succeeds
    And the project has the file "cms-server/index.js"

  @US1
  Scenario Outline: Wrong usage is explained
    When the developer runs "<command>"
    Then the command fails with exit code 2
    And it prints "<message>"

    Examples:
      | command                                                     | message                                                  |
      | hugin build --out dist/admin                                | --base is required, e.g. --base /admin                   |
      | hugin build --base /admin --out dist/cms --adapter netlify  | --out must end with the base path (/admin), e.g. dist/admin |
      | hugin deploy                                                | Unknown command: deploy                                  |

  @US2
  Scenario: Editing a project's content locally
    When the developer starts "hugin dev --content src/content --port 5180"
    Then "http://localhost:5180/" lists the collection "Blog posts"
    When the developer stops it
    Then nothing answers on "http://localhost:5180/"

  @US4
  Scenario: The example site reads its content and gets the CMS at /admin
    Given a copy of the example site with its dependencies installed
    When the developer runs the example's "build" script
    Then the command succeeds
    And the project file "dist/index.html" still contains "Dimenshaper is coming to Early Access"
    And the project file "dist/index.html" still contains "Eytran"
    And the project has the folder "dist/admin/_app"
