@F029 @ui
Feature: Bark's interface in English, German and Spanish
  Each person sees Bark in their browser's language when it is one of these,
  can switch it at the bottom of the menu (or on the sign-in page), and the
  choice is kept on their device. The site's content is never translated.

  Background:
    Given the default blog configuration
    And the "posts" collection contains:
      | slug          | title         | date       |
      | hello-hamburg | Hello Hamburg | 2026-11-01 |

  Scenario: A German browser gets Bark in German
    Given the browser's language is "de-AT,de;q=0.9,en;q=0.5"
    And the editor opens "/posts" in the browser
    Then the interface language is "de"
    And the sidebar has the link "Einstellungen"

  Scenario: A browser in another language gets English
    Given the browser's language is "fr-FR,fr;q=0.9"
    And the editor opens "/posts" in the browser
    Then the interface language is "en"

  Scenario: Choosing Español is kept, over the browser's language
    Given the browser's language is "de-DE"
    And the editor opens "/posts" in the browser
    When they press "Español"
    Then the interface language is "es"
    And they are still on "/posts"
    When the editor opens "/media" in the browser
    Then the interface language is "es"

  @js
  Scenario: The switch also works with JavaScript on
    Given the editor opens "/posts" in the browser
    When they press "Deutsch"
    Then the interface language is "de"
    And the sidebar has the link "Einstellungen"

  Scenario: A required field's message is in the person's language
    Given the browser's language is "es-ES"
    And the editor opens "/posts/hello-hamburg" in the browser
    When they fill in "Title" with ""
    And they press "Guardar"
    Then the page shows "es obligatorio"

  @github
  Scenario: The sign-in page doesn't name the repository
    Given the browser's language is "es-ES"
    And the editor opens "/posts" in the browser
    Then they are on the sign-in page in Spanish
    And the page doesn't name the repository
