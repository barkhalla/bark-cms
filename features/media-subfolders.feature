@F027
Feature: Files in subfolders of the media folder
  Spec: specs/027-media-subfolders/spec.md
  Sites keep their uploads in folders (uploads/my-work/song.mp3), often made in
  Sveltia or by hand. Bark lists them, previews them and accepts them in fields.
  New uploads still go to the media folder itself.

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
      """

  @US1
  Scenario: Files in subfolders are listed with their folder
    Given the media folder has the image "heroes/eytran.png"
    And the media folder has the image "logo.png"
    And the file "characters/eytran.md" contains:
      """
      ---
      title: Eytran
      portrait: /media/heroes/eytran.png
      ---
      """
    When the editor lists the media
    Then the media list is:
      | file              | url                      | used by             |
      | heroes/eytran.png | /media/heroes/eytran.png | characters/eytran   |
      | logo.png          | /media/logo.png          |                     |

  @US1
  Scenario: A field may point to a file in a subfolder
    Given the media folder has the image "heroes/eytran.png"
    When the editor creates a "characters" entry with:
      | title    | Eytran                   |
      | portrait | /media/heroes/eytran.png |
    Then the entry is saved as "eytran"
    And its frontmatter has "portrait" set to "/media/heroes/eytran.png"

  @US1
  Scenario: A file that isn't in the subfolder is still refused
    When the editor creates a "characters" entry with:
      | title    | Eytran                   |
      | portrait | /media/heroes/eytran.png |
    Then the form shows the error "Portrait: /media/heroes/eytran.png is not in the media folder"

  @US1
  Scenario: The check knows files in subfolders
    Given the media folder has the image "heroes/eytran.png"
    And the file "characters/eytran.md" contains:
      """
      ---
      title: Eytran
      portrait: /media/heroes/eytran.png
      ---
      """
    And the file "characters/mira.md" contains:
      """
      ---
      title: Mira
      portrait: /media/heroes/mira.png
      ---
      """
    When the content is checked
    Then the check reports 'characters/mira.md: Portrait /media/heroes/mira.png is not in the media folder'
    And the check has 1 problem

  @US2
  Scenario: An unused file in a subfolder can be removed
    Given the media folder has the image "heroes/old.png"
    When the admin removes the media file "heroes/old.png" and confirms
    Then the file "public/media/heroes/old.png" does not exist

  @US3
  Scenario Outline: Only plain names are read, never hidden files or "..": <name>
    Given the media folder has the image "heroes/eytran.png"
    Then the media file "<name>" can't be read

    Examples:
      | name                      |
      | ../secret.png             |
      | heroes/../../secret.png   |
      | .git/config               |
      | heroes/.hidden.png        |
      | heroes//eytran.png        |
