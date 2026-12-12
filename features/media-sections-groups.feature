@F035
Feature: Section looks and side groups in the configuration
  Spec: specs/035-media-sections-groups/spec.md

  Scenario: Looks, side groups and search previews are accepted
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: Posts
          folder: posts
          fields:
            - { name: title, label: Title, type: string }
            - { name: seo, label: SEO, type: object, side: true, preview: search, fields: [ { name: title, label: Title, type: string }, { name: description, label: Description, type: text } ] }
            - name: sections
              label: Sections
              type: list
              types:
                - { name: hero, label: Hero, look: hero, fields: [ { name: t, label: T, type: string } ] }
                - { name: news, label: News, fields: [ { name: t, label: T, type: string } ] }
      """
    When the editor opens the CMS
    Then they see the collections:
      | Posts |

  Scenario Outline: Wrong values are refused
    Given the configuration file contains:
      """
      collections:
        - { name: posts, label: Posts, folder: posts, fields: [ <field> ] }
      """
    When the editor opens the CMS
    Then they see the configuration error "<error>"

    Examples:
      | field                                                                                                   | error |
      | { name: t, label: T, type: string, side: true }                                                         | Field "t" in collection "posts": side: true is for groups (type: object) |
      | { name: g, label: G, type: object, side: yes, fields: [ { name: a, label: A, type: string } ] }         | Field "g" in collection "posts": side: true is for groups (type: object) |
      | { name: g, label: G, type: object, preview: card, fields: [ { name: title, label: T, type: string } ] } | Field "g" in collection "posts": the only preview for a group is "search" |
      | { name: g, label: G, type: object, preview: search, fields: [ { name: a, label: A, type: string } ] }   | Field "g" in collection "posts": preview: search needs a title or description field in the group |
      | { name: s, label: S, type: list, types: [ { name: a, label: A, look: banner, fields: [ { name: t, label: T, type: string } ] } ] } | The type "a" in field "s" in collection "posts": look must be one of hero, list, text-media, grid, footer |

  Scenario: Changing a group in Settings keeps its search preview
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: Posts
          folder: posts
          fields:
            - { name: title, label: Title, type: string }
            - { name: seo, label: SEO, type: object, side: true, preview: search, fields: [ { name: title, label: Title, type: string } ] }
      """
    When the editor renames the field "seo" of "posts" to "search"
    Then the configuration has the text "preview: search"
    And the configuration has the text "side: true"
