@F048
Feature: Bark's website
  Spec: specs/048-website/spec.md

  Scenario: Installs from GitHub don't download the website
    When the repository is packed the way GitHub serves it to installs
    Then the archive has no "website/" folder
    And the archive has everything package.json lists in "files"

  Scenario: The version label is the latest release on GitHub
    Given GitHub's latest release is "v0.4.6", published "2026-12-15T18:02:11Z"
    When the website reads the latest release, with "0.4.5" in package.json
    Then the label is "v0.4.6"
    And the release date is "15 December 2026"
    And the release link ends with "/releases/tag/v0.4.6"

  Scenario Outline: Without an answer from GitHub, the label comes from package.json
    Given GitHub answers the latest release with <answer>
    When the website reads the latest release, with "0.4.6" in package.json
    Then the label is "v0.4.6"
    And there is no release date

    Examples:
      | answer          |
      | an error 403    |
      | no connection   |
      | a missing tag   |
      | the tag "draft" |

  Scenario Outline: The browser only ever shows a newer release
    Given the page was built with "<built>"
    When the browser hears that the latest release is "<heard>"
    Then the label is "<shown>"

    Examples:
      | built  | heard   | shown   |
      | v0.4.6 | v0.4.7  | v0.4.7  |
      | v0.4.6 | v0.5.0  | v0.5.0  |
      | v0.4.6 | v0.4.5  | v0.4.6  |
      | v0.4.6 | v0.4.6  | v0.4.6  |
      | v0.4.9 | v0.4.10 | v0.4.10 |
      | v0.4.6 | nonsense | v0.4.6 |
