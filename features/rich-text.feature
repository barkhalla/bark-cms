@F031
Feature: Markdown that comes back as it was
  The formatted editor reads a text into blocks and writes back, word for word,
  every block nobody touched. The samples are articles with every Markdown construct;
  BARK_ROUNDTRIP=/path/to/a/site checks a real site's texts instead.

  Scenario: Every text reads back byte for byte
    Then every sample text reads back byte for byte

  Scenario: An edited block means what it meant before
    Then every sample text means the same with each block written afresh

  Scenario: editor: plain is for markdown fields
    Given the configuration file contains:
      """
      collections:
        - name: posts
          folder: posts
          fields:
            - { name: title, type: string, editor: plain }
      """
    When the editor opens the CMS
    Then they see the configuration error "Field "title" in collection "posts": editor: plain is for markdown fields"

  Scenario: bark check says which texts have parts shown as Markdown
    Given the default blog configuration
    And the file "posts/table.md" contains:
      """
      ---
      title: A table
      date: 2026-12-11
      ---
      Before the table.

      | a | b |
      |---|---|
      | 1 | 2 |
      """
    When the content is checked
    Then the check notes "posts/table.md: Body has 1 part(s) the editor shows as Markdown"
