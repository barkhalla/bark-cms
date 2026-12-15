@F049
Feature: Openers and closers count only at the start of a sentence
  Spec: specs/049-writing-openers/spec.md

  Scenario Outline: Inside a sentence the phrase is not an opener
    When the text "<text>" is checked in "<lang>"
    Then nothing is marked as "<rule>"

    Examples:
      | lang | text                                                  | rule         |
      | es   | El enlace fue encontrado en resumen de búsqueda.      | closer       |
      | es   | La gente lee menos periódicos hoy en día.             | stock-opener |
      | es   | Faltan datos para concluir nada.                      | closer       |
      | en   | The totals are shown in summary form.                 | closer       |
      | en   | I was tired at the end of the day.                    | closer       |
      | en   | She is careful when it comes to money.                | stock-opener |
      | de   | Wer liest heutzutage noch Zeitungen?                  | stock-opener |
      | de   | Das hat letztendlich nichts gebracht.                 | closer       |

  Scenario Outline: Opening a sentence the phrase is still marked
    When the text "<text>" is checked in "<lang>"
    Then "<marked>" is marked as "<rule>"

    Examples:
      | lang | text                                                  | marked          | rule         |
      | es   | En resumen, el puerto creció.                         | En resumen      | closer       |
      | es   | El puerto creció. En resumen: funcionó.               | En resumen      | closer       |
      | es   | Hoy en día, la gente lee menos.                       | Hoy en día      | stock-opener |
      | es   | Hoy en día la gente lee menos.                        | Hoy en día      | stock-opener |
      | es   | ¿Hoy en día quién lee periódicos?                     | Hoy en día      | stock-opener |
      | en   | It works. In summary, it is cheap.                    | In summary      | closer       |
      | en   | One thing matters: when it comes to money, ask.       | when it comes to | stock-opener |
      | en   | (At the end of the day, it was cheap.)                | At the end of the day | closer  |
      | de   | Das klappt. Heutzutage liest kaum jemand Zeitung.     | Heutzutage      | stock-opener |
      | de   | Letztendlich hat es geklappt.                         | Letztendlich    | closer       |
