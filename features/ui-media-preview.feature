@ui @F063
Feature: A preview for files in Media
  Spec: specs/063-media-preview/spec.md

  Background:
    Given the configuration file contains:
      """
      media:
        folder: public/media
        url: /media

      collections:
        - name: characters
          label: Characters
          folder: characters
          fields:
            - { name: title, label: Name, type: string, required: true }
            - { name: portrait, label: Portrait, type: image }
      """
    And the media folder has the image "eytran.png"
    And the media folder has the image "idle.png"
    And the "characters" collection contains:
      | slug   | title  | portrait           |
      | eytran | Eytran | /media/eytran.png  |

  @US1
  Scenario: Clicking a file opens its preview, without JavaScript
    Given the editor opens "/media" in the browser
    When they click "/media/eytran.png"
    Then the address ends with "/media?file=eytran.png"
    And the preview shows the picture "/media/eytran.png"
    And the preview shows "1 of 2"
    And the preview shows "Used by"
    And the preview links to "characters/eytran"
    And the preview links to "Open full size"
    And the preview shows "In use, so it can’t be removed."

  @US2
  Scenario: Next shows the next file, and Close goes back to the list
    Given the editor opens "/media?file=eytran.png" in the browser
    When they click "Next file"
    Then the preview shows the picture "/media/idle.png"
    And the preview shows "2 of 2"
    And the preview shows "Not used"
    And the preview links to "Remove…"
    When they click "Close"
    Then the address ends with "/media"
    And there is no preview

  @US3 @js
  Scenario: The arrow keys step, Esc closes, and the focus goes back to the file
    Given the editor opens "/media" in the browser
    When they click "/media/eytran.png"
    Then the preview shows the picture "/media/eytran.png"
    And the preview shows "2 × 2 px · 1 KB · PNG"
    When they press the key "ArrowRight"
    Then the preview shows the picture "/media/idle.png"
    When they press the key "Escape"
    Then there is no preview
    And the focus is on the link to "?file=idle.png"

  @US5
  Scenario: A song shows its type instead of a picture
    Given the file "public/media/theme.mp3" contains:
      """
      ID3
      """
    And the editor opens "/media?file=theme.mp3" in the browser
    Then the preview shows "MP3"
    And the preview shows no picture
