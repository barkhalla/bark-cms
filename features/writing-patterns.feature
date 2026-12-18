@F045
Feature: Writing patterns
  Spec: specs/045-writing-check/spec.md
  Bark underlines phrases readers skim past, with a tip. It never changes the text.

  Scenario Outline: A pattern is found in its language
    When the text "<text>" is checked in "<lang>"
    Then "<marked>" is marked as "<rule>"

    Examples:
      | lang | text                                                                    | marked                               | rule         |
      | es   | La vivienda no es un lujo, sino un derecho.                             | no es un lujo, sino                  | not-x-but-y  |
      | es   | Cabe destacar que el puerto creció.                                     | Cabe destacar                        | signpost     |
      | es   | En definitiva, la ciudad cambió.                                        | En definitiva                        | closer       |
      | en   | In today's fast-paced world, sites change.                              | In today's fast-paced world          | stock-opener |
      | en   | The editor plays a crucial role here.                                   | plays a crucial role                 | inflated     |
      | en   | It's not about speed, it's about care.                                  | It's not about speed, it's about     | not-x-but-y  |
      | de   | Das ist nicht nur schnell, sondern auch sicher.                         | nicht nur schnell, sondern           | not-x-but-y  |
      | de   | In der heutigen schnelllebigen Welt zählt jede Sekunde.                 | In der heutigen schnelllebigen Welt  | stock-opener |
      | de   | Zusammenfassend lässt sich sagen, dass es klappt.                       | Zusammenfassend lässt sich sagen     | closer       |

  Scenario: A quoted phrase is an example, not a use
    When the text 'Avoid “plays a crucial role” and "in conclusion" in your posts.' is checked in "en"
    Then nothing is marked

  Scenario: One connector is fine, two in a row are marked
    When the text "Moreover, it works. It is cheap. Furthermore, it is open." is checked in "en"
    Then nothing is marked
    When the text "Moreover, it works. Furthermore, it is open." is checked in "en"
    Then "Moreover" is marked as "connectors"
    And "Furthermore" is marked as "connectors"

  Scenario: A list of three is marked only when lists keep coming back
    When the text "It is fast, simple and secure." is checked in "en"
    Then nothing is marked
    When the text "It is fast, simple and secure. It feels calm, clear and friendly. It keeps drafts tidy, safe and private." is checked in "en"
    Then "fast, simple and secure" is marked as "triad"
    And "tidy, safe and private" is marked as "triad"

  Scenario: Examples after "such as" are facts, not rhythm
    When the text "We grow crops such as wheat, barley and oats. Fruits like apples, pears and plums. Tools such as rakes, hoes and spades." is checked in "en"
    Then nothing is marked

  Scenario: Lists of facts and instructions are not rhythm
    When the text "Insects, amphibians and small mammals die. We count pitch, volume and even timing. Check the title, subtitle and whether it wraps." is checked in "en"
    Then nothing is marked as "triad"
    When the text "Si lo citas, ábrelo y ponlo. Toma hierro, zinc y selenio. El hierro y el zinc importan. Mueren aves, peces y pequeños mamíferos." is checked in "es"
    Then nothing is marked as "triad"

  Scenario: The site's own phrases, with their tip, and patterns switched off
    When the text "It is a unique experience. Cabe destacar que sí." is checked in "es" with the phrase "unique experience" and the tip "Say what makes it unique." and "signpost" off
    Then "unique experience" is marked as "own" with the tip "Say what makes it unique."
    And nothing is marked as "signpost"

  Scenario: Without a known language only the measured patterns run
    When the text "In conclusion, it works." is checked without a language
    Then nothing is marked

  Scenario: Careful writing is not covered in marks
    Then the test texts in "en/own" average at most 4 marks per 1,000 words
    And the test texts in "en/cleaned" average at most 4 marks per 1,000 words
    And the test texts in "es/cleaned" average at most 4 marks per 1,000 words

  Scenario: The settings are checked
    Given the configuration file contains:
      """
      writing:
        check: true
        language: fr
      collections:
        - { name: posts, label: Posts, folder: posts, fields: [{ name: title, type: string }] }
      """
    When the editor opens the CMS
    Then they see the configuration error "writing.language must be es, en, de"

  Scenario: An unknown pattern name is explained
    Given the configuration file contains:
      """
      writing:
        off: [same-lenght]
      collections:
        - { name: posts, label: Posts, folder: posts, fields: [{ name: title, type: string }] }
      """
    When the editor opens the CMS
    Then they see the configuration error "writing.off: "same-lenght" is not a pattern. Use not-x-but-y, stock-opener, signpost, inflated, connectors, closer, triad, question-answer, punchline, same-length, even-paragraphs, nothing-concrete, ending-repeats"

  Scenario: Settings → Writing patterns writes one block
    Given the configuration file contains:
      """
      collections:
        - { name: posts, label: Posts, folder: posts, fields: [{ name: title, type: string }] }
      """
    And the editor has the settings open
    When they save writing patterns on, in "es", without "same-length", with the phrases:
      """
      sin lugar a dudas
      experiencia única
      = Di qué la hace única.
      """
    Then the configuration file starts with:
      """
      writing:
        check: true
        language: es
        off: [same-length]
        phrases:
          - sin lugar a dudas
          - { text: experiencia única, tip: Di qué la hace única. }
      """
