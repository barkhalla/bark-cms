@ui @F024
Feature: Pages in several languages, in the browser
  Spec: specs/024-bilingual/spec.md

  Background:
    Given the configuration file contains:
      """
      i18n: { locales: [en, de], default: en }
      collections:
        - name: texts
          label: Texts
          files:
            - name: site
              label: Site texts
              file: i18n/{locale}.json
              fields:
                - { name: HERO, label: Hero, type: string }
                - { name: PODCAST, label: Podcast, type: text }
                - { name: COMPANY, label: Company, type: string, translate: false }
      """
    And the file "i18n/en.json" contains:
      """
      { "HERO": "Hello, I am Kseniia", "PODCAST": "Get to know me in 2 minutes", "COMPANY": "Deloitte" }
      """
    And the file "i18n/de.json" contains:
      """
      { "HERO": "Hallo, ich bin Kseniia", "COMPANY": "Deloitte" }
      """

  @US1
  Scenario: Both languages side by side, with what is missing named
    Given the editor opens "/texts/site" in the browser
    Then the sidebar link "Site texts" says "DE 1"
    And the page shows "Missing in Deutsch"
    And the "Hero (English)" field is shown
    And the "Hero (Deutsch)" field still says "Hallo, ich bin Kseniia"
    And the page shows "Same in English and Deutsch"

  @US2
  Scenario: Without JavaScript, Copy from English fills the field, and Save writes it
    Given the editor opens "/texts/site" in the browser
    When they press "Copy from English"
    Then the page shows "Not saved yet."
    And the "Podcast (Deutsch)" field still says "Get to know me in 2 minutes"
    When they press "Save"
    Then the file "i18n/de.json" says "Get to know me in 2 minutes" for "PODCAST"
    And the page does not show "Missing in Deutsch"

  @US2
  Scenario: Only what is missing
    Given the editor opens "/texts/site" in the browser
    When they switch on "Only what’s missing"
    Then the page shows "Everything else is in English and Deutsch: 1 text."
    And the "Hero (Deutsch)" field is not shown
    And the "Podcast (Deutsch)" field is shown

  @US1 @js
  Scenario: On a phone, one language at a time, and switching keeps what was typed
    Given the browser is 390 px wide
    And the editor opens "/texts/site" in the browser
    Then the "Hero (English)" field is not shown
    And the page shows "Hello, I am Kseniia"
    When they fill in "Hero (Deutsch)" with "Hallo!"
    And they click "English"
    Then the "Hero (English)" field is shown
    And the "Hero (Deutsch)" field is not shown
    When they press "Save"
    Then the file "i18n/de.json" says "Hallo!" for "HERO"
