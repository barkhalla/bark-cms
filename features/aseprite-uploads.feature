@F022
Feature: Aseprite sources as uploads
  A file field can hold the .aseprite file a sprite was drawn in.
  Spec: specs/022-content-structures/spec.md

  Background:
    Given the configuration file contains:
      """
      media: { folder: static/media, url: /media }
      collections:
        - name: art
          label: Art
          files:
            - name: hero
              label: Hero
              file: content/hero.json
              fields:
                - { name: title, label: Title, type: string, required: true }
                - { name: source, label: Aseprite file, type: file, accept: ".aseprite,.ase" }
      """

  Scenario: An .aseprite file is uploaded into the media folder
    When the editor saves the page "hero" of "art" with the file "Eytran Walk.aseprite" in "source":
      | title | Eytran |
    Then the file "static/media/eytran-walk.aseprite" exists
    And the JSON file "content/hero.json" has "source" set to "/media/eytran-walk.aseprite"

  Scenario: An .ase file is accepted too
    When the editor saves the page "hero" of "art" with the file "frost.ase" in "source":
      | title | Frost |
    Then the file "static/media/frost.ase" exists

  Scenario: Other kinds are still refused
    When the editor saves the page "hero" of "art" with the file "cover.pdf" in "source":
      | title | Eytran |
    Then the form shows the error "Aseprite file can't be a .pdf file (.aseprite,.ase)"
