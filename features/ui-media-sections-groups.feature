@ui @F035
Feature: Audio, uploads, section drawings and side groups in the browser
  Spec: specs/035-media-sections-groups/spec.md

  Background:
    Given the configuration file contains:
      """
      media: { folder: public/media, url: /media }
      collections:
        - name: songs
          label: Songs
          folder: songs
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: preview, label: Preview, type: file, accept: audio/mpeg }
            - { name: full, label: Full song, type: file, accept: audio/mpeg }
        - name: posts
          label: Posts
          folder: posts
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: date, label: Date, type: date }
            - { name: seo, label: SEO, type: object, side: true, preview: search, fields: [ { name: title, label: Search title, type: string }, { name: description, label: Meta description, type: text } ] }
            - { name: body, label: Body, type: markdown }
        - name: pages
          label: Pages
          files:
            - { name: hero, label: Header, file: pages/hero.json, fields: [ { name: line, label: Line, type: string } ] }
            - name: home
              label: Home
              file: pages/home.json
              fields:
                - name: sections
                  label: Sections
                  type: list
                  pinned: { first: hero, last: footer }
                  types:
                    - { name: songs, label: Songs, look: list, fields: [ { name: title, label: Title, type: string } ] }
                    - { name: about, label: About, look: text-media, fields: [ { name: title, label: Title, type: string } ] }
                    - { name: newsletter, label: Newsletter, fields: [ { name: cta, label: Button, type: string } ] }
            - { name: footer, label: Footer, file: pages/footer.json, fields: [ { name: text, label: Text, type: string } ] }
      """
    And the media folder has the audio "hiperfoco.mp3"
    And the media folder has the audio "supersonic.mp3"
    And the file "songs/hiperfoco.md" contains:
      """
      ---
      title: Hiperfoco
      preview: /media/hiperfoco.mp3
      ---
      """
    And the file "posts/veganos.md" contains:
      """
      ---
      title: Los veganos y los datos
      seo:
        title: Lo que dicen los datos
        description: Qué impacto tienen el tofu y la soja.
      ---
      Texto.
      """
    And the file "pages/home.json" contains:
      """
      { "sections": [ { "type": "songs", "title": "Songs" }, { "type": "about", "title": "About" }, { "type": "newsletter", "cta": "Join" } ] }
      """

  @US1 @js
  Scenario: An audio file is one row with a play button, its name and Replace
    Given the editor opens "/songs/hiperfoco" in the browser
    Then the field "Preview" shows the file "hiperfoco.mp3" with "Replace…"
    And there is a "Play hiperfoco.mp3" button
    And the field "Full song" says "No audio" with "Add audio…"

  @US2 @js
  Scenario: A file is chosen from Media in a searchable list
    Given the editor opens "/songs/hiperfoco" in the browser
    When they choose "Choose from Media…" in the menu of "Full song"
    And they search Media for "super"
    Then the Media list shows only "supersonic.mp3"
    When they pick "supersonic.mp3" and press "Use supersonic.mp3"
    And they press "Save"
    Then the file "songs/hiperfoco.md" has the line "full: /media/supersonic.mp3"

  @US2 @js
  Scenario: A file from this computer waits on the field until saving
    Given the editor opens "/songs/hiperfoco" in the browser
    When they attach the audio "nuevo.mp3" to "Full song"
    Then the field "Full song" shows "nuevo.mp3" to upload when saving
    When they press "Save"
    Then the file "songs/hiperfoco.md" has the line "full: /media/nuevo.mp3"

  @US2 @js
  Scenario: A file dropped on the field is chosen
    Given the editor opens "/songs/hiperfoco" in the browser
    When they drop the audio "soltado.mp3" on "Full song"
    Then the field "Full song" shows "soltado.mp3" to upload when saving

  @US2 @js
  Scenario: Remove empties the field
    Given the editor opens "/songs/hiperfoco" in the browser
    When they choose "Remove" in the menu of "Preview"
    And they press "Save"
    Then the file "songs/hiperfoco.md" has no line starting with "preview:"

  @US2
  Scenario: Without JavaScript, the path and the browser's file input stay
    Given the editor opens "/songs/hiperfoco" in the browser
    Then the field "Preview" is a text box with "/media/hiperfoco.mp3"
    And there is an "Upload a file" file input

  @US3
  Scenario: Sections are drawn by their look, pinned pages as header and footer
    Given the editor opens "/pages/home" in the browser
    Then the sections are drawn as "hero, list, text-media, plain, footer"

  @US4
  Scenario: A side group sits in the details column with a search preview
    Given the editor opens "/posts/veganos" in the browser
    Then the details column has the group "SEO"
    And the search preview shows "Lo que dicen los datos"
    And the page shows "Title 22 / 60"

  @US4 @js
  Scenario: The counters follow the typing and say how much is over
    Given the editor opens "/posts/veganos" in the browser
    And the save status says "No unsaved changes"
    When they fill in "Search title" with "Los veganos también matan animales: agricultura, soja y ganadería"
    Then the page shows "Title 65 / 60 · 5 over"
    And the search preview shows "Los veganos también matan animales: agricultura, soja y …"

  @US4 @js
  Scenario: On a phone the group starts folded
    Given the browser is 390 px wide
    And the editor opens "/posts/veganos" in the browser
    Then the group "SEO" is folded
    And the page shows "Title 22 / 60"
