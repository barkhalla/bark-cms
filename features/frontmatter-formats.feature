@F052
Feature: Front matter in TOML and JSON
  Hugo sites write front matter in TOML between +++ lines, or as a JSON object at
  the top of the file. Bark reads both and writes each file back in its own format,
  changing only what the editor changed.
  Spec: specs/052-toml-json-frontmatter/spec.md

  Background:
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: Posts
          folder: posts
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: date, label: Date, type: date }
            - { name: starts, label: Starts, type: datetime }
            - { name: summary, label: Summary, type: string }
            - { name: draft, label: Draft, type: boolean }
            - { name: weight, label: Weight, type: number }
            - { name: body, label: Body, type: markdown }
      """

  Scenario: A Hugo entry in TOML opens with its fields
    Given the file "posts/spf13-vim.md" contains:
      """
      +++
      title = "Spf13-vim 3.0 release and new website"
      description = "spf13-vim is a cross platform distribution of vim plugins and resources for Vim."
      tags = [ ".vimrc", "plugins", "spf13-vim", "vim" ]
      date = 2012-04-06
      categories = [
        "Development",
        "VIM"
      ]
      slug = "spf13-vim-3-0-release-and-new-website"
      +++
      Content of the file goes Here
      """
    Then the file "posts/spf13-vim.md" still has "title" set to "Spf13-vim 3.0 release and new website"
    And the file "posts/spf13-vim.md" still has "date" set to "2012-04-06"
    When the editor opens the "posts" collection
    Then they see the entries in this order:
      | Spf13-vim 3.0 release and new website |

  Scenario: A TOML entry saved without changes keeps every byte
    Given the file "posts/hello.md" contains:
      """
      +++
      # The post
      title   =  'Hello'   # a comment
      date = 2026-10-02
      starts = 2026-10-02T09:30:00+02:00
      draft=false
      weight	=	3


      tags = [ "a",  "b" ]

      [params]
        author = "Nico"   # who wrote it
      [[menu.main]]
        name = "Blog"
      +++

      Some *text*.
      """
    When the editor changes "hello" in "posts" to:
      | title  | Hello            |
      | starts | 2026-10-02T09:30 |
    Then the file "posts/hello.md" is byte for byte:
      """
      +++
      # The post
      title   =  'Hello'   # a comment
      date = 2026-10-02
      starts = 2026-10-02T09:30:00+02:00
      draft=false
      weight	=	3


      tags = [ "a",  "b" ]

      [params]
        author = "Nico"   # who wrote it
      [[menu.main]]
        name = "Blog"
      +++

      Some *text*.
      """

  Scenario: Changing a TOML key rewrites only that key
    Given the file "posts/hello.md" contains:
      """
      +++
      # The post
      title   =  'Hello'   # a comment
      date = 2026-10-02
      summary = "Old"
      weight	=	3

      [params]
        author = "Nico"   # who wrote it
      +++
      Some text.
      """
    When the editor changes "hello" in "posts" to:
      | title   | Hello, world |
      | date    | 2026-10-03   |
      | summary |              |
      | draft   | true         |
    Then the file "posts/hello.md" is byte for byte:
      """
      +++
      # The post
      title   =  'Hello, world'   # a comment
      date = 2026-10-03
      weight	=	3
      draft = true

      [params]
        author = "Nico"   # who wrote it
      +++
      Some text.
      """

  Scenario: TOML dates stay dates and quoted dates stay strings
    Given the file "posts/event.md" contains:
      """
      +++
      title = "Event"
      date = "2026-10-02"
      starts = 2026-12-20T19:30:00+01:00
      +++
      """
    When the editor changes "event" in "posts" to:
      | date   | 2026-10-05       |
      | starts | 2026-12-20T20:00 |
    Then the file "posts/event.md" is byte for byte:
      """
      +++
      title = "Event"
      date = "2026-10-05"
      starts = 2026-12-20T20:00:00+01:00
      +++
      """

  Scenario: A new date in a TOML entry is a TOML date
    Given the file "posts/event.md" contains:
      """
      +++
      title = "Event"
      +++
      Text.
      """
    When the editor changes "event" in "posts" to:
      | date | 2026-10-05 |
    Then the file "posts/event.md" has the line "date = 2026-10-05"

  Scenario: A JSON entry saved without changes keeps every byte
    Given the file "posts/hello.md" contains:
      """
      {
          "title" :  "Hello",
        "date": "2026-10-02",
          "tags": ["a",   "b"],
          "params": {"author": "Nico"}
      }

      Some *text*.
      """
    When the editor changes "hello" in "posts" to:
      | title | Hello |
    Then the file "posts/hello.md" is byte for byte:
      """
      {
          "title" :  "Hello",
        "date": "2026-10-02",
          "tags": ["a",   "b"],
          "params": {"author": "Nico"}
      }

      Some *text*.
      """

  Scenario: Changing a JSON key rewrites only that key
    Given the file "posts/hello.md" contains:
      """
      {
          "title" :  "Hello",
          "summary": "Old",
          "tags": ["a",   "b"],
          "params": {"author": "Nico"}
      }
      Some text.
      """
    When the editor changes "hello" in "posts" to:
      | title   | Hello, world |
      | summary |              |
      | weight  | 4            |
    Then the file "posts/hello.md" is byte for byte:
      """
      {
          "title" :  "Hello, world",
          "tags": ["a",   "b"],
          "params": {"author": "Nico"},
          "weight": 4
      }
      Some text.
      """

  Scenario: A new entry takes the format of the collection's entries
    Given the file "posts/one.md" contains:
      """
      +++
      title = "One"
      +++
      """
    And the file "posts/two.md" contains:
      """
      +++
      title = "Two"
      +++
      """
    And the file "posts/three.md" contains:
      """
      ---
      title: Three
      ---
      """
    When the editor creates a "posts" entry with:
      | title | Four       |
      | date  | 2026-10-02 |
      | body  | Hello.     |
    Then the file "posts/four.md" is byte for byte:
      """
      +++
      title = "Four"
      date = 2026-10-02
      draft = false
      +++
      Hello.
      """

  Scenario: A new entry in an empty folder is YAML
    When the editor creates a "posts" entry with:
      | title | First |
    Then the file "posts/first.md" is byte for byte:
      """
      ---
      title: First
      draft: false
      ---
      """

  Scenario: The collection says which format new entries use
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: Posts
          folder: posts
          frontmatter: json
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: weight, label: Weight, type: number }
            - { name: body, label: Body, type: markdown }
      """
    And the file "posts/old.md" contains:
      """
      +++
      title = "Old"
      +++
      """
    When the editor creates a "posts" entry with:
      | title  | New    |
      | weight | 2      |
      | body   | Hello. |
    Then the file "posts/new.md" is byte for byte:
      """
      {
        "title": "New",
        "weight": 2
      }
      Hello.
      """

  Scenario: Decap's format names the front matter too
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: Posts
          folder: posts
          format: toml-frontmatter
          fields:
            - { name: title, label: Title, type: string, required: true }
      """
    When the editor creates a "posts" entry with:
      | title | New |
    Then the file "posts/new.md" is byte for byte:
      """
      +++
      title = "New"
      +++
      """

  Scenario: A front matter format Bark doesn't know is a configuration error
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: Posts
          folder: posts
          frontmatter: xml
          fields:
            - { name: title, label: Title, type: string }
      """
    When the editor opens the CMS
    Then they see the configuration error "Collection "posts": frontmatter must be yaml, toml or json"

  Scenario: Front matter is only for Markdown entries
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: Posts
          folder: posts
          extension: json
          frontmatter: toml
          fields:
            - { name: title, label: Title, type: string }
      """
    When the editor opens the CMS
    Then they see the configuration error "Collection "posts": frontmatter is for Markdown entries, and these are json files"

  Scenario: TOML that isn't closed makes the entry unreadable
    Given the file "posts/broken.md" contains:
      """
      +++
      title = "Broken"
      Text.
      """
    When the editor opens the "posts" collection
    Then the entry "broken" is marked as unreadable

  Scenario: Renaming a field in Settings keeps the entry in TOML
    Given the file "posts/hello.md" contains:
      """
      +++
      title = "Hello"
      summary = "Short"
      +++
      Text.
      """
    When the editor renames the field "summary" of "posts" to "excerpt"
    Then the file "posts/hello.md" is byte for byte:
      """
      +++
      title = "Hello"
      excerpt = "Short"
      +++
      Text.
      """

  Scenario: A missing language file takes the format of the default language's file
    Given the configuration file contains:
      """
      i18n: { locales: [en, de], default: en }
      collections:
        - name: texts
          label: Texts
          files:
            - name: about
              label: About
              file: about/{locale}.md
              fields:
                - { name: title, label: Title, type: string }
                - { name: body, label: Body, type: markdown }
      """
    And the file "about/en.md" contains:
      """
      +++
      title = "About"   # shown in the menu
      +++
      Hello.
      """
    When the editor saves the translated page "about" of "texts" with:
      | en.title | About   |
      | en.body  | Hello.  |
      | de.title | Über    |
      | de.body  | Hallo.  |
    Then the file "about/de.md" is byte for byte:
      """
      +++
      title = "Über"
      +++
      Hallo.
      """
    And the file "about/en.md" is byte for byte:
      """
      +++
      title = "About"   # shown in the menu
      +++
      Hello.
      """
