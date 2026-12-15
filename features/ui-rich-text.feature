@F031 @ui
Feature: The formatted editor
  A markdown field is written as formatted text. Saving keeps every byte nobody
  changed: the frontmatter's quotes, comments and order, and every untouched block.

  Background:
    Given the site is a copy of the round-trip samples

  Scenario: Saving every entry without JavaScript changes no file
    When the editor saves every entry without changing it
    Then no file has changed

  @js
  Scenario: Typing a letter and taking it back changes no file
    When the editor saves every entry without changing it
    Then no file has changed

  @js @F045
  Scenario: With writing patterns on, typing a letter and taking it back changes no file
    Given writing patterns are on in "es"
    When the editor saves every entry without changing it
    Then no file has changed

  @js
  Scenario: Bold is written the way the article writes it, and only there
    When the editor opens "/posts/plain" in the browser
    And they select "one paragraph" in the text and press "Bold"
    And they save
    Then only "Just one paragraph," changed in "content/posts/plain.md", to "Just **one paragraph**,"

  @js
  Scenario: The text can be shown as Markdown
    When the editor opens "/posts/quotes-and-sources" in the browser
    Then the text has a formatting toolbar
    When they switch the text to "Markdown"
    Then the text box shows "[^1]"

  @js
  Scenario: editor: plain keeps the text box
    Given the configuration file contains:
      """
      collections:
        - name: pages
          label: Pages
          folder: content/pages
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: body, label: Text, type: markdown, editor: plain }
      """
    When the editor opens "/pages/about" in the browser
    Then the text is a plain text box
