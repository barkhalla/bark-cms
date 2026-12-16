@ui @F058
Feature: Bark's own screens, accessible
  Spec: specs/058-own-accessibility/spec.md
  The fixes from the accessibility audit of Dec 16: titles, keyboard, names, contrast, live regions.

  Background:
    Given the configuration file contains:
      """
      media: { folder: public/media, url: /media }
      lists:
        platforms: [ Steam, itch.io ]
      collections:
        - name: posts
          label: Posts
          folder: posts
          fields:
            - { name: title, label: Title, type: string, required: true, max_length: 20, hard_limit: true }
            - { name: cover, label: Cover, type: image }
            - { name: links, label: Links, type: list, fields: [ { name: url, label: Address, type: string } ] }
            - { name: body, label: Body, type: markdown }
        - name: games
          label: Games
          folder: games
          fields:
            - { name: title, label: Title, type: string }
      """
    And the media folder has the image "harbor.webp"
    And the media folder has the image "pier.webp"
    And the file "posts/hello.md" contains:
      """
      ---
      title: Hello
      cover: /media/harbor.webp
      ---
      The first post.
      """

  @US1
  Scenario Outline: Every page has its own title
    Given the editor opens "<path>" in the browser
    Then the page title is "<title>"

    Examples:
      | path                  | title                        |
      | /                     | Bark                         |
      | /posts                | Posts – Bark                 |
      | /posts/hello          | Hello – Posts – Bark         |
      | /posts/new            | New entry – Posts – Bark     |
      | /media                | Media – Bark                 |
      | /settings             | Settings – Bark              |
      | /settings/appearance  | Appearance – Settings – Bark |
      | /settings/collections/posts | Posts – Collections – Settings – Bark |

  @US1 @js
  Scenario: The title follows a move inside the app
    Given the editor opens "/posts" in the browser
    When they follow the link "Hello"
    Then the page title is "Hello – Posts – Bark"

  @US1
  Scenario: Skip to content comes first
    Given the editor opens "/posts/hello" in the browser
    Then the first link on the page is "Skip to content", to the main content

  @US1
  Scenario: Headings start at level 1 and don't skip a level
    Given the editor opens "/settings/lists" in the browser
    Then the headings are:
      | level | text          |
      | 1     | Shared lists  |
      | 2     | platforms     |
      | 2     | Add a list    |

  @US1
  Scenario: The list in Panes has a level-1 heading
    Given the layout is set to "panes"
    And the browser is 1440 px wide
    When the editor opens "/posts" in the browser
    Then the page has one level-1 heading, "Posts"

  @US1
  Scenario: The phone's top bar is a landmark
    Given the browser is 390 px wide
    When the editor opens "/posts" in the browser
    Then the top bar is a header landmark

  @US2 @js
  Scenario: The phone menu takes the focus, and gives it back
    Given the browser is 390 px wide
    And the editor opens "/posts" in the browser
    When they press "Menu"
    Then the focus is on the button "Close the menu"
    And the page behind the menu can't be reached
    When they press Escape
    Then the focus is on the button "Menu"
    And the page behind the menu can be reached
    When they press "Menu"
    And they press "Close the menu"
    Then the focus is on the button "Menu"

  @US2 @js
  Scenario: Cancelling a removal returns to the link that opened it
    Given the editor opens "/media" in the browser
    And the page has finished loading
    When they follow the link "Remove pier.webp…"
    Then a dialog is open
    When they press Escape
    Then the focus is on the link "Remove pier.webp…"
    When they follow the link "Remove pier.webp…"
    Then a dialog is open
    When they follow the link "Cancel"
    Then the focus is on the link "Remove pier.webp…"

  @US2 @US3 @js
  Scenario: The file menu is named by what it shows and moves with the arrow keys
    Given the editor opens "/posts/hello" in the browser
    And the save status says "No unsaved changes"
    Then there is a button "Replace… Cover"
    When they press "Replace… Cover"
    Then the focus is on the menu item "Upload from this device…"
    And the focused element has a visible outline
    When they press the key "End"
    Then the focus is on the menu item "Remove"
    When they press the key "Home"
    And they press the key "ArrowDown"
    Then the focus is on the menu item "Choose from Media…"
    When they press the key "Tab"
    Then the file menu is closed

  @US3 @US5 @js
  Scenario: The media picker is a list of buttons, and says how many files it shows
    Given the editor opens "/posts/hello" in the browser
    And the save status says "No unsaved changes"
    When they press "Replace… Cover"
    And they press the menu item "Choose from Media…"
    Then the picker has no listbox
    When they press the file "pier.webp"
    Then the file "pier.webp" is pressed
    When they type "pie" in the picker's search
    Then the status says "1 file"

  @US5 @js
  Scenario: The sidebar filter says how many collections it shows
    Given the editor opens "/posts" in the browser
    And the page has finished loading
    When they type "gam" in "Find a collection"
    Then the status says "1 collection"
    When they type "zzz" in "Find a collection"
    Then the status says "No collection matches “zzz”."

  @US2 @US3 @js
  Scenario: The formatting toolbar is one Tab stop, and its names say what it shows
    Given the editor opens "/posts/hello" in the browser
    And the save status says "No unsaved changes"
    Then the toolbar has the buttons "Bold, Italic, Link, H2 Heading, H3 Subheading, Quote, Bulleted list, Numbered list, [1] Source, Markdown"
    And only "Bold" in the toolbar can be reached with Tab
    When they focus "Bold" in the toolbar and press the key "ArrowRight"
    Then the focus is on the toolbar button "Italic"
    When they press the key "End"
    Then the focus is on the toolbar button "Markdown"

  @US3
  Scenario: Repeated buttons say their field
    Given the editor opens "/posts/hello" in the browser
    Then there is a button "+ Add item (Links)"
    When the editor opens "/settings/collections/posts?open=title" in the browser
    Then there is a button "Save (Title)"
    And there is a button "↑ Move up (Title)"
    And there is a link "Remove field… (Title)"
    And the row of "title" reads "Title, Key: title, Type: Short text, Required: Yes"

  @US4
  Scenario Outline: Fields have a border you can see, in every look
    Given the look is set to "<theme>" and "<appearance>"
    When the editor opens "/posts/hello" in the browser
    Then the border of "Title" has a contrast of at least 3 with the page
    And the placeholder of the sidebar filter has a contrast of at least 4.5 with its field

    Examples:
      | theme   | appearance |
      | classic | light      |
      | classic | dark       |
      | soft    | light      |
      | soft    | dark       |

  @US4
  Scenario: Reduced motion stops the loops
    Given the computer asks for reduced motion
    When the editor opens "/posts/hello" in the browser
    Then a spinner doesn't move

  @US5 @js
  Scenario: The save status is one live region whose text changes
    Given the editor opens "/posts/hello" in the browser
    And the save status says "No unsaved changes"
    When they remember the save status
    And they fill in "Title" with "A title that is far too long"
    Then the save status is still the same element, a polite status
    When they press "Save" without waiting
    Then the save status is still the same element, a polite status
