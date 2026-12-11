@F002 @US6
Feature: Edit the configuration as text
  Spec: specs/002-schema-editor/spec.md — User Story 6

  Background:
    Given the default blog configuration

  Scenario: Saving valid text
    When the editor saves the configuration text:
      """
      collections:
        - name: notes
          label: Notes
          folder: notes
          fields:
            - { name: title, type: string }
      """
    And the editor opens the CMS
    Then they see the collections:
      | Notes |

  Scenario: Invalid text is not saved
    When the editor saves the configuration text:
      """
      collections:
        - name: posts
          folder: posts
          fields:
            - { name: x, type: colour }
      """
    Then the settings form shows the error 'Field "x" in collection "posts" has unknown type "colour"'
    And the editor opens the CMS
    And they see the collections:
      | Blog posts |
      | Pages      |
