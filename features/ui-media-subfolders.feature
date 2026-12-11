@ui @F027
Feature: Files in subfolders, in the browser
  Spec: specs/027-media-subfolders/spec.md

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
            - { name: portrait, label: Portrait, type: image, preview: true }
            - { name: theme, label: Theme, type: file }
      """
    And the media folder has the image "heroes/eytran.png"
    And the "characters" collection contains:
      | slug   | title  | portrait                 |
      | eytran | Eytran | /media/heroes/eytran.png |

  Scenario: An image in a subfolder has a preview and a miniature
    Given the editor is on the "Characters" page in the browser
    Then the entry "Eytran" has a miniature
    When the editor opens "/characters/eytran" in the browser
    Then the page shows the image "Portrait"

  Scenario: The Media page shows files in subfolders, and songs by their type
    Given the file "public/media/songs/theme.mp3" contains:
      """
      ID3 not really a song
      """
    When the editor opens "/media" in the browser
    Then the page shows the image "heroes/eytran.png"
    And the page shows "/media/songs/theme.mp3"
    And the page shows "MP3"

  Scenario: Two files with the same name in different subfolders
    Given the media folder has the image "heroes/idle.png"
    And the media folder has the image "villagers/idle.png"
    When the editor opens "/characters/eytran" in the browser
    Then the path suggestions include "/media/heroes/idle.png"
    And the path suggestions include "/media/villagers/idle.png"
