@F025
Feature: Big files go to an S3-compatible bucket
  Spec: specs/025-bucket-uploads/spec.md
  Songs and videos are too big for the repository. A file field with
  `storage: bucket` uploads to Cloudflare R2, Amazon S3 or the like; the page
  stores the file's public address. The keys stay on the server.

  Background:
    Given the configuration file contains:
      """
      media: { folder: static/assets, url: /assets }
      storage:
        endpoint: http://localhost:4321
        bucket: keenan-music
        public_url: http://localhost:4321/public
        prefix: assets/songs/
        max_size_mb: 1
      collections:
        - name: music
          label: Music
          files:
            - name: songs
              label: Songs
              file: content/songs.json
              fields:
                - name: songs
                  label: Songs
                  type: list
                  fields:
                    - { name: name, label: Title, type: string }
                    - { name: audio, label: Audio file, type: file, storage: bucket }
      """

  @US1
  Scenario: A song sent with the page goes to the bucket, and the page keeps its address
    When the editor saves the page "songs" of "music" with the file "Blue Dancers (live).mp3" in "songs.n1.audio":
      | songs         | n1           |
      | songs.n1.name | Blue Dancers |
    Then the bucket has "assets/songs/blue-dancers-live.mp3"
    And the file "content/songs.json" has "songs" set to:
      """
      [ { "name": "Blue Dancers", "audio": "http://localhost:4321/public/assets/songs/blue-dancers-live.mp3" } ]
      """
    And nothing was added to "static/assets"

  @US1
  Scenario: A name that is taken in the bucket gets a number
    Given the bucket has a file "assets/songs/wisdom.mp3"
    When the editor saves the page "songs" of "music" with the file "Wisdom.mp3" in "songs.n1.audio":
      | songs         | n1     |
      | songs.n1.name | Wisdom |
    Then the bucket has "assets/songs/wisdom-2.mp3"

  @US2
  Scenario: A one-time upload link works once, for that file
    When the editor asks for an upload link for "Hiperfoco.wav"
    And the browser uploads the file to that link
    Then the bucket has "assets/songs/hiperfoco.wav"
    And the link's public address is "http://localhost:4321/public/assets/songs/hiperfoco.wav"

  @US3
  Scenario: A file larger than the limit is refused with a message
    When the editor saves the page "songs" of "music" with a 2 MB file "long.wav" in "songs.n1.audio":
      | songs         | n1   |
      | songs.n1.name | Long |
    Then the form shows the error "Songs 1 · Audio file is larger than 1 MB"

  @US3
  Scenario: The bucket refusing the file is said, and nothing is saved
    Given the bucket refuses uploads
    When the editor saves the page "songs" of "music" with the file "Wisdom.mp3" in "songs.n1.audio":
      | songs         | n1     |
      | songs.n1.name | Wisdom |
    Then the save fails with an error starting "Songs 1 · Audio file: The bucket refused the upload (403)"
    And the file "content/songs.json" does not exist

  @US4
  Scenario Outline: The bucket's settings are checked when the configuration is read
    Given the configuration file contains:
      """
      storage: <storage>
      collections:
        - name: music
          files:
            - { name: songs, file: content/songs.json, fields: [ { name: audio, type: file, storage: bucket } ] }
      """
    When the editor opens the CMS
    Then they see the configuration error "<message>"

    Examples:
      | storage                                                   | message                                                                                              |
      | { bucket: x, public_url: https://m.example.com }          | storage needs its bucket name, e.g. bucket: my-files                                                 |
      | { bucket: songs, public_url: https://m.example.com }      | storage needs account_id (Cloudflare R2) or endpoint, e.g. endpoint: https://s3.eu-central-1.amazonaws.com |
      | { bucket: songs, account_id: abc, public_url: https://m.example.com } | storage: account_id is the 32-character Cloudflare account ID                            |
      | { bucket: songs, endpoint: https://s3.example.com }       | storage needs the public_url the site serves the files from, e.g. https://media.example.com, or private: true for files the site hands out itself |
