@F043
Feature: A collection's list order and the names of new files
  `sort:` sets the order of the entry list; `slug:` names new files, e.g. by date.
  Spec: specs/043-sort-and-names/spec.md

  Background:
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: Posts
          folder: posts
          sort: { field: rank, order: asc }
          slug: '{{year}}-{{month}}-{{day}}-{{slug}}'
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: date, label: Date, type: date }
            - { name: rank, label: Rank, type: number }
            - { name: topic, label: Topic, type: string }
            - { name: body, label: Body, type: markdown }
      """
    And the "posts" collection contains:
      | slug  | title | date       | rank |
      | one   | Delta | 2026-12-01 | 10   |
      | two   | Alpha | 2026-12-03 | 2    |
      | three | Bravo | 2026-12-02 |      |

  Scenario: The list follows the configured order, entries without a value last
    When the editor opens the "posts" collection
    Then they see the entries in this order:
      | Alpha |
      | Delta |
      | Bravo |

  Scenario: Highest first
    Given the configuration says the "posts" list is sorted by "rank" "desc"
    When the editor opens the "posts" collection
    Then they see the entries in this order:
      | Delta |
      | Alpha |
      | Bravo |

  Scenario: "sort: title" is A–Z by title
    Given the configuration says the "posts" list is sorted by "title"
    When the editor opens the "posts" collection
    Then they see the entries in this order:
      | Alpha |
      | Bravo |
      | Delta |

  Scenario: Sveltia's default sort is read too
    Given the configuration says the "posts" list is sorted Sveltia's way by "date" "descending"
    When the editor opens the "posts" collection
    Then they see the entries in this order:
      | Alpha |
      | Bravo |
      | Delta |

  Scenario: A new entry is named from the pattern, with its own date
    When the editor creates a "posts" entry with:
      | title | Hello Hamburg |
      | date  | 2026-12-15    |
    Then the entry is saved as "2026-12-15-hello-hamburg"
    And the file "posts/2026-12-15-hello-hamburg.md" exists

  Scenario: A field in the name, and a second entry gets -2
    Given the configuration says new "posts" files are named "{{fields.topic}}-{{slug}}"
    When the editor creates a "posts" entry with:
      | title | Moin  |
      | topic | Hafen |
    And the editor creates a "posts" entry with:
      | title | Moin  |
      | topic | Hafen |
    Then the entry is saved as "hafen-moin-2"

  Scenario: An empty field leaves no double dash
    Given the configuration says new "posts" files are named "{{fields.topic}}-{{slug}}"
    When the editor creates a "posts" entry with:
      | title | Moin |
    Then the entry is saved as "moin"

  Scenario Outline: Mistakes in the configuration are explained
    Given the configuration says <setting>
    When the editor opens the CMS
    Then they see the configuration error "<message>"

    Examples:
      | setting                                                      | message                                                                                              |
      | the "posts" list is sorted by "nope"                         | Collection "posts": sort: there is no field "nope"                                                   |
      | the "posts" list is sorted by "body"                         | Collection "posts": sort: "body" is a markdown field; sort by a text, number, date, choice or yes/no field |
      | the "posts" list is sorted by "rank" "up"                    | Collection "posts": sort: the order must be asc or desc                                              |
      | new "posts" files are named "{{week}}-{{slug}}"              | Collection "posts": slug: {{week}} is unknown; use {{slug}}, {{year}}, {{month}}, {{day}}, {{hour}}, {{minute}} or {{fields.name}} |
      | new "posts" files are named "{{fields.nope}}"                | Collection "posts": slug: there is no field "nope"                                                   |
      | new "posts" files are named "{{year}}/{{slug}}"              | Collection "posts": slug: between the {{…}} only letters, digits, "-" and "_"                        |
      | new "posts" files are named "blog"                           | Collection "posts": slug needs at least one {{…}}, e.g. {{slug}}                                     |

  Scenario: Settings sets the order and the names
    When the editor sets the "posts" list order to "date:desc" and new names to "{{year}}-{{slug}}"
    Then the configuration file still contains "sort: { field: date, order: desc }"
    And the configuration file still contains "slug: '{{year}}-{{slug}}'"

  Scenario: Settings back to the defaults removes both
    When the editor sets the "posts" list order to "" and new names to ""
    Then the configuration file has no "sort:"
    And the configuration file has no "slug:"

  Scenario: Renaming a field carries over to the order and the names
    Given the configuration says new "posts" files are named "{{fields.topic}}-{{slug}}"
    And the configuration says the "posts" list is sorted by "topic" "desc"
    When the editor renames the field "topic" of "posts" to "theme"
    Then the configuration file still contains "field: theme"
    And the configuration file still contains "{{fields.theme}}-{{slug}}"

  Scenario: Removing the field drops the order, and its part of the names
    Given the configuration says new "posts" files are named "{{fields.topic}}-{{slug}}"
    And the configuration says the "posts" list is sorted by "topic"
    When the editor removes the field "topic" from "posts" and confirms
    Then the configuration file has no "sort:"
    And the configuration file still contains "slug: '{{slug}}'"

  @ui
  Scenario: The order is chosen in Settings and the list follows it
    When the editor opens "/settings/collections/posts" in the browser
    And they choose "Title, Z–A / newest first" in the "List order" dropdown
    And they press "Save collection"
    And the editor opens "/posts" in the browser
    Then the list shows "Delta, Bravo, Alpha"
