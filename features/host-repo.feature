@F053
Feature: The repository from the host
  Spec: specs/053-host-repo/spec.md
  Without GITHUB_REPO, the build takes the repository from the host that builds it,
  so a site deployed with a button needs no variables to find its content.

  Scenario: A production build on Netlify
    Given the build runs with:
      | variable       | value                             |
      | NETLIFY        | true                              |
      | REPOSITORY_URL | https://github.com/paper/lanterns |
      | BRANCH         | trunk                             |
      | CONTEXT        | production                        |
    Then the CMS edits "paper/lanterns" on "trunk" in ""

  Scenario: A deploy preview on Netlify keeps the main branch
    Given the build runs with:
      | variable       | value                             |
      | NETLIFY        | true                              |
      | REPOSITORY_URL | https://github.com/paper/lanterns |
      | BRANCH         | new-colours                       |
      | CONTEXT        | deploy-preview                    |
    Then the CMS edits "paper/lanterns" on "main" in ""

  Scenario: A production build on Vercel
    Given the build runs with:
      | variable              | value      |
      | VERCEL                | 1          |
      | VERCEL_ENV            | production |
      | VERCEL_GIT_PROVIDER   | github     |
      | VERCEL_GIT_REPO_OWNER | paper      |
      | VERCEL_GIT_REPO_SLUG  | lanterns   |
      | VERCEL_GIT_COMMIT_REF | trunk      |
    Then the CMS edits "paper/lanterns" on "trunk" in ""

  Scenario: A preview on Vercel keeps the main branch
    Given the build runs with:
      | variable              | value       |
      | VERCEL                | 1           |
      | VERCEL_ENV            | preview     |
      | VERCEL_GIT_PROVIDER   | github      |
      | VERCEL_GIT_REPO_OWNER | paper       |
      | VERCEL_GIT_REPO_SLUG  | lanterns    |
      | VERCEL_GIT_COMMIT_REF | new-colours |
    Then the CMS edits "paper/lanterns" on "main" in ""

  Scenario: A build on AWS Amplify
    Given the build runs with:
      | variable      | value                                  |
      | AWS_APP_ID    | d123                                   |
      | AWS_CLONE_URL | https://github.com/paper/lanterns.git |
      | AWS_BRANCH    | trunk                                  |
    Then the CMS edits "paper/lanterns" on "main" in ""

  Scenario: The content folder comes from bark build
    Given the build runs with:
      | variable           | value                             |
      | NETLIFY            | true                              |
      | REPOSITORY_URL     | https://github.com/paper/lanterns |
      | CONTEXT            | production                        |
      | BRANCH             | main                              |
      | BARK_CONTENT_DIR   | src/content                       |
    Then the CMS edits "paper/lanterns" on "main" in "src/content"

  Scenario: GITHUB_REPO turns the host's values off
    Given the build runs with:
      | variable           | value                             |
      | NETLIFY            | true                              |
      | REPOSITORY_URL     | https://github.com/paper/lanterns |
      | CONTEXT            | production                        |
      | BRANCH             | trunk                             |
      | BARK_CONTENT_DIR   | src/content                       |
    And the CMS runs with:
      | variable    | value        |
      | GITHUB_REPO | paper/studio |
    Then the CMS edits "paper/studio" on "main" in ""

  Scenario: GITHUB_BRANCH and GITHUB_CONTENT_DIR each win over the host
    Given the build runs with:
      | variable           | value                             |
      | NETLIFY            | true                              |
      | REPOSITORY_URL     | https://github.com/paper/lanterns |
      | CONTEXT            | production                        |
      | BRANCH             | trunk                             |
      | BARK_CONTENT_DIR   | src/content                       |
    And the CMS runs with:
      | variable           | value   |
      | GITHUB_BRANCH      | edits   |
      | GITHUB_CONTENT_DIR | content |
    Then the CMS edits "paper/lanterns" on "edits" in "content"

  Scenario: A repository that isn't on GitHub is not taken
    Given the build runs with:
      | variable       | value                             |
      | NETLIFY        | true                              |
      | REPOSITORY_URL | https://gitlab.com/paper/lanterns |
      | CONTEXT        | production                        |
    Then the CMS has no repository

  Scenario: A build on your own computer has no repository
    Given the build runs with:
      | variable | value |
    Then the CMS has no repository
