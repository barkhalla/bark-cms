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
    When they fill in "SEO title" with "Hello from Hamburg"
    Then the count of "SEO title" says "18 / 10 · 8 over"
    And the count of "SEO title" is a warning
    And the "Save" button is switched on
    And the page shows "Title 5 / 50"

  @US1 @js
  Scenario: Going over a hard limit holds Save until the text fits
    Given the editor opens "/posts/hello" in the browser
    When they fill in "Title" with "Hello from our new site"
    Then the count of "Title" says "23 / 20 · 3 over"
    And the count of "Title" is a limit
    And the save status says "Shorten Title to save"
    And the "Save" button is switched off
    And the page shows "At most 20 characters. Remove 3 to save."
    When they fill in "Title" with "Hello again"
    Then the count of "Title" says "11 / 20"
    And the save status says "Unsaved changes"
    And the "Save" button is switched on

  @US1
  Scenario: Without JavaScript the server holds the save and says why
    Given the editor opens "/posts/hello" in the browser
    When they fill in "Title" with "Hello from our new site"
    And they save
    Then the page shows "Title: at most 20 characters. Remove 3 to save."
    And the file "posts/hello.md" still has "title" set to "Hello"
