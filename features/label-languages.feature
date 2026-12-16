@F051
Feature: Labels in more than one language
  Spec: specs/051-label-languages/spec.md

  Background:
    Given the configuration file contains:
      """
      # Labels for every editor
      media: { folder: media, url: /media }
      lists:
        moods:
          - { label: { en: Happy, es: Feliz }, value: happy }
          - sad
      collections:
        - name: posts
          label: { en: Blog posts, es: Artículos, de: Artikel }
          folder: posts
          fields:
            - { name: title, label: { en: Title, es: Título }, type: string, hint: { en: Shown on the page, es: Se ve en la página } }
            - { name: draft, label: Draft, type: boolean, badge: { yes: { en: Draft, es: Borrador }, no: { en: Published, es: Publicado } } }
            - { name: mood, label: Mood, type: select, options: moods }
            - name: weather
              label: { en: Weather, es: Tiempo }
              type: select
              options:
                - { label: { en: Sunny, es: Soleado }, value: sun }
                - rain
            - name: tracks
              label: Tracks
              type: list
              label_singular: { en: track, es: pista }
              fields:
                - { name: name, label: { en: Name, es: Nombre }, type: string }
            - name: blocks
              label: Blocks
              type: list
              types:
                - { name: hero, label: { en: Big picture, es: Imagen grande }, fields: [{ name: image, label: Image, type: image }] }
        - name: texts
          label: Texts
          files:
            - { name: home, label: { en: Home page, es: Portada }, file: home.json, fields: [{ name: title, label: Title, type: string }] }
      """

  Scenario: An editor who reads Bark in Spanish reads the labels in Spanish
    Given the editor reads Bark in "es"
    Then the configuration says:
      | where                     | text                |
      | collection posts          | Artículos           |
      | field posts/title         | Título              |
      | hint posts/title          | Se ve en la página  |
      | badge yes posts/draft     | Borrador            |
      | badge no posts/draft      | Publicado           |
      | list option moods/happy   | Feliz               |
      | option posts/mood/happy   | Feliz               |
      | field posts/weather       | Tiempo              |
      | option posts/weather/sun  | Soleado             |
      | singular posts/tracks     | pista               |
      | field posts/tracks/name   | Nombre              |
      | type posts/blocks/hero    | Imagen grande       |
      | page texts/home           | Portada             |

  Scenario: A plain text is the same in every language
    Given the editor reads Bark in "es"
    Then the configuration says:
      | where                     | text   |
      | field posts/draft         | Draft  |
      | field posts/mood          | Mood   |
      | option posts/weather/rain | rain   |
      | collection texts          | Texts  |

  Scenario: An editor who reads Bark in English reads the English labels
    Given the editor reads Bark in "en"
    Then the configuration says:
      | where                    | text        |
      | collection posts         | Blog posts  |
      | field posts/title        | Title       |
      | option posts/weather/sun | Sunny       |

  Scenario: The site's language decides for everyone
    Given the site's language is "de"
    And the editor reads Bark in "es"
    Then the configuration says:
      | where             | text    |
      | collection posts  | Artikel |

  Scenario: A language the label doesn't have shows its first language
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: { fr: Articles, it: Articoli }
          folder: posts
          fields:
            - { name: title, label: { fr: Titre, es: Título }, type: string }
      """
    And the editor reads Bark in "de"
    Then the configuration says:
      | where             | text     |
      | collection posts  | Articles |
      | field posts/title | Titre    |

  Scenario: The content language comes after the editor's
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: { en: Blog posts, es: Artículos }
          folder: posts
          fields:
            - { name: title, label: Title, type: string }
      """
    And the content is written in "es"
    And the editor reads Bark in "de"
    Then the configuration says:
      | where            | text      |
      | collection posts | Artículos |

  Scenario: Without a content language, English comes after the editor's
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: { fr: Articles, en: Blog posts }
          folder: posts
          fields:
            - { name: title, label: Title, type: string }
      """
    And the editor reads Bark in "de"
    Then the configuration says:
      | where            | text       |
      | collection posts | Blog posts |

  Scenario: A language with a region finds the label without one
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: { en: Blog posts, es: Notas }
          folder: posts
          fields:
            - { name: title, label: Title, type: string }
      """
    And the content is written in "es-AR"
    And the editor reads Bark in "de"
    Then the configuration says:
      | where            | text  |
      | collection posts | Notas |

  Scenario: A language without a region doesn't take a label with one
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: { fr: Articles, es-AR: Notas }
          folder: posts
          fields:
            - { name: title, label: Title, type: string }
      """
    And the editor reads Bark in "es"
    Then the configuration says:
      | where            | text     |
      | collection posts | Articles |

  Scenario Outline: A label that isn't a text per language is refused
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: Posts
          folder: posts
          fields:
            - { name: title, label: <label>, type: string }
      """
    When the editor opens the CMS
    Then they see the configuration error "Field "title" in collection "posts": label is a text, or one text per language like { en: Title, es: Título }"

    Examples:
      | label                   |
      | { english: Title }      |
      | { en: [Title, Titles] } |
      | { en: 1 }               |
      | {}                      |

  Scenario: A collection's label is checked too
    Given the configuration file contains:
      """
      collections:
        - { name: posts, label: { en: { short: Posts } }, folder: posts, fields: [{ name: title, type: string }] }
      """
    When the editor opens the CMS
    Then they see the configuration error "Collection "posts": label is a text, or one text per language like { en: Title, es: Título }"

  Scenario: Saving a field in Settings keeps its texts per language and the comments
    Given the editor has the settings open
    When the editor saves the field "title" of "posts" as Settings sends it, with "Required" ticked
    Then the configuration file still contains "label: { en: Title, es: Título }"
    And the configuration file still contains "hint: { en: Shown on the page, es: Se ve en la página }"
    And the configuration file still contains "# Labels for every editor"
    And the "posts" collection has the fields:
      | name    | type    | required |
      | title   | string  | yes      |
      | draft   | boolean | no       |
      | mood    | select  | no       |
      | weather | select  | no       |
      | tracks  | list    | no       |
      | blocks  | list    | no       |

  Scenario: Settings refuses to replace a label written per language
    Given the editor has the settings open
    When the editor changes the label of the field "title" of "posts" to "Titel"
    Then the settings form shows the error 'This label is written in several languages: change it in bark.config.yml'
    When the editor changes the label of "posts" to "Posts"
    Then the settings form shows the error 'This label is written in several languages: change it in bark.config.yml'
    And the configuration file still contains "label: { en: Blog posts, es: Artículos, de: Artikel }"

  Scenario: Changing the options and the badge in Settings keeps their texts per language
    Given the editor has the settings open
    When the editor sets the options of "weather" in "posts" to "sun, rain, snow"
    And the editor has the settings open
    And the editor saves the field "draft" of "posts" as Settings sends it, with "Badge" ticked
    Then the configuration file still contains "label: { en: Sunny, es: Soleado }"
    And the configuration file still contains "yes: { en: Draft, es: Borrador }"

  Scenario: Saving a shared list in Settings keeps the labels of its options
    Given the editor has the settings open
    When the editor sets the list "moods" to "happy, sad, calm"
    Then the configuration file still contains "label: { en: Happy, es: Feliz }"
