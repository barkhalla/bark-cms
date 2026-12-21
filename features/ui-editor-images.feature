@ui @js @F066
Feature: Pictures in the text editor fit, with their caption under them
  Spec: specs/066-editor-images/spec.md

  Background:
    Given the configuration file contains:
      """
      media:
        folder: public/media
        url: /media

      collections:
        - name: posts
          label: Posts
          folder: posts
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: body, label: Text, type: markdown }
      """
    And the media folder has a picture "ballot.png" 1600 by 400 px
    And the file "posts/vote.md" contains:
      """
      ---
      title: The vote
      ---
      Before the picture.

      ![The ballot](/media/ballot.png)
      *The ballot of 6 December 1978*

      After the picture.
      """

  @US1
  Scenario: A wide picture ends inside the text box on a phone
    Given the browser is 390 by 800 px
    And the editor opens "/posts/vote" in the browser
    Then the picture "The ballot" ends inside the text box

  @US2
  Scenario: The italic line after a picture is its caption, under it
    Given the browser is 1280 by 800 px
    And the editor opens "/posts/vote" in the browser
    Then the picture "The ballot" ends inside the text box
    And "The ballot of 6 December 1978" starts under the picture "The ballot"
    And "The ballot of 6 December 1978" is smaller than the text around it
