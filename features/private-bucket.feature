@F038
Feature: A private bucket
  Spec: specs/038-private-bucket/spec.md
  Paid files go to a bucket nobody can read without a link from the site.
  The entry stores the file's key, never a public address.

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
      { "title": "Lo-Fi Chords", "fileKey": "" }
      """

  @US1
  Scenario: A zip sent with the entry goes to the bucket, and the entry keeps its key
    When the editor saves "lo-fi-chords" of "packs" with the file "Lo-Fi Chords.zip" in "fileKey"
    Then the bucket has "packs/lo-fi-chords.zip"
    And the file "content/packs/lo-fi-chords.json" holds:
      """
      {
        "title": "Lo-Fi Chords",
        "fileKey": "packs/lo-fi-chords.zip"
      }
      """

  @US1
  Scenario: An upload link gives the key to store
    When the editor asks for an upload link for "Cloud Pads.zip"
    And the browser uploads the file to that link
    Then the bucket has "packs/cloud-pads.zip"
    And the field gets "packs/cloud-pads.zip"

  @US1
  Scenario: A name that is taken in the bucket gets a number
    Given the bucket has a file "packs/lo-fi-chords.zip"
    When the editor asks for an upload link for "Lo-Fi Chords.zip"
    Then the field gets "packs/lo-fi-chords-2.zip"

  @US2
  Scenario: A private bucket has no public address
    Given the configuration file contains:
      """
      storage: { endpoint: http://localhost:4321, bucket: feely-packs, private: true, public_url: https://files.example.com }
      collections:
        - name: packs
          folder: content/packs
          fields:
            - { name: title, label: Title, type: string }
      """
    When the editor opens the CMS
    Then they see the configuration error "storage: a private bucket has no public_url; remove it, or remove private: true"

  @US2
  Scenario: A bucket is either public with an address, or private
    Given the configuration file contains:
      """
      storage: { endpoint: http://localhost:4321, bucket: feely-packs }
      collections:
        - name: packs
          folder: content/packs
          fields:
            - { name: title, label: Title, type: string }
      """
    When the editor opens the CMS
    Then they see the configuration error "storage needs the public_url the site serves the files from, e.g. https://media.example.com, or private: true for files the site hands out itself"
