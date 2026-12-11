@F033
Feature: Short Markdown texts
  `inline: true` makes a markdown field one paragraph of bold, italic and links.
  Spec: specs/033-inline-markdown/spec.md

  Scenario: inline is for markdown fields
    Given the configuration file contains:
      """
      collections:
        - name: posts
          folder: posts
          fields:
            - { name: title, type: string, inline: true }
      """
    When the editor opens the CMS
    Then they see the configuration error "Field "title" in collection "posts": inline: true is for markdown fields"

  Scenario: bark check says when a short text has paragraphs
    Given the configuration file contains:
      """
      collections:
        - name: pages
          folder: pages
          fields:
            - { name: title, label: Title, type: string }
            - { name: intro, label: Intro, type: markdown, inline: true }
      """
    And the file "pages/about.md" contains:
      """
      ---
      title: About
      ---
      First line.

      Second paragraph.
      """
    When the content is checked
    Then the check notes "pages/about.md: Intro is short text (inline: true) but has paragraphs, headings or lists"
