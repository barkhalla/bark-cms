@F055
Feature: Character limits on text fields
  Spec: specs/055-character-limits/spec.md
  A field can say how many characters it may have: a warning by default, a limit with hard_limit.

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
            - { name: summary, label: Summary, type: text, min_length: 12, hard_limit: true }
            - { name: body, label: Text, type: markdown }
      """
    And the "posts" collection contains:
      | slug  | title | summary              |
      | hello | Hello | The very first post. |

  @US1
  Scenario: A warning never stops a save
    When the editor changes "hello" in "posts" to:
      | seo_title | Hello from our new site |
    Then the file "posts/hello.md" exists
    And its frontmatter has "seo_title" set to "Hello from our new site"

  @US1
  Scenario: A hard limit refuses a text that is too long
    When the editor changes "hello" in "posts" to:
      | title | Hello from our new site |
    Then the form shows the error "Title: at most 20 characters. Remove 3 to save."
    And the file "posts/hello.md" still has "title" set to "Hello"

  @US1
  Scenario: A hard minimum refuses a text that is too short
    When the editor changes "hello" in "posts" to:
      | summary | Too short |
    Then the form shows the error "Summary: at least 12 characters. Add 3 to save."

  @US1
  Scenario: Characters are counted as a reader sees them
    # 19 characters on screen; the family emoji alone is 5 code points
    When the editor changes "hello" in "posts" to:
      | title | Café 👨‍👩‍👧 in Hamburg!! |
    Then the file "posts/hello.md" exists
    And its frontmatter has "title" set to "Café 👨‍👩‍👧 in Hamburg!!"

  @US2
  Scenario Outline: A limit that can't work is a configuration error
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: Posts
          folder: posts
          fields:
            - { name: title, label: Title, type: <type>, <limits> }
      """
    When the editor opens the CMS
    Then they see the configuration error "<error>"

    Examples:
      | type   | limits                            | error                                                                    |
      | number | max_length: 10                    | Field "title" in collection "posts": max_length and min_length are for string and text fields |
      | string | max_length: 0                     | Field "title" in collection "posts": max_length must be a whole number above 0         |
      | string | min_length: 20, max_length: 10    | Field "title" in collection "posts": min_length is more than max_length                |
      | string | hard_limit: true                  | Field "title" in collection "posts": hard_limit needs max_length or min_length         |

  @US3
  Scenario: bark check reports a broken limit as an error and a long text as a note
    Given the "posts" collection contains:
      | slug | title                   | seo_title               | summary              |
      | long | Hello from our new site | Hello from our new site | The very first post. |
    When the content is checked
    Then the check reports 'posts/long.md: Title: 23 characters, at most 20'
    And the check notes include "posts/long.md: SEO title: 23 characters, 10 suggested"

  @US4
  Scenario: Settings writes the length of a field, and empties it
    When the editor sets the length of "seo_title" in "posts" to at least "5" and at most "60" without a hard limit
    Then the configuration has the text "min_length: 5"
    And the configuration has the text "max_length: 60"
    When the editor sets the length of "seo_title" in "posts" to at least "" and at most "" with a hard limit
    Then the settings form shows the error 'Field "seo_title" in collection "posts": hard_limit needs max_length or min_length'
    When the editor sets the length of "seo_title" in "posts" to at least "" and at most "" without a hard limit
    Then the configuration file does not contain "min_length: 5"
    And the configuration file does not contain "max_length: 60"
