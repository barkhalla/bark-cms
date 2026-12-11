@F022
Feature: Content structures
  Spec: specs/022-content-structures/spec.md
  Single pages stored as JSON or YAML, groups, repeating items, sections,
  numbers, files, hints and defaults.

  Background:
    Given the configuration file contains:
      """
      media: { folder: public/media, url: /media }
      collections:
        - name: home
          label: Pages
          files:
            - name: hero
              label: Cabecera
              file: sections/hero.json
              fields:
                - { name: title, label: Título, type: string, required: true }
                - { name: seconds, label: Segundos, type: number, min: 5, max: 30, step: 1, default: 15, hint: Cuánto suena cada canción }
                - name: seo
                  label: SEO
                  type: object
                  fields:
                    - { name: description, label: Descripción, type: text }
                - name: songs
                  label: Canciones
                  label_singular: canción
                  type: list
                  summary: "{{fields.title}} · {{fields.tag}}"
                  fields:
                    - { name: title, label: Título, type: string, required: true }
                    - { name: tag, label: Etiqueta, type: string }
                    - { name: audio, label: Audio, type: file, accept: audio/mpeg }
                - name: sections
                  label: Secciones
                  type: list
                  types:
                    - name: textMedia
                      label: Texto + media
                      fields:
                        - { name: hidden, label: Oculto, type: boolean }
                        - { name: heading, label: Título, type: string }
                    - name: newsletter
                      label: Boletín
                      fields:
                        - { name: hidden, label: Oculto, type: boolean }
                        - { name: cta, label: Botón, type: string, default: Suscríbete }
            - name: general
              label: General
              file: settings/general.yml
              fields:
                - { name: siteName, label: Nombre, type: string }
      """

  @US1
  Scenario: A single page is saved as JSON, keeping its order and unknown keys
    Given the file "sections/hero.json" contains:
      """
      { "title": "Hola", "kept": { "a": 1 }, "seconds": 10 }
      """
    When the editor saves the page "hero" of "home" with:
      | title   | Juanma Onse |
      | seconds | 12          |
    Then the file "sections/hero.json" holds:
      """
      {
        "title": "Juanma Onse",
        "kept": {
          "a": 1
        },
        "seconds": 12,
        "seo": {},
        "songs": [],
        "sections": []
      }
      """

  @US1
  Scenario: A page that doesn't exist yet opens with its defaults, and is created on save
    When the editor opens the page "hero" of "home"
    Then its field "seconds" shows "15"
    When the editor saves the page "hero" of "home" with:
      | title   | Juanma Onse |
      | seconds | 15          |
    Then the file "sections/hero.json" has "seconds" set to the number 15

  @US1
  Scenario: A YAML page is saved as YAML
    When the editor saves the page "general" of "home" with:
      | siteName | Juanma Onse |
    Then the file "settings/general.yml" holds:
      """
      siteName: Juanma Onse
      """

  @US1
  Scenario: Single pages have no entries
    When the editor opens the "home" collection
    Then they see no entries

  @US2
  Scenario: Items are stored in the order of the form, keeping what Bark doesn't know
    Given the file "sections/hero.json" contains:
      """
      { "title": "Hola", "songs": [ { "title": "Uno", "extra": "x" }, { "title": "Dos" } ] }
      """
    When the editor saves the page "hero" of "home" with:
      | title         | Hola   |
      | songs         | 1      |
      | songs.1.title | Dos    |
      | songs         | 0      |
      | songs.0.title | Uno    |
      | songs.0.tag   | Nuevo  |
      | songs         | n1     |
      | songs.n1.title | Tres  |
    Then the file "sections/hero.json" has "songs" set to:
      """
      [ { "title": "Dos" }, { "title": "Uno", "extra": "x", "tag": "Nuevo" }, { "title": "Tres" } ]
      """

  @US2
  Scenario: A missing value inside an item names the item
    When the editor saves the page "hero" of "home" with:
      | title         | Hola |
      | songs         | n1   |
      | songs.n1.title | Uno |
      | songs         | n2   |
      | songs.n2.tag  | Nuevo |
    Then the form shows the error "Canciones 2 · Título is required"

  @US2
  Scenario: Add, move and remove buttons change the form without saving
    When the editor presses "add|songs" in the page "hero" of "home" with:
      | title | Hola |
    Then the form has 1 item in "songs"
    And the file "sections/hero.json" does not exist

  @US3
  Scenario: A section stores its type, and a new one starts from its defaults
    When the editor presses "add|sections|newsletter" in the page "hero" of "home" with:
      | title | Hola |
    Then the new item in "sections" has "cta" set to "Suscríbete"

  @US3
  Scenario: Sections keep their type and can be hidden
    When the editor saves the page "hero" of "home" with:
      | title                | Hola        |
      | sections             | n1          |
      | sections.n1.type     | newsletter  |
      | sections.n1.cta      | Apúntate    |
      | sections.n1.hidden   | on          |
      | sections             | n2          |
      | sections.n2.type     | textMedia   |
      | sections.n2.heading  | Sobre mí    |
    Then the file "sections/hero.json" has "sections" set to:
      """
      [ { "type": "newsletter", "hidden": true, "cta": "Apúntate" }, { "type": "textMedia", "heading": "Sobre mí" } ]
      """

  @US4
  Scenario: A group is stored as an object
    When the editor saves the page "hero" of "home" with:
      | title           | Hola          |
      | seo.description | Músico, Madrid |
    Then the file "sections/hero.json" has "seo" set to:
      """
      { "description": "Músico, Madrid" }
      """

  @US4
  Scenario Outline: A number must be a number in its range
    When the editor saves the page "hero" of "home" with:
      | title   | Hola    |
      | seconds | <value> |
    Then the form shows the error "<error>"

    Examples:
      | value | error                        |
      | 40    | Segundos must be at most 30  |
      | 2     | Segundos must be at least 5  |
      | 7.5   | Segundos must be a whole number |
      | doce  | Segundos must be a number    |

  @US4
  Scenario: An audio file is uploaded into the media folder
    When the editor saves the page "hero" of "home" with the file "Hiperfoco.mp3" in "songs.n1.audio":
      | title          | Hola      |
      | songs          | n1        |
      | songs.n1.title | Hiperfoco |
    Then the file "public/media/hiperfoco.mp3" exists
    And the file "sections/hero.json" has "songs" set to:
      """
      [ { "title": "Hiperfoco", "audio": "/media/hiperfoco.mp3" } ]
      """

  @US4
  Scenario: A file of another kind is refused
    When the editor saves the page "hero" of "home" with the file "cover.pdf" in "songs.n1.audio":
      | title          | Hola      |
      | songs          | n1        |
      | songs.n1.title | Hiperfoco |
    Then the form shows the error "Canciones 1 · Audio can't be a .pdf file (audio/mpeg)"

  @US4
  Scenario: A file a page uses can't be removed from the media folder
    Given the file "public/media/hiperfoco.mp3" contains:
      """
      ID3
      """
    And the file "sections/hero.json" contains:
      """
      { "title": "Hola", "songs": [ { "title": "Hiperfoco", "audio": "/media/hiperfoco.mp3" } ] }
      """
    When the admin removes the media file "hiperfoco.mp3" and confirms
    Then the media removal is refused with "hiperfoco.mp3 is used by home/hero"

  @US4
  Scenario: The check looks inside items and single pages
    Given the file "sections/hero.json" contains:
      """
      { "title": "Hola", "seconds": 99, "songs": [ { "tag": "Nuevo" } ], "sections": [ { "type": "video" } ] }
      """
    When the content is checked
    Then the check reports 'sections/hero.json: Segundos must be at most 30'
    And the check reports 'sections/hero.json: Canciones 1 · Título is required'
    And the check reports 'sections/hero.json: Secciones 1 has an unknown type "video"'

  @US4
  Scenario Outline: The configuration of structures is checked
    Given the configuration file contains:
      """
      media: { folder: public/media, url: /media }
      collections:
        - { name: home, label: Home, <rest> }
      """
    When the editor opens the CMS
    Then they see the configuration error "<error>"

    Examples:
      | rest                                                                                     | error                                                                          |
      | folder: home, fields: [{ name: n, label: N, type: number, min: 9, max: 1 }]              | Field "n" in collection "home": min is more than max                           |
      | folder: home, fields: [{ name: l, label: L, type: list }]                                | The list "l" needs at least one field                                          |
      | folder: home, fields: [{ name: g, label: G, type: object, fields: [] }]                  | The group "g" needs at least one field                                         |
      | folder: home, fields: [{ name: b, label: B, type: boolean, default: maybe }]             | Field "b" in collection "home": the default must be true or false              |
      | files: [{ name: a, label: A, file: a.txt, fields: [{ name: t, label: T, type: string }] }] | Page "a" in collection "home": the file must end in .json, .yml, .yaml or .md |
      | folder: home, files: [{ name: a, label: A, file: a.json, fields: [{ name: t, label: T, type: string }] }] | Collection "home" has both a folder and files: keep one        |

  @US5
  Scenario: Making photos smaller is set in the media settings
    When the admin turns photo resizing on with quality "80" and longest side "1600"
    Then the configuration has the text "transform: { format: webp, quality: 80, max_size: 1600 }"

  @US3
  Scenario: Sections can show other pages fixed above and below
    Given the configuration file contains:
      """
      collections:
        - name: home
          label: Pages
          files:
            - { name: hero, label: Header, file: hero.json, fields: [{ name: title, label: Title, type: string }] }
            - name: start
              label: Start
              file: start.json
              fields:
                - name: sections
                  label: Sections
                  type: list
                  pinned: { first: hero, last: nope }
                  types: [{ name: text, label: Text, fields: [{ name: body, label: Body, type: text }] }]
      """
    When the editor opens the CMS
    Then they see the configuration error "Field "sections" in collection "home" pins the page "nope", which is not one of its pages"
