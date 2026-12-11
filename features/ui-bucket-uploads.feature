@ui @F025
Feature: Big files go to a bucket, in the browser
  Spec: specs/025-bucket-uploads/spec.md

  Background:
    Given the configuration file contains:
      """
      storage:
        endpoint: http://localhost:4321
        bucket: keenan-music
        public_url: http://localhost:4321/public
        prefix: assets/songs/
      collections:
        - name: music
          label: Music
          files:
            - name: song
              label: Song of the week
              file: content/song.json
              fields:
                - { name: name, label: Title, type: string }
                - { name: audio, label: Audio file, type: file, storage: bucket }
      """
    And the file "content/song.json" contains:
      """
      { "name": "Wisdom" }
      """

  @US2 @js
  Scenario: With JavaScript, the song goes straight to the bucket when it is chosen
    Given the editor opens "/music/song" in the browser
    Then the page may upload to "http://localhost:4321"
    When they attach the song "Blue Dancers.mp3" to "Upload a file"
    Then soon the page shows "Uploaded Blue Dancers.mp3"
    And the bucket has "assets/songs/blue-dancers.mp3"
    When they press "Save"
    Then the file "content/song.json" says "http://localhost:4321/public/assets/songs/blue-dancers.mp3" for "audio"

  @US1
  Scenario: Without JavaScript, the song goes with the page and on to the bucket
    Given the editor opens "/music/song" in the browser
    When they attach the song "Blue Dancers.mp3" to "Upload a file"
    And they press "Save"
    Then the file "content/song.json" says "http://localhost:4321/public/assets/songs/blue-dancers.mp3" for "audio"
    And the bucket has "assets/songs/blue-dancers.mp3"
