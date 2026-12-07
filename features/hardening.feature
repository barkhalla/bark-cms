@F011 @ui
Feature: Safe in production
  Spec: specs/011-production-hardening/spec.md

  Background:
    Given the default blog configuration

  @US1
  Scenario: A server without GITHUB_REPO refuses to open the CMS
    Given a CMS server started with:
      | variable | value |
    When anyone opens the CMS on that server
    Then the response status is 503
    And the response says "GITHUB_REPO is not set"

  @US1
  Scenario: A server without GITHUB_REPO refuses writes too
    Given a CMS server started with:
      | variable | value |
    When anyone posts a new "Blog posts" entry titled "Open door" on that server
    Then the response status is 503

  @US1
  Scenario: BARK_LOCAL=1 keeps local mode for self-hosting
    When anyone opens the CMS
    Then the response status is 200
    And the response says "Blog posts"

  @US2
  Scenario: Half a GitHub configuration is reported without its values
    Given a CMS server started with:
      | variable       | value            |
      | GITHUB_REPO    | barkhalla/site   |
      | GITHUB_CLIENT_ID | client-123     |
      | SESSION_SECRET | too-short-secret |
    When anyone opens the CMS on that server
    Then the response status is 503
    And the response says "GITHUB_CLIENT_SECRET is not set"
    And the response says "SESSION_SECRET must be at least 32 characters"
    And the response does not contain "too-short-secret"

  @US3
  Scenario: Every page tells the browser how to protect the CMS
    When anyone opens the CMS
    Then the response header "content-security-policy" contains "frame-ancestors 'none'"
    And the response header "content-security-policy" contains "script-src 'self'"
    And the response header "x-frame-options" is "DENY"
    And the response header "x-content-type-options" is "nosniff"
    And the response header "referrer-policy" is "same-origin"
    And the response header "x-robots-tag" is "noindex, nofollow"

  @US3
  Scenario: Error pages carry the headers too
    When anyone opens "/no-such-collection" in the CMS
    Then the response status is 404
    And the response header "x-frame-options" is "DENY"

  @US4
  Scenario: An oversized form is refused before anything is written
    When anyone posts a new "Blog posts" entry titled "Huge" with a body of 600 KB
    Then the response status is 413
    And the response says "too large"
    And the file "posts/huge.md" does not exist
