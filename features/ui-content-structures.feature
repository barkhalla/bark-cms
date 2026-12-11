@ui @F022
Feature: Content structures in the browser
  Spec: specs/022-content-structures/spec.md

  Background:
    Given the configuration file contains:
      """
      media: { folder: public/media, url: /media }
      collections:
        - name: posts
          label: Posts
          folder: posts
          fields:
            - { name: title, label: Title, type: string, required: true }
        - name: home
          label: Pages
          files:
            - name: music
              label: Music
              file: sections/music.json
              fields:
                - { name: seconds, label: Seconds, type: number, min: 5, max: 30, default: 15, hint: How long each song plays }
                - name: songs
                  label: Songs
                  label_singular: song
                  type: list
                  summary: "{{fields.title}} · {{fields.tag}}"
                  fields:
                    - { name: title, label: Title, type: string, required: true }
                    - { name: tag, label: Tag, type: string }
      """
    And the file "sections/music.json" contains:
      """
      { "seconds": 10, "songs": [ { "title": "Hiperfoco", "tag": "New" }, { "title": "Mareas" } ] }
      """

  @US1
  Scenario: A single page is a link under its collection and opens in the editor
    Given the editor opens "/" in the browser
    When they click "Music"
    Then the page shows "How long each song plays"
    And the page shows "Hiperfoco · New"

  @US2
  Scenario: Without JavaScript, the arrows move an item without saving
    Given the editor opens "/home/music" in the browser
    When they press "Move Mareas up"
    Then the page shows "Not saved yet."
    And the items of "Songs" are "Mareas, Hiperfoco · New"
    When they press "Save"
    Then the file "sections/music.json" has the songs "Mareas, Hiperfoco"

  @US2
  Scenario: Without JavaScript, a new item opens and the rest stays
    Given the editor opens "/home/music" in the browser
    When they press "+ Add song"
    Then the items of "Songs" are "Hiperfoco · New, Mareas, Song 3"
    And the page shows "Not saved yet."

  @US2 @js
  Scenario: With JavaScript, items are added and removed in the page, then saved
    Given the editor opens "/home/music" in the browser
    When they press "+ Add song"
    And they fill in "Title" with "Luz de agosto" in the new item
    And they press "Remove Hiperfoco · New"
    Then the items of "Songs" are "Mareas, Luz de agosto"
    When they press "Save"
    Then the file "sections/music.json" has the songs "Mareas, Luz de agosto"

  @US4
  Scenario: A number out of range is refused with a message
    Given the editor opens "/home/music" in the browser
    When they fill in "Seconds" with "40"
    And they press "Save"
    Then the page shows "Seconds must be at most 30"
