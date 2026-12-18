@F062
Feature: More writing patterns, and lists of three that show up
  Spec: specs/062-writing-rhythm/spec.md

  Scenario Outline: Two lists of three built the same way are marked
    When the text "<text>" is checked in "<lang>"
    Then "<first>" is marked as "triad"
    And "<second>" is marked as "triad"

    Examples:
      | lang | text                                                                                                  | first                                       | second                                      |
      | en   | We check every page, every link and every image. Then we fix the title, the summary and the date.      | every page, every link and every image      | the title, the summary and the date         |
      | en   | Tell us what you liked, where you got stuck, or which part broke. We read what you send and reply.  It is cold, wet and wonderful. | what you liked, where you got stuck, or which part broke | cold, wet and wonderful |
      | es   | Revisamos cada página, cada enlace y cada imagen. Luego cambiamos el título, el resumen y la fecha.    | cada página, cada enlace y cada imagen      | el título, el resumen y la fecha            |
      | de   | Wir prüfen jede Seite, jeden Link und jedes Bild. Dann ändern wir den Titel, die Zusammenfassung und das Datum. | jede Seite, jeden Link und jedes Bild | den Titel, die Zusammenfassung und das Datum |

  Scenario: One list of three alone is left
    When the text "We check every page, every link and every image." is checked in "en"
    Then nothing is marked as "triad"

  Scenario Outline: A sentence that announces the next one
    When the text "<text>" is checked in "<lang>"
    Then "<marked>" is marked as "signpost"

    Examples:
      | lang | text                                               | marked                     |
      | en   | What happened is simple. The hull cracked.         | What happened is simple    |
      | en   | Here's how the first trip went.                    | Here's how                 |
      | es   | Lo que pasó es sencillo. Se rompió el casco.       | Lo que pasó es sencillo    |
      | de   | Was passiert ist, ist schnell erzählt. Der Rumpf brach. | Was passiert ist, ist schnell erzählt |

  Scenario: A punchline at the end of most paragraphs
    When this text is checked in "en":
      """
      We said spring and it is now December. We took the delay seriously.

      The hull cracked in March and the new one came in June. We know.

      The first trip was cold and the sails held up well. We owe you one.

      The next boat is already on the drawing board for the lake. It is next.
      """
    Then "We took the delay seriously." is marked as "punchline"
    And "We know." is marked as "punchline"
    And "It is next." is marked as "punchline"

  Scenario: One short ending among longer ones is left
    When this text is checked in "en":
      """
      We said spring and it is now December. We took the delay seriously.

      The hull cracked in March and the new one came in June, so the paint took the rest of the summer.

      The first trip was cold and the sails held up well, which surprised the two of us more than anyone.

      The next boat is already on the drawing board, and this time we will build the hull ourselves.
      """
    Then nothing is marked as "punchline"

  Scenario: Paragraphs all of the same shape
    When this text is checked in "en":
      """
      The boat left the harbour on a grey morning in late March. Nobody on board had slept much the night before.

      The wind picked up after an hour and pushed us towards the far shore. We took the sails down and waited.

      By noon the sky had cleared and the water was flat again. We ate bread and cheese on the front deck.

      The second half of the trip was slow but nobody seemed to mind it. The lake looked bigger from the middle.

      We reached the small pier at the other end just before five. A man with a dog helped us tie the ropes.

      The way back took less time because the wind had turned around. We were home before the lights came on.
      """
    Then "The boat left the harbour on a grey morning in late March." is marked as "even-paragraphs"

  Scenario: A long paragraph and a one-liner break the pattern
    When this text is checked in "en":
      """
      The boat left the harbour on a grey morning in late March. Nobody on board had slept much the night before.

      The wind picked up after an hour and pushed us towards the far shore. We took the sails down and waited.

      By noon the sky had cleared.

      The second half of the trip was slow but nobody seemed to mind it. The lake looked bigger from the middle. A heron followed us for a while, then gave up. Somebody started singing, badly, and the others joined in until the pier came into view and we had to pay attention again.

      We reached the small pier at the other end just before five. A man with a dog helped us tie the ropes.

      The way back took less time because the wind had turned around. We were home before the lights came on.
      """
    Then nothing is marked as "even-paragraphs"

  Scenario: Careful writing is still not covered in marks
    Then the test texts in "en/own" average at most 4 marks per 1,000 words
    And the test texts in "en/cleaned" average at most 4 marks per 1,000 words
    And the test texts in "es/cleaned" average at most 4 marks per 1,000 words
