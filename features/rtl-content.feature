@F046
Feature: Content written right to left
  Spec: specs/046-rtl-content/spec.md

  Scenario Outline: The direction comes from the language code
    Then the language "<code>" is written "<dir>"

    Examples:
      | code    | dir  |
      | ar      | rtl  |
      | he      | rtl  |
      | fa      | rtl  |
      | ur      | rtl  |
      | ar-SY   | rtl  |
      | ku-Arab | rtl  |
      | ar-Latn | ltr  |
      | en      | ltr  |
      | de-CH   | ltr  |
      |         | auto |

  Scenario: The site's content language is checked
    Given the configuration file contains:
      """
      site:
        content_language: arabic!
      collections:
        - { name: posts, label: Posts, folder: posts, fields: [{ name: title, type: string }] }
      """
    When the editor opens the CMS
    Then they see the configuration error "site.content_language: "arabic!" is not a language code like ar, he or pt-BR"

  Scenario: Writing patterns use the content language when they have none of their own
    Given the configuration file contains:
      """
      site:
        content_language: es-AR
      writing:
        check: true
      collections:
        - { name: posts, label: Posts, folder: posts, fields: [{ name: title, type: string }] }
      """
    Then writing patterns check "posts/hello" in "es"
