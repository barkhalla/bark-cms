@ui @F038
Feature: A private bucket, in the browser
  Spec: specs/038-private-bucket/spec.md

  Background:
    Given the configuration file contains:
      """
      storage:
        endpoint: http://localhost:4321
        bucket: feely-packs
        private: true
        prefix: packs/
      collections:
        - name: packs
          label: Packs
          folder: content/packs
          extension: json
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: fileKey, label: Download, type: file, storage: bucket, accept: .zip }
      """
    And the file "content/packs/lo-fi-chords.json" contains:
      """
      { "title": "Lo-Fi Chords", "fileKey": "packs/old-chords.zip" }
      """

  @US3 @js
  Scenario: The field shows the file's name, and nothing is loaded from the bucket
    Given the editor opens "/packs/lo-fi-chords" in the browser
    Then soon the page shows "old-chords.zip"
    And the page may upload to "http://localhost:4321"
    And the page shows no images or media from "http://localhost:4321"

  @US3 @js
  Scenario: With JavaScript, the zip goes straight to the bucket and the entry stores its key
    Given the editor opens "/packs/lo-fi-chords" in the browser
    When they attach the zip "Lo-Fi Chords.zip" to "Upload a file"
    Then soon the page shows "Uploaded Lo-Fi Chords.zip"
    And the bucket has "packs/lo-fi-chords.zip"
    When they press "Save"
    Then the file "content/packs/lo-fi-chords.json" says "packs/lo-fi-chords.zip" for "fileKey"
