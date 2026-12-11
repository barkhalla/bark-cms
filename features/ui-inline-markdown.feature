@F033 @ui @js
Feature: Short Markdown texts, in the browser
  Spec: specs/033-inline-markdown/spec.md

  Background:
    Given the configuration file contains:
      """
      collections:
        - name: site
          label: Site
          files:
            - name: about
              label: About
              file: content/about.json
              fields:
                - { name: title, label: Title, type: string, required: true }
                - { name: intro, label: Intro, type: markdown, inline: true }
      """
    And the file "content/about.json" contains:
      """
      {"title": "About", "intro": "Hello world"}
      """

  Scenario: The toolbar has only bold, italic and link
    When the editor opens "/site/about" in the browser
    Then the toolbar offers "Bold, Italic, Link, Markdown"

  Scenario: Enter doesn't start a new paragraph
    When the editor opens "/site/about" in the browser
    And they press Enter at the end of the text and type " again"
    And they select "world" in the text and press "Bold"
    And they save
    Then the JSON file "content/about.json" has "intro" set to "Hello **world** again"

  Scenario: Pasted paragraphs and lists become one line
    When the editor opens "/site/about" in the browser
    And they paste "<h2>Title</h2><p>One <strong>bold</strong> word.</p><ul><li>Two</li></ul>" at the end of the text
    And they save
    Then the JSON file "content/about.json" has "intro" set to "Hello worldTitle One **bold** word. Two"
