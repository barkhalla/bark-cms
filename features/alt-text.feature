@F057
Feature: Alternative text for images, and accessibility notes in bark check
  Spec: specs/057-alt-text/spec.md
  An image field can ask for the text that describes its picture; bark check notes what makes the site harder to use.

  Background:
    Given the configuration file contains:
      """
      media:
        folder: public/media
        url: /media

      collections:
        - name: posts
          label: Posts
          folder: posts
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: cover, label: Picture, type: image, alt: true, preview: true }
            - { name: hero, label: Hero, type: image, alt: required }
            - { name: body, label: Text, type: markdown }
      """
    And the media folder has the image "harbor.webp"
    And the file "posts/hello.md" contains:
      """
      ---
      title: Hello
      cover: /media/harbor.webp
      ---
      The first post.
      """

  @US1
  Scenario: The text is saved with its picture
    When the editor changes "hello" in "posts" to:
      | cover__alt | Container cranes at the port of Hamburg at dusk |
    Then the file "posts/hello.md" has "cover" set to the object:
      """
      { "src": "/media/harbor.webp", "alt": "Container cranes at the port of Hamburg at dusk" }
      """

  @US1
  Scenario: A decorative picture stores an empty text on purpose
    When the editor changes "hello" in "posts" to:
      | cover__alt        | something |
      | cover__decorative | on        |
    Then the file "posts/hello.md" has "cover" set to the object:
      """
      { "src": "/media/harbor.webp", "alt": "" }
      """

  @US1
  Scenario: A picture without a text yet keeps only its path
    When the editor changes "hello" in "posts" to:
      | title | Hello again |
    Then the file "posts/hello.md" has "cover" set to the object:
      """
      { "src": "/media/harbor.webp" }
      """

  @US1
  Scenario: A new picture keeps the text written
    When the editor creates a "posts" entry "Harbor" uploading "Harbor at dusk.png" as "cover" described as "Cranes at dusk"
    Then the file "posts/harbor.md" has "cover" set to the object:
      """
      { "src": "/media/harbor-at-dusk.png", "alt": "Cranes at dusk" }
      """

  @US2
  Scenario: A required text refuses a picture that has none
    When the editor changes "hello" in "posts" to:
      | hero | /media/harbor.webp |
    Then the form shows the error "Hero: describe the picture, or mark it as decorative."
    When the editor changes "hello" in "posts" to:
      | hero              | /media/harbor.webp |
      | hero__decorative  | on                 |
    Then the file "posts/hello.md" has "hero" set to the object:
      """
      { "src": "/media/harbor.webp", "alt": "" }
      """

  @US1
  Scenario: Pictures stored with their text are still found by the media list and the entry list
    Given the media folder has the image "pier.webp"
    And the file "posts/described.md" contains:
      """
      ---
      title: Described
      cover:
        src: /media/pier.webp
        alt: A wooden pier
      ---
      """
    When the editor lists the media
    Then the media list is:
      | file        | url                | used by         |
      | harbor.webp | /media/harbor.webp | posts/hello     |
      | pier.webp   | /media/pier.webp   | posts/described |
    And the entry list of "posts" shows the picture "/media/pier.webp" for "described"

  @US1
  Scenario Outline: alt that can't work is a configuration error
    Given the configuration file contains:
      """
      media:
        folder: public/media
        url: /media
      collections:
        - name: posts
          label: Posts
          folder: posts
          fields:
            - { name: cover, label: Picture, type: <type>, alt: <alt> }
      """
    When the editor opens the CMS
    Then they see the configuration error "<error>"

    Examples:
      | type   | alt    | error                                                                  |
      | string | true   | Field "cover" in collection "posts": alt is for image fields            |
      | image  | always | Field "cover" in collection "posts": alt is true, false or required     |

  @US3
  Scenario: Settings asks for the text, or requires it
    When the editor sets "Alternative text" to "required" for "cover" in "posts"
    Then the configuration file still contains "{ name: cover, label: Picture, type: image, alt: required, preview: true }"
    When the editor sets "Alternative text" to "no" for "cover" in "posts"
    Then the configuration file still contains "{ name: cover, label: Picture, type: image, preview: true }"

  @US4
  Scenario: bark check notes what makes the site harder to use, and still passes
    Given the file "posts/notes.md" contains:
      """
      ---
      title: Notes
      cover: /media/harbor.webp
      ---
      ## Where we played

      #### Lisbon

      ![](/media/harbor.webp)

      <img src="/media/harbor.webp">

      Tickets are [here](https://example.com/tickets), or [https://example.com](https://example.com).

      ```
      # not a heading inside code
      ```

      # A second title
      """
    When the content is checked
    Then the check has 0 problems
    And the check notes include "posts/notes.md: Picture has no alternative text"
    And the check notes include "posts/notes.md: Text: a level-4 heading after level 2 (line 3)"
    And the check notes include "posts/notes.md: Text: an image without alternative text (line 5)"
    And the check notes include "posts/notes.md: Text: an image without alternative text (line 7)"
    And the check notes include "posts/notes.md: Text: the link “here” doesn't say where it goes (line 9)"
    And the check notes include "posts/notes.md: Text: the link “https://example.com” doesn't say where it goes (line 9)"
    And the check notes include "posts/notes.md: Text: a level-1 heading inside the text; the page title is already one (line 15)"
    And the check notes don't include "not a heading"

  @US4
  Scenario: Strict turns the notes into errors
    Given the file "posts/notes.md" contains:
      """
      ---
      title: Notes
      ---
      Tickets are [hier](https://example.com/tickets).
      """
    When the content is checked strictly
    Then the check reports 'posts/notes.md: Text: the link “hier” doesn't say where it goes (line 1)'

  @US4
  Scenario: The configuration can make them errors too
    Given the configuration file also has:
      """
      check:
        accessibility: error
      """
    And the file "posts/notes.md" contains:
      """
      ---
      title: Notes
      ---
      ![](/media/harbor.webp)
      """
    When the content is checked
    Then the check reports 'posts/notes.md: Text: an image without alternative text (line 1)'
