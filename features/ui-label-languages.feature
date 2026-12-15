@ui @F051
Feature: Labels in more than one language, in the browser
  Spec: specs/051-label-languages/spec.md

  Background:
    Given the configuration file contains:
      """
      # Labels for every editor
      collections:
        - name: posts
          label: { en: Blog posts, es: Artículos }
          folder: posts
          fields:
            - { name: title, label: { en: Title, es: Título }, type: string, hint: { en: Shown on the page, es: Se ve en la página } }
            - { name: summary, label: Summary, type: text }
      """

  Scenario: An editor whose browser is in Spanish fills in a form in Spanish
    Given the browser's language is "es"
    When the editor opens "/posts/new" in the browser
    Then the sidebar has a "Artículos" link
    And the form has a field labelled "Título"
    And the form has a field labelled "Summary"
    And the page shows "Se ve en la página"

  Scenario: Settings shows a label per language read-only, and saving the field keeps it
    When the editor opens "/settings/collections/posts" in the browser
    Then the collection's label is read-only and says it is written in several languages
    When they open the field "Title"
    Then the label in the "Title" editor is read-only and says it is written in several languages
    When they press "Save" in the "Title" editor
    Then the page shows "Saved"
    And the configuration file still contains "label: { en: Title, es: Título }"
    And the configuration file still contains "# Labels for every editor"
