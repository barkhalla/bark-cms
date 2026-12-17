@ui @F059
Feature: Entries in several languages, in the browser
  Spec: specs/059-multilingual-entries/spec.md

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
      """
    And the file "posts/en/spring-tour.md" contains:
      """
      ---
      title: Spring tour dates
      summary: Twelve nights across the north.
      ---
      """
    And the file "posts/de/spring-tour.md" contains:
      """
      ---
      title: Frühlingstour
      summary: Zwölf Abende im Norden.
      ---
      """
    And the file "posts/en/new-record.md" contains:
      """
      ---
      title: The new record
      summary: Recorded in a barn over one winter.
      ---
      """

  @US1
  Scenario: The list marks what isn't in German yet, and the sidebar counts it
    Given the editor opens "/posts" in the browser
    Then the row "The new record" shows the badges "DE missing"
    And the row "Spring tour dates" shows no badges
    And the sidebar link "Journal" says "DE 1"
    When they show "DE missing"
    Then the list shows "The new record"

  @US2
  Scenario: Writing German for the first time creates its file
    Given the editor opens "/posts/new-record" in the browser
    Then the page shows "Missing in Deutsch"
    And the page shows "saving creates it"
    When they fill in "Title (Deutsch)" with "Die neue Platte"
    And they press "Save"
    Then the file "posts/de/new-record.md" exists

  @US3
  Scenario: Deleting only German keeps English
    Given the editor opens "/posts/spring-tour?lang=de" in the browser
    When they tick "Only Deutsch"
    And they tick "Yes, delete “Spring tour dates”."
    And they press "Delete entry"
    Then the page shows "Deutsch deleted. The other languages are still there."
    And the file "posts/de/spring-tour.md" does not exist
    And the file "posts/en/spring-tour.md" exists

  @US3
  Scenario: An entry in one language has no choice to make
    Given the editor opens "/posts/new-record" in the browser
    Then the page does not show "Only Deutsch"
