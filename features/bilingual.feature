@F024
Feature: Pages in several languages
  Spec: specs/024-bilingual/spec.md
  One page, one file per language. The shared fields are the same in every file.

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
                - name: DELOITTE
                  label: Deloitte
                  type: object
                  fields:
                    - { name: POSITION, label: Position, type: string }
                    - { name: COMPANY, label: Company, type: string, translate: false }
      """
    And the file "i18n/en.json" contains:
      """
      {
        "HERO": "Hello, I am Kseniia",
        "PODCAST": "Get to know me in 2 minutes",
        "DELOITTE": { "POSITION": "Consultant", "COMPANY": "Deloitte" }
      }
      """
    And the file "i18n/de.json" contains:
      """
      {
        "HERO": "Hallo, ich bin Kseniia",
        "DELOITTE": { "POSITION": "Beraterin", "COMPANY": "Deloitte" }
      }
      """

  @US1
  Scenario: Every language opens in one form, and what is missing is named
    When the editor opens the translated page "site" of "texts"
    Then the field "de.HERO" shows "Hallo, ich bin Kseniia"
    And the missing texts are "de.PODCAST"

  @US1
  Scenario: Saving writes each language to its own file, in one commit
    When the editor saves the translated page "site" of "texts" with:
      | en.HERO              | Hello, I am Kseniia         |
      | en.PODCAST           | Get to know me in 2 minutes |
      | en.DELOITTE.POSITION | Consultant                  |
      | en.DELOITTE.COMPANY  | Deloitte                    |
      | de.HERO              | Hallo, ich bin Kseniia      |
      | de.PODCAST           | Lernen Sie mich kennen      |
      | de.DELOITTE.POSITION | Beraterin                   |
    Then the file "i18n/de.json" holds:
      """
      {
        "HERO": "Hallo, ich bin Kseniia",
        "DELOITTE": {
          "POSITION": "Beraterin",
          "COMPANY": "Deloitte"
        },
        "PODCAST": "Lernen Sie mich kennen"
      }
      """
    And the file "i18n/en.json" holds:
      """
      {
        "HERO": "Hello, I am Kseniia",
        "PODCAST": "Get to know me in 2 minutes",
        "DELOITTE": { "POSITION": "Consultant", "COMPANY": "Deloitte" }
      }
      """
    And the last commit changed only "i18n/de.json"

  @US2
  Scenario: A field that isn't translated is written to every language
    When the editor saves the translated page "site" of "texts" with:
      | en.HERO              | Hello, I am Kseniia    |
      | en.DELOITTE.POSITION | Consultant             |
      | en.DELOITTE.COMPANY  | Deloitte Consulting    |
      | de.HERO              | Hallo, ich bin Kseniia |
      | de.DELOITTE.POSITION | Beraterin              |
    Then the file "i18n/de.json" has "DELOITTE" set to:
      """
      { "POSITION": "Beraterin", "COMPANY": "Deloitte Consulting" }
      """

  @US2
  Scenario: Copy from English fills the field without saving
    When the editor presses "translate|de.PODCAST|en" in the translated page "site" of "texts" with:
      | en.PODCAST | Get to know me in 2 minutes |
    Then the form's "de.PODCAST" is "Get to know me in 2 minutes"
    And the file "i18n/de.json" still has no "PODCAST"

  @US2
  Scenario: A language whose file doesn't exist, with nothing written, gets no file
    Given there is no file "i18n/de.json"
    When the editor saves the translated page "site" of "texts" with:
      | en.HERO | Hello |
    Then the file "i18n/de.json" does not exist

  @US3
  Scenario: Each language's file is checked
    Given the file "i18n/de.json" contains:
      """
      { "DELOITTE": "Beraterin" }
      """
    When the content is checked
    Then the check reports 'i18n/de.json: Deloitte must be a set of fields'

  @US4
  Scenario Outline: The languages are checked when the configuration is read
    Given the configuration file contains:
      """
      <config>
      collections:
        - name: texts
          files:
            - { name: site, file: "<file>", fields: [ { name: HERO } ] }
      """
    When the editor opens the CMS
    Then they see the configuration error "<message>"

    Examples:
      | config                                | file              | message                                                                                    |
      | i18n: { locales: [en] }               | i18n/{locale}.json | i18n needs at least two locales, e.g. locales: [en, de]                                    |
      | i18n: { locales: [en, English] }      | i18n/{locale}.json | i18n: "English" is not a language code like en, de or pt-BR                                |
      | i18n: { locales: [en, de], default: fr } | i18n/{locale}.json | i18n: the default "fr" is not one of the locales                                         |
      | site: {}                              | i18n/{locale}.json | Page "site" in collection "texts": the file has {locale}, so set the languages first (i18n: locales) |
