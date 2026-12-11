@F029 @ui
Feature: Bark's interface in English, German and Spanish
  An admin sets Bark's language in Settings → Appearance, for everyone who edits
  the site. Left on "Each person's browser", everyone gets their browser's
  language when Bark has it, and English otherwise. The content is never translated.

  Background:
    Given the default blog configuration
    And the "posts" collection contains:
      | slug          | title         | date       |
      | hello-hamburg | Hello Hamburg | 2026-11-01 |

  Scenario: Left to the browser, a German browser gets Bark in German
    Given the browser's language is "de-AT,de;q=0.9,en;q=0.5"
    And the editor opens "/posts" in the browser
    Then the interface language is "de"
    And the sidebar has the link "Einstellungen"

  Scenario: Left to the browser, a browser in another language gets English
    Given the browser's language is "fr-FR,fr;q=0.9"
    And the editor opens "/posts" in the browser
    Then the interface language is "en"

  Scenario: The admin chooses Español in Settings (shown in German), and it wins over the browser
    Given the browser's language is "de-DE"
    And the editor opens "/settings/appearance" in the browser
    Then the page shows "Sprache von Bark"
    When they choose the language "Español"
    And they press "Sprache speichern"
    Then bark.config.yml has the site language "es"
    When the editor opens "/posts" in the browser
    Then the interface language is "es"
    And the sidebar has the link "Ajustes"

  Scenario: Back to each person's browser removes the setting
    Given the site's language is "es"
    And the browser's language is "de-DE"
    And the editor opens "/settings/appearance" in the browser
    When they choose the language "El navegador de cada persona"
    And they press "Guardar idioma"
    Then bark.config.yml has no site language
    When the editor opens "/posts" in the browser
    Then the interface language is "de"

  Scenario: There is no language switch in the menu
    Given the editor opens "/posts" in the browser
    Then there is no language switch

  Scenario: A required field's message is in the site's language
    Given the site's language is "es"
    And the editor opens "/posts/hello-hamburg" in the browser
    When they fill in "Title" with ""
    And they press "Guardar"
    Then the page shows "es obligatorio"

  @github
  Scenario: The sign-in page follows the browser and doesn't name the repository
    Given the browser's language is "es-ES"
    And the editor opens "/posts" in the browser
    Then they are on the sign-in page in Spanish
    And the page doesn't name the repository
    And there is no language switch
