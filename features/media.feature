@F009
Feature: Images in the repository
  Spec: specs/009-media/spec.md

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
            - { name: body, label: Story, type: markdown }
      """

  @US1
  Scenario: Uploading an image with a new entry
    When the editor creates a "characters" entry "Eytran" uploading "Eytran Portrait.PNG" as "portrait"
    Then the entry is saved as "eytran"
    And the file "public/media/eytran-portrait.png" is a PNG image
    And its frontmatter has "portrait" set to "/media/eytran-portrait.png"
    And the image and the entry were saved in one commit

  @US1
  Scenario: A different image with the same name gets a new name
    Given the media folder has the image "eytran-portrait.png"
    When the editor creates a "characters" entry "Eytran" uploading another image "eytran-portrait.png" as "portrait"
    Then its frontmatter has "portrait" set to "/media/eytran-portrait-2.png"
    And the file "public/media/eytran-portrait-2.png" is a PNG image

  @US1
  Scenario: The same image uploaded again is reused
    Given the media folder has the image "eytran-portrait.png"
    When the editor creates a "characters" entry "Eytran" uploading "eytran-portrait.png" as "portrait"
    Then its frontmatter has "portrait" set to "/media/eytran-portrait.png"
    And the media folder has 1 file

  @US1
  Scenario Outline: Only images are accepted
    When the editor creates a "characters" entry "Eytran" uploading "<file>" as "portrait"
    Then the form shows the error "Portrait must be a PNG, JPEG, GIF, WebP or AVIF image"
    And the media folder has 0 files

    Examples:
      | file      |
      | notes.txt |
      | logo.svg  |
      | fake.png  |

  @US1
  Scenario: Images over 4 MB are refused
    When the editor creates a "characters" entry "Eytran" uploading a 5 MB image as "portrait"
    Then the form shows the error "Portrait is larger than 4 MB"
    And the media folder has 0 files

  @US2
  Scenario: Picking an image that is already uploaded
    Given the media folder has the image "eytran.png"
    When the editor creates a "characters" entry with:
      | title    | Eytran             |
      | portrait | /media/eytran.png |
    Then its frontmatter has "portrait" set to "/media/eytran.png"
    And the media folder has 1 file

  @US2
  Scenario: A path to a missing file is refused
    When the editor creates a "characters" entry with:
      | title    | Eytran           |
      | portrait | /media/nope.png |
    Then the form shows the error "Portrait: /media/nope.png is not in the media folder"

  @US2
  Scenario: An external image URL is stored as it is
    When the editor creates a "characters" entry with:
      | title    | Eytran                              |
      | portrait | https://cdn.example.com/eytran.png |
    Then its frontmatter has "portrait" set to "https://cdn.example.com/eytran.png"

  @US3
  Scenario: The entry list shows a miniature of preview images
    Given the media folder has the image "eytran.png"
    And the "characters" collection contains:
      | slug   | title  | portrait           |
      | eytran | Eytran | /media/eytran.png |
      | moin   | Moin   |                    |
    When the editor opens the "characters" collection
    Then the entry "eytran" shows the miniature "/media/eytran.png"
    And the entry "moin" shows no miniature

  @US3
  Scenario: Without preview the list shows no images
    Given the media folder has the image "eytran.png"
    And the "characters" collection contains:
      | slug   | title  | portrait           |
      | eytran | Eytran | /media/eytran.png |
    When the editor sets "Preview in the entry list" off for "portrait" in "characters"
    And the editor opens the "characters" collection
    Then the entry "eytran" shows no miniature

  @US3
  Scenario: Preview is set in the field's settings
    When the editor sets "Preview in the entry list" off for "portrait" in "characters"
    Then the configuration file does not contain "preview"

  @US4
  Scenario: The media list shows which entries use each file
    Given the media folder has the image "eytran.png"
    And the media folder has the image "unused.png"
    And the "characters" collection contains:
      | slug   | title  | portrait           |
      | eytran | Eytran | /media/eytran.png |
    When the editor lists the media
    Then the media list is:
      | file       | url                | used by           |
      | eytran.png | /media/eytran.png | characters/eytran |
      | unused.png | /media/unused.png |                   |

  @US4
  Scenario: Uploading on the Media page
    When the editor uploads "Key Art.png" on the Media page
    Then the file "public/media/key-art.png" is a PNG image

  @US4
  Scenario: Removing an unused file
    Given the media folder has the image "unused.png"
    When the admin removes the media file "unused.png" and confirms
    Then the file "public/media/unused.png" does not exist

  @US4
  Scenario: A file in use can't be removed
    Given the media folder has the image "eytran.png"
    And the "characters" collection contains:
      | slug   | title  | portrait           |
      | eytran | Eytran | /media/eytran.png |
    When the admin removes the media file "eytran.png" and confirms
    Then the media removal is refused with "eytran.png is used by characters/eytran"
    And the file "public/media/eytran.png" is a PNG image

  @US4
  Scenario: Removing needs a confirmation
    Given the media folder has the image "unused.png"
    When the admin removes the media file "unused.png" without confirming
    Then the media removal is refused with "Tick the box to confirm."

  @US5
  Scenario: Setting the media folder in Settings
    When the editor sets the media folder to "static/uploads" and the URL to "/uploads"
    Then the configuration file still contains "folder: static/uploads"
    And the configuration file still contains "url: /uploads"

  @US5
  Scenario: An image field needs a media folder
    Given the configuration file contains:
      """
      collections:
        - name: characters
          folder: characters
          fields:
            - { name: title, type: string }
            - { name: portrait, type: image }
      """
    When the editor opens the CMS
    Then they see the configuration error "Collection "characters" has an image field: set the media folder in Settings (media: folder and url)"

  @US5
  Scenario: The media folder stays inside the content root
    When the editor sets the media folder to "../public" and the URL to "/media"
    Then the settings form shows the error 'The media folder must stay inside the content root'

  Scenario: The check reports missing images
    Given the "characters" collection contains:
      | slug   | title  | portrait         |
      | eytran | Eytran | /media/gone.png |
    When the content is checked
    Then the check reports 'characters/eytran.md: Portrait /media/gone.png is not in the media folder'
