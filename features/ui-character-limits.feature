@ui @F055
Feature: Character limits in the browser
  Spec: specs/055-character-limits/spec.md

  Background:
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: Posts
          folder: posts
          fields:
            - { name: title, label: Title, type: string, required: true, max_length: 20, hard_limit: true }
            - { name: seo_title, label: SEO title, type: string, max_length: 10 }
            - { name: summary, label: Summary, type: text, min_length: 30 }
            - { name: description, label: Description, type: text, min_length: 12, hard_limit: true }
            - { name: seo, label: SEO, type: object, side: true, preview: search, fields: [ { name: title, label: Search title, type: string, max_length: 50 } ] }
            - { name: body, label: Text, type: markdown }
      """
    And the "posts" collection contains:
      | slug  | title | summary          |
      | hello | Hello | The first post.  |

  @US1
  Scenario: The count sits beside the label and belongs to the field
    Given the editor opens "/posts/hello" in the browser
    Then the count of "Title" says "5 / 20"
    And the count of "Summary" says "15 · 15 to go"
    And the count of "Summary" is a warning

  @US1 @js
  Scenario: Going over a suggested length warns, and Save still works
    Given the editor opens "/posts/hello" in the browser
    And the save status says "No unsaved changes"
    When they fill in "SEO title" with "Hello from Hamburg"
    Then the count of "SEO title" says "18 / 10 · 8 over"
    And the count of "SEO title" is a warning
    And the "Save" button is switched on
    And the page shows "Title 5 / 50"

  @US1 @js
  Scenario: Going over a hard limit says so, and Save stays on
    Given the editor opens "/posts/hello" in the browser
    And the save status says "No unsaved changes"
    When they fill in "Title" with "Hello from our new site"
    Then the count of "Title" says "23 / 20 · 3 over"
    And the count of "Title" is a limit
    And the save status says "Shorten Title to save"
    And the "Save" button is switched on
    And the page shows "At most 20 characters. Remove 3 to save."
    When they fill in "Title" with "Hello again"
    Then the count of "Title" says "11 / 20"
    And the save status says "Unsaved changes"

  @US2 @js
  Scenario: Saving with two problems lists them, moves the focus there, and saves nothing
    Given the editor opens "/posts/hello" in the browser
    And the save status says "No unsaved changes"
    When they fill in "Title" with "Hello from our new site"
    And they fill in "Description" with "Too short"
    Then the save status says "Fix 2 fields to save"
    When they press "Save" without waiting
    Then the problems box says "There are 2 problems"
    And the problems box lists "Title: at most 20 characters. Remove 3 to save."
    And the problems box lists "Description: at least 12 characters. Add 3 to save."
    And the focus is on the problems box
    And the save status says "Not saved: 2 problems"
    And the file "posts/hello.md" still has "title" set to "Hello"
    When they follow the problem "Description: at least 12 characters. Add 3 to save."
    Then the focus is in "Description"
    When they fill in "Description" with "Long enough now"
    Then the problems box says "There is 1 problem"
    And the save status says "Not saved: 1 problem"
    When they fill in "Title" with "Hello again"
    Then there is no problems box
    And the save status says "Unsaved changes"
    When they save
    Then the save status says "Saved just now"
    And the file "posts/hello.md" still has "title" set to "Hello again"

  @US1
  Scenario: Without JavaScript the server holds the save and says why
    Given the editor opens "/posts/hello" in the browser
    When they fill in "Title" with "Hello from our new site"
    And they save
    Then the problems box says "There is 1 problem"
    And the problems box lists "Title: at most 20 characters. Remove 3 to save."
    And the file "posts/hello.md" still has "title" set to "Hello"
