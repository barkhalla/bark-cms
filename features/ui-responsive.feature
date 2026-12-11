@ui @F013
Feature: Phones and tablets
  Spec: specs/013-responsive/spec.md

  Background:
    Given the configuration file contains:
      """
      media:
        folder: public/media
        url: /media

      lists:
        platforms: [Steam, itch.io, Switch, Android, iOS]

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
    And the media folder has the image "eytran.png"
    And the "characters" collection contains:
      | slug   | title  | portrait          |
      | eytran | Eytran | /media/eytran.png |

  @US1
  Scenario Outline: <page> fits a <width> px screen
    Given the browser is <width> px wide
    When the editor opens "<page>" in the browser
    Then the page doesn't scroll sideways
    And no text on the page is cut off

    Examples:
      | page                             | width |
      | /                                | 390   |
      | /characters                      | 390   |
      | /characters/eytran               | 390   |
      | /characters/new                  | 390   |
      | /media                           | 390   |
      | /settings                        | 390   |
      | /settings/collections            | 390   |
      | /settings/collections/characters | 390   |
      | /settings/collections/text       | 390   |
      | /settings/lists                  | 390   |
      | /settings/appearance             | 390   |
      | /characters/eytran               | 768   |
      | /media                           | 768   |
      | /settings                        | 768   |
      | /settings/collections            | 768   |
      | /settings/collections/characters | 768   |

  @US1
  Scenario: The field table on a phone shows each field on two lines
    Given the browser is 390 px wide
    When the editor opens "/settings/collections/characters" in the browser
    Then the field "Platforms" shows "platforms", "Choice" and nothing cut off
