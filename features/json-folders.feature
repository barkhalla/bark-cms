@F037
Feature: Folders of JSON and YAML entries
  Spec: specs/037-json-folders/spec.md

  Background:
    Given the configuration file contains:
      """
      media: { folder: public/media, url: /media }
      collections:
        - name: packs
          label: Packs
          folder: content/packs
          extension: json
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: price, label: Price, type: number, default: 10 }
            - { name: cover, label: Cover, type: image }
            - { name: notes, label: Notes, type: markdown }
            - { name: details, label: Details, type: markdown }
        - name: bundles
          label: Bundles
          folder: content/bundles
          format: json
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: packs, label: Packs, type: reference, collection: packs, multiple: true }
        - name: notes
          label: Notes
          folder: content/notes
          extension: yml
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: done, label: Done, type: boolean }
      """
    And the file "content/packs/lo-fi-chords.json" contains:
      """
      {
        "title": "Lo-Fi Chords",
        "fileKey": "packs/lo-fi.zip",
        "price": 10,
        "cover": "/media/lofi.png"
      }
      """
    And the file "content/packs/cloud-pads.json" contains:
      """
      {
        "title": "Cloud Pads",
        "price": 0
      }
      """
    And the file "public/media/lofi.png" contains:
      """
      png
      """

  @US1
  Scenario: The entries are the JSON files of the folder
    Given the file "content/packs/readme.md" contains:
      """
      ---
      title: Not a pack
      ---
      """
    When the editor opens the "packs" collection
    Then they see the entries in this order:
      | Cloud Pads   |
      | Lo-Fi Chords |

  @US1
  Scenario: Changing an entry keeps the file's order and unknown keys
    When the editor changes "lo-fi-chords" in "packs" to:
      | title | Lo-Fi Chords Vol. 1 |
      | price | 12                  |
    Then the file "content/packs/lo-fi-chords.json" holds:
      """
      {
        "title": "Lo-Fi Chords Vol. 1",
        "fileKey": "packs/lo-fi.zip",
        "price": 12,
        "cover": "/media/lofi.png"
      }
      """

  @US1
  Scenario: A new entry is a JSON file, and a taken slug gets -2
    When the editor creates a "packs" entry with:
      | title   | Cloud Pads  |
      | price   | 5           |
      | notes   | **Warm**    |
      | details | Two layers. |
    Then the entry is saved as "cloud-pads-2"
    And the file "content/packs/cloud-pads-2.json" holds:
      """
      {
        "title": "Cloud Pads",
        "price": 5,
        "notes": "**Warm**",
        "details": "Two layers."
      }
      """

  @US1
  Scenario: Deleting an entry removes its JSON file
    When the editor deletes "cloud-pads" from "packs" and confirms
    Then the file "content/packs/cloud-pads.json" does not exist

  @US1
  Scenario: Saving without changes leaves the file as it was
    When the editor changes "cloud-pads" in "packs" to:
      | price | 0 |
    Then the file "content/packs/cloud-pads.json" holds:
      """
      {
        "title": "Cloud Pads",
        "price": 0
      }
      """

  @US2
  Scenario: Sveltia's format is read as the extension, and references offer JSON entries
    Then the "bundles" field "packs" offers the entries "Cloud Pads, Lo-Fi Chords"
    When the editor creates a "bundles" entry with:
      | title | Producer Bundle          |
      | packs | lo-fi-chords, cloud-pads |
    Then the file "content/bundles/producer-bundle.json" exists

  @US2
  Scenario: An extension Bark doesn't read is a configuration error
    Given the configuration file contains:
      """
      collections:
        - name: packs
          folder: content/packs
          extension: toml
          fields:
            - { name: title, label: Title, type: string }
      """
    When the editor opens the CMS
    Then they see the configuration error "Collection "packs": the extension must be md, json, yml or yaml"

  @US2
  Scenario: The check reports a reference to a JSON entry that doesn't exist
    Given the file "content/bundles/all.json" contains:
      """
      { "title": "All", "packs": ["lo-fi-chords", "hard-piano"] }
      """
    When the content is checked
    Then the check reports 'content/bundles/all.json: Packs "hard-piano" is not one of the Packs entries'

  @US3
  Scenario: A folder of YAML entries
    When the editor creates a "notes" entry with:
      | title | Call the mastering studio |
      | done  | true                      |
    Then the file "content/notes/call-the-mastering-studio.yml" holds:
      """
      title: Call the mastering studio
      done: true

      """

  @US4
  Scenario: The check reads JSON entries
    Given the file "content/packs/broken.json" contains:
      """
      { "title":
      """
    And the file "content/packs/untitled.json" contains:
      """
      { "price": 3 }
      """
    When the content is checked
    Then the check reports 'content/packs/untitled.json: Title is required'
    And the check has 2 problems

  @US4
  Scenario: The Media page names the JSON entries that use a file
    When the editor lists the media
    Then the media list is:
      | file     | url             | used by            |
      | lofi.png | /media/lofi.png | packs/lo-fi-chords |

  @US4
  Scenario: Renaming a key in Settings rewrites the JSON entries
    When the editor renames the field "price" of "packs" to "cost"
    Then the file "content/packs/cloud-pads.json" holds:
      """
      {
        "title": "Cloud Pads",
        "cost": 0
      }
      """
