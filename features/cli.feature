@F005 @cli
Feature: The bark command in another project
  Spec: specs/005-bark-cli/spec.md
  Each scenario creates a temporary project that "installed" Bark and runs
  the real command in it. Slow (real Vite builds): npm run test:cli

  Background:
    Given a project with Bark installed and the example content in "src/content"

  @US3
  Scenario: Valid content passes the check
    When the developer runs "bark check --content src/content"
    Then the command succeeds
    And it prints "✓ 2 collections, 3 entries"

  @US3 @F057
  Scenario: Accessibility notes pass the check, and fail it with --strict
    Given the project file "src/content/posts/vague.md" contains:
      """
      ---
      title: Vague
      date: 2026-12-16
      ---
      Tickets are [here](https://example.com).
      """
    When the developer runs "bark check --content src/content"
    Then the command succeeds
    And it prints "posts/vague.md: Body: the link “here” doesn't say where it goes (line 1)"
    When the developer runs "bark check --content src/content --strict"
    Then the command fails with exit code 1
    And it prints "posts/vague.md: Body: the link “here” doesn't say where it goes (line 1)"

  @US3
  Scenario: A broken entry fails the check
    Given the project file "src/content/posts/broken.md" contains malformed frontmatter
    When the developer runs "bark check --content src/content"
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
    When the developer runs "bark check --content src/content"
    Then the command fails with exit code 1
    And it prints "posts/hello.md: Title is required"

  @US1
  Scenario: Building the CMS into a site keeps the site's files
    Given the project file "dist/index.html" contains "<h1>Barkhalla</h1>"
    When the developer runs "bark build --base /admin --out dist/admin --adapter netlify"
    Then the command succeeds
    And the project has the folder "dist/admin/_app"
    And the project file "dist/index.html" still contains "<h1>Barkhalla</h1>"
    And the project's Netlify function "bark-render.mjs" only answers "/admin" and "/admin/*"
    And the project's Netlify function "bark-render.mjs" runs without any node_modules

  @US1
  Scenario: Building twice gives the same result
    When the developer runs "bark build --base admin/ --out dist/admin --adapter netlify"
    And the developer runs "bark build --base /admin --out dist/admin --adapter netlify"
    Then the command succeeds
    And the project has the folder "dist/admin/_app"

  @US1
  Scenario: A plain Node server for self-hosting
    When the developer runs "bark build --base /studio --out cms-server --adapter node"
    Then the command succeeds
    And the project has the file "cms-server/index.js"
    And the project file "cms-server/client/version.json" says live reload is off

  @F012 @US2
  Scenario: The build publishes the deploy id for live reload
    Given live reload is on in the project's content
    When the developer runs "bark build --base /admin --out dist/admin --adapter netlify --content src/content" with DEPLOY_ID "abc"
    Then the command succeeds
    And the project file "dist/admin/version.json" says live reload is on with id "abc"
    And the project has the file "dist/admin/live-reload.js"

  @F040
  Scenario: With the demo on, the server carries the content it starts from
    Given the demo is on in the project's content
    When the developer runs "bark build --base /admin --out cms-server --adapter node --content src/content"
    Then the command succeeds
    And it prints "demo: on"
    And the built server carries the demo content

  @F012 @US2
  Scenario: Without --content, live reload stays off
    When the developer runs "bark build --base /admin --out dist/admin --adapter netlify"
    Then the command succeeds
    And the project file "dist/admin/version.json" says live reload is off
    And it prints "live reload: off"


  @US1
  Scenario Outline: Wrong usage is explained
    When the developer runs "<command>"
    Then the command fails with exit code 2
    And it prints "<message>"

    Examples:
      | command                                                     | message                                                  |
      | bark build --out dist/admin                                | --base is required, e.g. --base /admin                   |
      | bark build --base /admin --out dist/cms --adapter netlify  | --out must end with the base path (/admin), e.g. dist/admin |
      | bark deploy                                                | Unknown command: deploy                                  |

  @US2
  Scenario: Editing a project's content locally
    When the developer starts "bark dev --content src/content --port 5180"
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
