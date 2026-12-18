@ui @F061
Feature: Rules lists in the browser
  Spec: specs/061-rules-look/spec.md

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
          { "phases": ["dusk"], "place": "StumpW", "activity": "sit" },
          { "phases": ["dusk"], "place": "GudrunFireside", "activity": "stand" },
          { "phases": ["dawn"], "place": "GudrunHome", "activity": "stand" },
          { "phases": ["day"], "place": "GudrunShop", "activity": "stand" },
          { "phases": ["night"], "place": "GudrunHome", "activity": "inside" },
          { "weathers": ["snow"], "place": "GudrunShop", "activity": "stand" }
        ]
      }
      """

  @US1
  Scenario: Without JavaScript every rule shows its conditions, and the last one says it never applies
    Given the editor opens "/routines/gudrun" in the browser
    Then the rules of "Steps" read:
      | 1 rain → inside · GudrunHome    |
      | 2 dusk → sit · StumpW           |
      | 3 dusk → stand · GudrunFireside |
      | 4 dawn → stand · GudrunHome     |
      | 5 day → stand · GudrunShop      |
      | 6 night → inside · GudrunHome   |
      | 7 snow → stand · GudrunShop     |
    And rule 7 of "Steps" says "Never applies: the ones above always come first."
    And the table "What applies when" reads:
      |       | dawn | day | dusk  | night |
      | clear | 4    | 5   | 2 → 3 | 6     |
      | snow  | 4    | 5   | 2 → 3 | 6     |
      | rain  | 1    | 1   | 1     | 1     |

  @US1
  Scenario: Without JavaScript, moving a rule up with its arrow changes what applies
    Given the editor opens "/routines/gudrun" in the browser
    When they move rule 7 of "Steps" up 5 times
    Then the rules of "Steps" read:
      | 1 rain → inside · GudrunHome    |
      | 2 snow → stand · GudrunShop     |
      | 3 dusk → sit · StumpW           |
      | 4 dusk → stand · GudrunFireside |
      | 5 dawn → stand · GudrunHome     |
      | 6 day → stand · GudrunShop      |
      | 7 night → inside · GudrunHome   |
    And no rule of "Steps" has a warning
    And the table "What applies when" reads:
      |       | dawn | day | dusk  | night |
      | clear | 5    | 6   | 3 → 4 | 7     |
      | snow  | 2    | 2   | 2     | 2     |
      | rain  | 1    | 1   | 1     | 1     |

  @US2 @js
  Scenario: With JavaScript the rows and the table follow what is ticked
    Given the editor opens "/routines/gudrun" in the browser
    And the save status says "No unsaved changes"
    When they tick "night" in rule 1 of "Steps"
    Then the rules of "Steps" start with:
      | 1 night rain → inside · GudrunHome |
    And the table "What applies when" reads:
      |       | dawn | day | dusk  | night |
      | clear | 4    | 5   | 2 → 3 | 6     |
      | snow  | 4    | 5   | 2 → 3 | 6     |
      | rain  | 4    | 5   | 2 → 3 | 1     |

  @US2 @js
  Scenario: Pointing at a rule marks the cells where it applies
    Given the editor opens "/routines/gudrun" in the browser
    And the save status says "No unsaved changes"
    When they point at rule 1 of "Steps"
    Then 4 cells of "What applies when" are marked

  @US3
  Scenario: Settings names the lists that use the look
    Given the editor opens "/settings/rules" in the browser
    Then the page shows "Rules lists"
    And the page shows "Experimental"
    And the page shows "Routines · Steps"
    And the page shows "Conditions: Time of day, Weather"

  @US3
  Scenario: Settings lists the page under Experimental
    Given the editor opens "/settings" in the browser
    Then the page shows "Rules lists"
    And the page shows "1 list"

  @US4
  Scenario: A phone fits the rules and the table
    Given the browser is 390 px wide
    And the editor opens "/routines/gudrun" in the browser
    Then the page doesn't scroll sideways
    And the table "What applies when" reads:
      |       | dawn | day | dusk  | night |
      | clear | 4    | 5   | 2 → 3 | 6     |
      | snow  | 4    | 5   | 2 → 3 | 6     |
      | rain  | 1    | 1   | 1     | 1     |
