@F042
Feature: File names from titles in any alphabet
  A title written in Cyrillic, Greek, Japanese or Arabic keeps its letters in
  the file name, instead of every such entry becoming "untitled".
  Spec: specs/042-slugs/spec.md

  Background:
    Given the default blog configuration

  Scenario Outline: A title keeps its letters in the file name
    When the editor creates a "posts" entry with:
      | title | <title>    |
      | date  | 2026-12-15 |
    Then the entry is saved as "<slug>"
    And the file "posts/<slug>.md" exists
    And the entry "<slug>" in "posts" opens

    Examples:
      | title             | slug             |
      | Привет, Гамбург   | привет-гамбург   |
      | Καλημέρα Αθήνα    | καλημέρα-αθήνα   |
      | 東京の夜          | 東京の夜         |
      | مرحبا بيروت       | مرحبا-بيروت      |
      | Søren's Café      | soren-s-cafe     |
      | Über Hamburg      | ueber-hamburg    |

  Scenario: A second entry with the same title gets -2
    When the editor creates a "posts" entry with:
      | title | Привет     |
      | date  | 2026-12-15 |
    And the editor creates a "posts" entry with:
      | title | Привет     |
      | date  | 2026-12-16 |
    Then the entry is saved as "привет-2"

  Scenario: An existing file with capitals or an underscore opens
    Given the file "posts/About_Us.md" contains:
      """
      ---
      title: About us
      ---
      """
    Then the entry "About_Us" in "posts" opens

  Scenario Outline: A name that could leave the folder is still refused
    When the editor opens the entry "<slug>" in "posts"
    Then the request is refused as not found

    Examples:
      | slug       |
      | ../secret  |
      | a/b        |
      | a\\b       |
      | .hidden    |
      | -dash      |
      | a b        |
      | a.b        |

  @ui
  Scenario: An entry with a Russian title is created and saved in the browser
    When the editor opens "/posts/new" in the browser
    And they fill in "Title" with "Привет, Гамбург"
    And they fill in "Date" with "2026-12-15"
    And they press "Save"
    Then the browser goes to "/posts/%D0%BF%D1%80%D0%B8%D0%B2%D0%B5%D1%82-%D0%B3%D0%B0%D0%BC%D0%B1%D1%83%D1%80%D0%B3?saved=1"
    And the file "posts/привет-гамбург.md" exists
    When they fill in "Title" with "Привет, Гамбург!"
    And they press "Save"
    Then the browser goes to "?saved=1"
    And the file "posts/привет-гамбург.md" still has "title" set to "Привет, Гамбург!"
