@F030 @ui
Feature: The first page
  /studio greets the editor, lists what needs doing, and continues where they left off.
  The collections stay at the bottom, under "Everything".

  Background:
    Given the default blog configuration
    And the "posts" collection contains:
      | slug          | title         | date       |
      | hello-hamburg | Hello Hamburg | 2026-11-01 |

  Scenario: A first visit offers to start, with nothing to do
    When the editor opens "/" in the browser
    Then the heading says "Hello"
    And the page has the link "Start with Blog posts"
    And "Blog posts" is under "Everything"
    And there is no "To do" section

  @js
  Scenario: After opening an entry, the first page continues there
    Given the editor has opened "/posts/hello-hamburg" in the browser
    When the editor opens "/" in the browser
    Then the page has the link "Continue: Hello Hamburg"
    And "Hello Hamburg" is under "Your last pages"

  Scenario: Texts missing in a language are under "To do"
    Given the configuration file contains:
      """
      i18n: { locales: [en, de], default: en }
      collections:
        - name: texts
          label: Texts
          files:
            - name: site
              label: Site texts
              file: i18n/{locale}.json
              fields:
                - { name: HERO, label: Hero, type: string }
                - { name: PODCAST, label: Podcast, type: text }
      """
    And the file "i18n/en.json" contains:
      """
      { "HERO": "Hello, I am Kseniia", "PODCAST": "Get to know me in 2 minutes" }
      """
    And the file "i18n/de.json" contains:
      """
      { "HERO": "Hallo, ich bin Kseniia" }
      """
    When the editor opens "/" in the browser
    Then "Site texts: 1 text missing in Deutsch" is under "To do"
    And the "Fill in" link opens "/texts/site?lang=de&missing=1"

  @github
  Scenario: Who saved last, and who is editing what
    Given the GitHub user "ana" named "Ana" has the "write" role
    And the GitHub user "max" named "Max" has the "maintain" role
    And "max" saves "/posts/hello-hamburg" with the title "Moin Hamburg"
    And "max" is editing "/posts/hello-hamburg"
    And "ana" signs in with GitHub
    When the editor opens "/" in the browser
    Then the heading says "Hi, Ana"
    And the page shows "Last saved by Max, just now."
    And "Max is editing Moin Hamburg" is under "To do"
