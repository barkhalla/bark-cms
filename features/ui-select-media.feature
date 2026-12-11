@ui @F008 @F009
Feature: Choices and images in the browser, without JavaScript
  Spec: specs/008-select-fields/spec.md and specs/009-media/spec.md

  Background:
    Given the configuration file contains:
      """
      media:
        folder: public/media
        url: /media

      lists:
        platforms: [Steam, itch.io, Switch]

      collections:
        - name: characters
          label: Characters
          folder: characters
          fields:
            - { name: title, label: Name, type: string, required: true }
            - { name: game, label: Game, type: select, options: [Dimenshaper, Hexactly] }
            - { name: platforms, label: Platforms, type: select, options: platforms, multiple: true }
            - { name: portrait, label: Portrait, type: image, preview: true }
            - { name: body, label: Story, type: markdown }
      """

  Scenario: Creating an entry with choices and an uploaded image
    Given the editor is on the "Characters" page in the browser
    When they click "New entry"
    And they fill in "Name" with "Eytran"
    And they choose "Hexactly" in "Game"
    And they tick "Switch"
    And they attach the image "eytran.png" to "Upload an image"
    And they press "Save"
    Then the page shows "Saved"
    And the file "public/media/eytran.png" is a PNG image
    And the file "characters/eytran.md" exists
    And its frontmatter has "game" set to "Hexactly"
    And its frontmatter has "platforms" set to the list "Switch"
    And its frontmatter has "portrait" set to "/media/eytran.png"
    And the page shows the image "Portrait"

  Scenario: The entry list shows miniatures
    Given the media folder has the image "eytran.png"
    And the "characters" collection contains:
      | slug   | title  | portrait           |
      | eytran | Eytran | /media/eytran.png |
    And the editor is on the "Characters" page in the browser
    Then the entry "Eytran" has a miniature

  Scenario: Uploading and removing on the Media page
    Given the editor opens "/media" in the browser
    When they attach the image "key-art.png" to "Image"
    And they press "Upload"
    Then the page shows "/media/key-art.png"
    And the page shows the image "key-art.png"
    When they click "Remove key-art.png…"
    Then a dialog asks "Remove “key-art.png”?"
    When they choose "Remove file" in the dialog
    Then the file "public/media/key-art.png" does not exist

  Scenario: Options, lists, preview and media in Settings
    Given the editor opens "/settings/collections/characters" in the browser
    When they open the field "Game"
    And they set the options to "Dimenshaper, Hexactly, Moonwake" in the "Game" editor
    And they press "Save" in the "Game" editor
    Then the "characters" field "game" offers "Dimenshaper, Hexactly, Moonwake"
    When they open the field "Portrait"
    And they untick "Preview in the entry list" in the "Portrait" editor
    And they press "Save" in the "Portrait" editor
    Then the configuration file does not contain "preview"
    When the editor opens "/settings/lists" in the browser
    And they set the items to "Steam, itch.io, Switch, Switch 2" in the "platforms" list
    And they press "Save list"
    Then the "characters" field "platforms" offers "Steam, itch.io, Switch, Switch 2"
    When the editor opens "/settings/media" in the browser
    And they fill in "Media URL" with "/uploads"
    And they press "Save media"
    Then the configuration file still contains "url: /uploads"

  @github
  Scenario: Editors can upload but not remove files
    Given the GitHub user "ana" named "Ana" has the "write" role
    And the media folder has the image "unused.png"
    And "ana" signs in with GitHub
    When the editor opens "/media" in the browser
    Then there is no "Remove unused.png…" link
    When they send an "remove" request to "/media" without the UI
    Then the request is refused with 403
