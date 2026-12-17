@F059
Feature: Entries in several languages
  Spec: specs/059-multilingual-entries/spec.md
  One entry, one file per language with the same slug: a folder per language
  or the language in the file's name.

  Background:
    Given the configuration file contains:
      """
      i18n: { locales: [en, de], default: en }
      collections:
        - name: posts
          label: Journal
          folder: posts/{locale}
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: summary, label: Summary, type: text }
            - { name: date, label: Date, type: date, translate: false }
            - { name: body, label: Text, type: markdown }
      """
    And the file "posts/en/spring-tour.md" contains:
      """
      ---
      title: Spring tour dates
      summary: Twelve nights across the north.
      date: 2026-03-02
      ---

      We leave on the first of April.
      """
    And the file "posts/de/spring-tour.md" contains:
      """
      ---
      title: Frühlingstour
      date: 2026-03-02
      ---

      Wir fahren am ersten April los.
      """
    And the file "posts/en/new-record.md" contains:
      """
      ---
      title: The new record
      summary: Recorded in a barn over one winter.
      date: 2026-02-10
      ---

      Nine songs, one microphone.
      """

  @US1
  Scenario: One row per entry, and a badge where a language is missing
    When the editor opens the "posts" collection
    Then they see the entries in this order:
      | Spring tour dates |
      | The new record    |
    And the entry "new-record" shows the badges "DE missing"
    And the entry "spring-tour" shows the badges ""

  @US1
  Scenario: The language in the file's name works the same
    Given the configuration file contains:
      """
      i18n: { locales: [en, de], default: en }
      collections:
        - name: posts
          label: Journal
          folder: journal
          slug: "{{year}}-{{slug}}.{locale}"
          fields:
            - { name: title, label: Title, type: string }
      """
    And the file "journal/2026-hello.en.md" contains:
      """
      ---
      title: Hello
      ---
      """
    And the file "journal/2026-hello.de.md" contains:
      """
      ---
      title: Hallo
      ---
      """
    And the file "journal/2026-later.en.md" contains:
      """
      ---
      title: Later
      ---
      """
    When the editor opens the "posts" collection
    Then they see the entries in this order:
      | Hello |
      | Later |
    And the entry "2026-later" shows the badges "DE missing"

  @US1
  Scenario: An entry opens in every language, with what is missing named
    When the editor opens the translated entry "spring-tour" of "posts"
    Then the entry field "de.title" shows "Frühlingstour"
    And the entry field "en.summary" shows "Twelve nights across the north."
    And the entry's missing texts are "de.summary"

  @US2
  Scenario: Writing German for the first time creates its file, and only it
    When the editor saves the translated entry "new-record" of "posts" with:
      | de.title | Die neue Platte            |
      | de.body  | Neun Lieder, ein Mikrofon. |
    Then the commit changed only "posts/de/new-record.md"
    And the file "posts/de/new-record.md" holds:
      """
      ---
      title: Die neue Platte
      date: 2026-02-10
      ---
      Neun Lieder, ein Mikrofon.
      """

  @US2
  Scenario: Nothing written in German makes no German file
    When the editor saves the translated entry "new-record" of "posts" with:
      | en.title | The new record (remastered) |
    Then the commit changed only "posts/en/new-record.md"
    And the file "posts/de/new-record.md" does not exist

  @US2
  Scenario: A new entry is written in the default language only
    When the editor creates a "posts" entry with:
      | title | Autumn |
    Then the file "posts/en/autumn.md" exists
    And the file "posts/de/autumn.md" does not exist

  @US3
  Scenario: Deleting only German keeps English
    When the editor deletes only "de" of "spring-tour" from "posts"
    Then the file "posts/de/spring-tour.md" does not exist
    And the file "posts/en/spring-tour.md" exists

  @US3
  Scenario: Deleting every language removes every file
    When the editor deletes "spring-tour" from "posts" and confirms
    Then the file "posts/de/spring-tour.md" does not exist
    And the file "posts/en/spring-tour.md" does not exist

  @US4
  Scenario: bark check notes what isn't written yet
    When the content is checked
    Then the check has 0 problems
    And the check notes include "posts/new-record: not written in de yet"

  Scenario: {locale} needs the languages
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: Journal
          folder: posts/{locale}
          fields:
            - { name: title, label: Title, type: string }
      """
    When the editor opens the CMS
    Then they see the configuration error "Collection "posts" has {locale}, so set the languages first (i18n: locales)"

  Scenario: {locale} goes at the end of the slug
    Given the configuration file contains:
      """
      i18n: { locales: [en, de] }
      collections:
        - name: posts
          label: Journal
          folder: posts
          slug: "{locale}-{{slug}}"
          fields:
            - { name: title, label: Title, type: string }
      """
    When the editor opens the CMS
    Then they see the configuration error "Collection "posts": slug: {locale} goes once, at the end, after a dot, e.g. '{{slug}}.{locale}'"
