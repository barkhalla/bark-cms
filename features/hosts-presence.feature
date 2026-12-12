@F037
Feature: Who is editing, kept in the media bucket
  Spec: specs/037-hosts/spec.md
  On Vercel and Amplify every request may run in a fresh instance, so the
  records go to the site's bucket, sealed, because a media bucket is often public.

  Background:
    Given a media bucket on the fake S3 with the session secret "s3cret"

  @US3
  Scenario: Another instance sees who is editing
    When "ana" opens "posts/hello-hamburg" on one instance
    Then another instance sees "ana" editing "posts/hello-hamburg"
    And another instance lists "ana" editing in "posts"

  @US3
  Scenario: The bucket shows neither the person nor the entry
    When "ana" opens "posts/hello-hamburg" on one instance
    Then the bucket holds 1 record under ".bark/presence/"
    And no record in the bucket mentions "ana", "posts" or "hello-hamburg"

  @US3
  Scenario: Another secret reads nobody
    When "ana" opens "posts/hello-hamburg" on one instance
    Then an instance with the session secret "other" sees nobody editing "posts/hello-hamburg"

  @US3
  Scenario: Closing the entry removes the record
    When "ana" opens "posts/hello-hamburg" on one instance
    And "ana" closes "posts/hello-hamburg" on another instance
    Then the bucket holds 0 records under ".bark/presence/"

  @US3
  Scenario: A record nobody renewed is ignored and tidied away
    Given "ana" opened "posts/hello-hamburg" 3 minutes ago
    Then another instance lists nobody editing in "posts"
    And the bucket holds 0 records under ".bark/presence/"
