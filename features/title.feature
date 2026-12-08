Feature: Long titles
  The title is one line of text, but a long one wraps on screen instead of
  being cut off.

  Background:
    Given the default blog configuration

  Scenario: A line break in a title is saved as a space
    When the editor creates a "posts" entry titled "Dimenshaper is coming" and "to Early Access" on two lines
    Then the file "posts/dimenshaper-is-coming-to-early-access.md" exists
    And its frontmatter has "title" set to "Dimenshaper is coming to Early Access"

  @ui
  Scenario: A long title wraps and is shown whole
    Given the "posts" collection contains:
      | slug | title                                                      | date       |
      | long | Dimenshaper is coming to Early Access on every platform we know | 2026-12-01 |
    And the browser is 1280 by 900 px
    When the editor opens "/posts/long" in the browser
    Then the title field shows all of its text on more than one line
