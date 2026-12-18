@F061
Feature: Rules lists
  Spec: specs/061-rules-look/spec.md
  A list whose items say when they apply shows its conditions, which item applies in each case, and the ones that never can.

  Background:
    Given the configuration file contains:
      """
      collections:
        - name: routines
          label: Routines
          folder: routines
          extension: json
          fields:
            - { name: title, label: Villager, type: string, required: true }
            - name: steps
              label: Steps
              label_singular: step
              type: list
              look: rules
              when: [phases, weathers]
              falls_through: { activity: [sit] }
              summary: "{{fields.activity}} · {{fields.place}}"
              fields:
                - { name: phases, label: Time of day, type: select, options: [dawn, day, dusk, night], multiple: true }
                - { name: weathers, label: Weather, type: select, options: [clear, snow, rain], multiple: true }
                - { name: place, label: Place, type: string, required: true }
                - { name: activity, label: Does, type: select, options: [stand, sit, inside], default: stand }
      """
    And the file "routines/gudrun.json" contains:
      """
      {
        "title": "Gudrun",
        "steps": [
          { "weathers": ["rain"], "place": "GudrunHome", "activity": "inside" },
          { "phases": ["dusk"], "place": "StumpW", "activity": "sit", "dialogue": "vesta_gudrun_fire" },
          { "phases": ["dusk"], "place": "GudrunFireside", "activity": "stand" },
          { "phases": ["dawn"], "place": "GudrunHome", "activity": "stand" },
          { "phases": ["day"], "place": "GudrunShop", "activity": "stand" },
          { "phases": ["night"], "place": "GudrunHome", "activity": "inside" }
        ]
      }
      """

  @US1
  Scenario: Every rule shows when it applies
    Then the rules of "steps" in "routines/gudrun" read:
      | 1 | rain  | inside · GudrunHome    |
      | 2 | dusk  | sit · StumpW           |
      | 3 | dusk  | stand · GudrunFireside |
      | 4 | dawn  | stand · GudrunHome     |
      | 5 | day   | stand · GudrunShop     |
      | 6 | night | inside · GudrunHome    |

  @US1
  Scenario: The first rule that applies wins, and one that may be passed over names the next
    Then what applies when in "steps" of "routines/gudrun" is:
      |       | dawn | day | dusk  | night |
      | clear | 4    | 5   | 2 → 3 | 6     |
      | snow  | 4    | 5   | 2 → 3 | 6     |
      | rain  | 1    | 1   | 1     | 1     |
    And no rule of "steps" in "routines/gudrun" never applies

  @US1
  Scenario: A rule under ones that cover every case never applies
    Given the file "routines/gudrun.json" contains:
      """
      {
        "title": "Gudrun",
        "steps": [
          { "weathers": ["rain"], "place": "GudrunHome", "activity": "inside" },
          { "phases": ["dusk"], "place": "GudrunFireside", "activity": "stand" },
          { "phases": ["dawn"], "place": "GudrunHome", "activity": "stand" },
          { "phases": ["day"], "place": "GudrunShop", "activity": "stand" },
          { "phases": ["night"], "place": "GudrunHome", "activity": "inside" },
          { "weathers": ["snow"], "place": "GudrunShop", "activity": "stand" }
        ]
      }
      """
    Then rule 6 of "steps" in "routines/gudrun" never applies

  @US1
  Scenario: The same rule higher up applies, and the table follows
    Given the file "routines/gudrun.json" contains:
      """
      {
        "title": "Gudrun",
        "steps": [
          { "weathers": ["rain"], "place": "GudrunHome", "activity": "inside" },
          { "weathers": ["snow"], "place": "GudrunShop", "activity": "stand" },
          { "phases": ["dusk"], "place": "GudrunFireside", "activity": "stand" },
          { "phases": ["dawn"], "place": "GudrunHome", "activity": "stand" },
          { "phases": ["day"], "place": "GudrunShop", "activity": "stand" },
          { "phases": ["night"], "place": "GudrunHome", "activity": "inside" }
        ]
      }
      """
    Then what applies when in "steps" of "routines/gudrun" is:
      |       | dawn | day | dusk | night |
      | clear | 4    | 5   | 3    | 6     |
      | snow  | 2    | 2   | 2    | 2     |
      | rain  | 1    | 1   | 1    | 1     |
    And no rule of "steps" in "routines/gudrun" never applies

  @US1
  Scenario: A rule without conditions applies always, and nothing applies where no rule does
    Given the file "routines/gudrun.json" contains:
      """
      {
        "title": "Gudrun",
        "steps": [
          { "phases": ["night"], "weathers": ["rain", "snow"], "place": "GudrunHome", "activity": "inside" }
        ]
      }
      """
    Then the rules of "steps" in "routines/gudrun" read:
      | 1 | night, snow, rain | inside · GudrunHome |
    And what applies when in "steps" of "routines/gudrun" is:
      |       | dawn | day | dusk | night |
      | clear | —    | —   | —    | —     |
      | snow  | —    | —   | —    | 1     |
      | rain  | —    | —   | —    | 1     |

  @US1
  Scenario: A rule that isn't finished is left out, without a warning
    Given the file "routines/gudrun.json" contains:
      """
      {
        "title": "Gudrun",
        "steps": [
          { "place": "", "activity": "stand" },
          { "place": "GudrunHome", "activity": "stand" },
          { "phases": ["night"], "place": "GudrunHome", "activity": "inside" }
        ]
      }
      """
    Then the rules of "steps" in "routines/gudrun" read:
      | 1 | always | stand              |
      | 2 | always | stand · GudrunHome |
      | 3 | night  | inside · GudrunHome |
    And rule 3 of "steps" in "routines/gudrun" never applies
    And rule 1 of "steps" in "routines/gudrun" has no warning

  @US1
  Scenario: The look changes nothing in the file
    When the editor moves rule 6 of "steps" in "routines/gudrun" up and saves
    Then the file "routines/gudrun.json" has "steps" set to:
      """
      [
        { "weathers": ["rain"], "place": "GudrunHome", "activity": "inside" },
        { "phases": ["dusk"], "place": "StumpW", "activity": "sit", "dialogue": "vesta_gudrun_fire" },
        { "phases": ["dusk"], "place": "GudrunFireside", "activity": "stand" },
        { "phases": ["dawn"], "place": "GudrunHome", "activity": "stand" },
        { "phases": ["night"], "place": "GudrunHome", "activity": "inside" },
        { "phases": ["day"], "place": "GudrunShop", "activity": "stand" }
      ]
      """

  @US2
  Scenario Outline: A look that can't work is a configuration error
    Given the configuration file contains:
      """
      collections:
        - name: routines
          label: Routines
          folder: routines
          fields:
            - { name: title, label: Villager, type: string, required: true }
            - { name: steps, label: Steps, type: list, <options>, <items> }
      """
    When the editor opens the CMS
    Then they see the configuration error "<error>"

    Examples:
      | options                                         | items                                                                                   | error                                                                                         |
      | look: rules                                     | fields: [ { name: mood, label: Mood, type: select, options: [calm, angry] } ]              | Field "steps" in collection "routines": look: rules needs when, e.g. when: [season, weather] |
      | look: rules, when: [mood]                       | field: { name: mood, label: Mood, type: select, options: [calm, angry] }                  | Field "steps" in collection "routines": look: rules is for a list with fields                |
      | look: cards                                     | fields: [ { name: mood, label: Mood, type: select, options: [calm, angry] } ]              | Field "steps" in collection "routines": the only look for a list is rules                    |
      | when: [mood]                                    | fields: [ { name: mood, label: Mood, type: select, options: [calm, angry] } ]              | Field "steps" in collection "routines": when and falls_through are for look: rules           |
      | look: rules, when: [weather]                    | fields: [ { name: mood, label: Mood, type: select, options: [calm, angry] } ]              | Field "steps" in collection "routines": when names "weather", which isn't a field of its items |
      | look: rules, when: [mood]                       | fields: [ { name: mood, label: Mood, type: string } ]                                      | Field "steps" in collection "routines": when names "mood", which isn't a choice (type: select) |
      | look: rules, when: [mood, mood]                 | fields: [ { name: mood, label: Mood, type: select, options: [calm, angry] } ]              | Field "steps" in collection "routines": when names "mood" twice                              |
      | look: rules, when: [mood], falls_through: { mood: [sad] } | fields: [ { name: mood, label: Mood, type: select, options: [calm, angry] } ]    | Field "steps" in collection "routines": falls_through: "sad" isn't an option of "mood"       |
      | look: rules, when: [mood], falls_through: { mood: [calm] } | fields: [ { name: mood, label: Mood, type: select, options: [calm, angry], multiple: true } ] | Field "steps" in collection "routines": falls_through names "mood", which isn't a choice of one (type: select, without multiple) |

  @US2
  Scenario: Too many cases is a configuration error that says how many
    Given the configuration file contains:
      """
      lists:
        ten: [a, b, c, d, e, f, g, h, i, j]
      collections:
        - name: routines
          label: Routines
          folder: routines
          fields:
            - { name: title, label: Villager, type: string, required: true }
            - name: steps
              label: Steps
              type: list
              look: rules
              when: [one, two, three, four]
              fields:
                - { name: one, label: One, type: select, options: ten }
                - { name: two, label: Two, type: select, options: ten }
                - { name: three, label: Three, type: select, options: ten }
                - { name: four, label: Four, type: select, options: ten }
      """
    When the editor opens the CMS
    Then they see the configuration error "Field "steps" in collection "routines": when makes 10000 cases; the most is 1000"

  @US3
  Scenario: bark check notes a rule that never applies
    Given the file "routines/gudrun.json" contains:
      """
      {
        "title": "Gudrun",
        "steps": [
          { "place": "GudrunHome", "activity": "stand" },
          { "weathers": ["snow"], "place": "GudrunShop", "activity": "stand" }
        ]
      }
      """
    Then the check notes include "routines/gudrun.json: Steps 2 never applies: the ones above always come first"

  @US4
  Scenario: Settings keeps the look when the collection and the field change
    When the editor changes the label of "routines" to "Days"
    And the editor renames the field "steps" of "routines" to "day"
    Then the configuration has the text "look: rules"
    And the configuration has the text "when: [phases, weathers]"
    And the configuration has the text "falls_through: { activity: [sit] }"
