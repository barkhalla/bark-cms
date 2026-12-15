@ui @F046
Feature: Content written right to left, in the browser
  Spec: specs/046-rtl-content/spec.md

  Scenario: A site written in Arabic types its fields right to left
    Given the configuration file contains:
      """
      site:
        content_language: ar
      collections:
        - name: posts
          label: Posts
          folder: posts
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: summary, label: Summary, type: text }
            - { name: subtitle, label: Subtitle, type: string }
            - { name: date, label: Date, type: date }
            - { name: body, label: Body, type: markdown }
      """
    And the file "posts/hello.md" contains:
      """
      ---
      title: "مرحبا بالعالم!"
      date: "2026-12-15"
      ---
      نص **تجريبي** باللغة العربية.
      """
    When the editor opens "/posts" in the browser
    Then the entry list shows "مرحبا بالعالم!" in its own direction
    When the editor opens "/posts/hello" in the browser
    Then the "Title" field is written "rtl" in "ar"
    And the "Summary" field is written "rtl" in "ar"
    And the "Subtitle" field is written "rtl" in "ar"
    And the "Body" field is written "rtl" in "ar"

  @js
  Scenario: The formatted editor is right to left, and its toolbar stays in Bark's direction
    Given the configuration file contains:
      """
      site:
        content_language: ar
      collections:
        - name: posts
          label: Posts
          folder: posts
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: body, label: Body, type: markdown }
      """
    And the file "posts/hello.md" contains:
      """
      ---
      title: مرحبا
      ---
      نص **تجريبي** باللغة العربية.
      """
    When the editor opens "/posts/hello" in the browser
    Then the formatted text is written "rtl" in "ar"
    And the text has a formatting toolbar

  @F047
  Scenario: Without a content language, the fields are English, left to right
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: Posts
          folder: posts
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: summary, label: Summary, type: text }
      """
    And the file "posts/hello.md" contains:
      """
      ---
      title: Hello
      ---
      Text.
      """
    When the editor opens "/posts/hello" in the browser
    Then the "Title" field is written "ltr" in "en"
    And the "Summary" field is written "ltr" in "en"

  Scenario: In a page in English and Arabic, each column has its own direction
    Given the configuration file contains:
      """
      i18n: { locales: [en, ar], default: en }
      collections:
        - name: texts
          label: Texts
          files:
            - name: site
              label: Site texts
              file: i18n/{locale}.json
              fields:
                - { name: HERO, label: Hero, type: string }
                - { name: ABOUT, label: About, type: text }
      """
    And the file "i18n/en.json" contains:
      """
      { "HERO": "Hello", "ABOUT": "About us" }
      """
    And the file "i18n/ar.json" contains:
      """
      { "HERO": "مرحبا", "ABOUT": "من نحن" }
      """
    When the editor opens "/texts/site" in the browser
    Then the "Hero (English)" field is written "ltr" in "en"
    And the "Hero (العربية)" field is written "rtl" in "ar"
    And the "About (العربية)" field is written "rtl" in "ar"

  @js
  Scenario: Arabic text saved without changes keeps every byte
    Given the site is a copy of the round-trip samples
    And the content is written in "ar"
    When the editor saves every entry without changing it
    Then no file has changed

  @F047
  Scenario: Settings → Appearance takes a language that isn't in the list
    Given the configuration file contains:
      """
      collections:
        - { name: posts, label: Posts, folder: posts, fields: [{ name: title, label: Title, type: string }] }
      """
    When the editor opens "/settings/appearance" in the browser
    Then the content language shows "English · en"
    When they choose "Another language…" as the content language, type "ku-Arab" and save it
    Then the configuration file starts with:
      """
      site:
        content_language: ku-Arab
      """
    And the content language shows "Another language…" with "ku-Arab"
