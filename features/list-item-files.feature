@F068
Feature: Files and buttons in every item of a list
  Spec: specs/068-list-item-files/spec.md

  Background:
    Given the configuration file contains:
      """
      media: { folder: public/media, url: /media }
      collections:
        - name: chapters
          label: Chapters
          files:
            - name: july
              label: July
              file: chapters/july.json
              fields:
                - name: questions
                  label: Questions
                  type: list
                  fields:
                    - { name: question, label: Question, type: string }
                    - { name: photo, label: Photo, type: image }
                    - name: wrong_answers
                      label: Wrong answers
                      type: list
                      fields:
                        - { name: text, label: Text, type: string }
      """
    And the file "chapters/july.json" contains:
      """
      { "questions": [
        { "question": "Uno", "photo": "/media/a.png", "wrong_answers": [ { "text": "x" } ] },
        { "question": "Dos", "photo": "/media/b.png", "wrong_answers": [ { "text": "x" } ] },
        { "question": "Tres", "photo": "/media/c.png", "wrong_answers": [ { "text": "x" } ] }
      ] }
      """

  @US1
  Scenario Outline: A picture uploaded into any question is saved in that question
    When the editor saves "july" of "chapters" with the picture "new.png" in question <n>
    Then the file "public/media/new.png" exists
    And the questions' photos are "<photos>"

    Examples:
      | n | photos                                    |
      | 1 | /media/new.png, /media/b.png, /media/c.png |
      | 2 | /media/a.png, /media/new.png, /media/c.png |
      | 3 | /media/a.png, /media/b.png, /media/new.png |

  @US2
  Scenario Outline: The wrong answers of any question can be added and removed
    When the editor presses "<button>" in question <n> of "july" of "chapters"
    Then question <n> has <count> wrong answers

    Examples:
      | n | button                                  | count |
      | 1 | add\|questions.0.wrong_answers          | 2     |
      | 3 | add\|questions.2.wrong_answers          | 2     |
      | 3 | remove\|questions.2.wrong_answers\|0    | 0     |
