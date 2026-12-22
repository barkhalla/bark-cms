@ui @F068
Feature: Files in every item of a list, in the browser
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
                  label_singular: question
                  type: list
                  fields:
                    - { name: question, label: Question, type: string }
                    - { name: photo, label: Photo, type: image }
      """
    And the file "chapters/july.json" contains:
      """
      { "questions": [
        { "question": "Uno", "photo": "/media/a.png" },
        { "question": "Dos", "photo": "/media/b.png" },
        { "question": "Tres", "photo": "/media/c.png" }
      ] }
      """

  @US3 @js
  Scenario: With JavaScript, a saved picture shows as saved
    Given the editor opens "/chapters/july" in the browser
    When they upload the picture "new.png" into question 2
    And they press "Save"
    Then the save status says "Saved just now"
    And the photo of question 2 shows "new.png"
    And the file "chapters/july.json" has the photos "/media/a.png, /media/new.png, /media/c.png"

  @US3 @js
  Scenario: With JavaScript, after a move and Save each question shows its own picture
    Given the editor opens "/chapters/july" in the browser
    When they upload the picture "new.png" into question 3
    And they press "Move Tres up"
    And they press "Save"
    Then the save status says "Saved just now"
    And the photo of question 2 shows "new.png"
    And the photo of question 3 shows "b.png"
