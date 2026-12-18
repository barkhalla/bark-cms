@F045 @ui
Feature: Writing patterns, in the browser
  Spec: specs/045-writing-check/spec.md

  Background:
    Given the configuration file contains:
      """
      writing:
        check: true
        language: en
      collections:
        - name: posts
          label: Posts
          folder: posts
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: body, label: Body, type: markdown }
      """
    And the file "posts/hello.md" contains:
      """
      ---
      title: Hello
      ---
      In today's world, sites change. It's worth noting that the editor plays a crucial role.
      """

  @js
  Scenario: The patterns are underlined, and a click opens the tip
    When the editor opens "/posts/hello" in the browser
    Then the text has 3 marks
    When they click the mark "It's worth noting"
    Then the tip shows "Signpost", "Cut it. If it matters, the sentence shows it." and "2 of 3"

  @js
  Scenario: Alt+Enter opens the tip, Next walks round, Esc closes it
    When the editor opens "/posts/hello" in the browser
    And they put the cursor in the mark "plays a crucial role" and press "Alt+Enter"
    Then the tip shows "Inflated word", "Say what it does, with a number or a name." and "3 of 3"
    When they press "Next ›" in the tip
    Then the tip shows "Stock opener", "Cut it; start with the thing itself." and "1 of 3"
    When they press the key "Escape"
    Then no tip is open

  @js
  Scenario: Typing closes the tip, and a rewritten phrase loses its mark
    When the editor opens "/posts/hello" in the browser
    And they click the mark "It's worth noting"
    And they type "x"
    Then no tip is open
    And the text has 2 marks

  @js
  Scenario: Ignore here hides that mark for this writer
    When the editor opens "/posts/hello" in the browser
    And they click the mark "It's worth noting"
    And they press "Ignore here" in the tip
    Then the text has 2 marks
    When the editor opens "/posts/hello" in the browser
    Then the text has 2 marks

  @js
  Scenario: The Writing patterns box counts the marks and jumps to them
    When the editor opens "/posts/hello" in the browser
    Then the Writing patterns box says "3 marks in 15 words"
    When they open "Inflated word" in the Writing patterns box and press "“plays a crucial role”"
    Then the tip shows "Inflated word", "Say what it does, with a number or a name." and "3 of 3"

  @js
  Scenario: The writer can switch the marks off for themselves
    When the editor opens "/posts/hello" in the browser
    And they switch the marks off in the Writing patterns box
    Then the text has 0 marks
    When the editor opens "/posts/hello" in the browser
    Then the text has 0 marks
    And the Writing patterns box says "No marks in the text."

  @js
  Scenario: On a phone the tip is a sheet at the bottom
    Given the browser is 390 by 844 px
    When the editor opens "/posts/hello" in the browser
    And they click the mark "It's worth noting"
    Then the tip sits at the bottom of the screen, full width

  @js
  Scenario: Marks never change what is saved
    When the editor opens "/posts/hello" in the browser
    And they click the mark "It's worth noting"
    And they type "x" and take it back
    And they save
    Then the file "posts/hello.md" is unchanged

  Scenario: Without JavaScript there are no marks
    When the editor opens "/posts/hello" in the browser
    Then the text has 0 marks

  @F062 @js
  Scenario: Two lists of three are marked in the editor, with the new tip
    Given the file "posts/lists.md" contains:
      """
      ---
      title: Lists
      ---
      We check every page, every link and every image. Then we fix the title, the summary and the date.
      """
    When the editor opens "/posts/lists" in the browser
    Then the text has 2 marks
    When they click the mark "every page, every link and every image"
    Then the tip shows "Lists of three", "Make some of them two, or one specific example." and "1 of 2"

  @F062
  Scenario: Settings says when a pattern needs more than one place
    When the editor opens "/settings/writing" in the browser
    Then the page shows "From two lists in one text"
    And the page shows "From three paragraphs"
