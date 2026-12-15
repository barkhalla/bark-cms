@F040 @ui @demo
Feature: A demo anyone can try
  Spec: specs/040-demo/spec.md
  The site has `site: { demo: true }`. A visitor tries the CMS without signing in,
  on their own copy of the content; nothing reaches the repository or the bucket.

  Scenario: The sign-in page offers the demo
    When a visitor tries the demo
    Then the demo band says "Demo."
    And the editor opens "/posts" in the browser
    And the page shows "Hello Hamburg"

  Scenario: A visitor's save stays theirs
    When a visitor tries the demo
    And the editor opens "/posts/hello-hamburg" in the browser
    And they fill in "Title" with "Hallo Hamburg"
    And they press "Save"
    And the editor opens "/posts" in the browser
    Then the page shows "Hallo Hamburg"
    And nothing was committed to the repository
    And another visitor sees "Hello Hamburg" on "/posts"

  Scenario: A visitor can try Settings too
    When a visitor tries the demo
    And the editor opens "/settings" in the browser
    Then the page shows "Posts"

  Scenario: The demo never signs an upload to the site's bucket
    When a visitor tries the demo
    And the visitor asks for a link to upload "song.mp3" to the bucket
    Then the request is refused with 409
    And the response says "The demo doesn't upload"

  Scenario: Leaving the demo
    When a visitor tries the demo
    And they press "Leave the demo"
    Then they are on the sign-in page
