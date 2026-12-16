@ui @F057
Feature: Alternative text in the browser
  Spec: specs/057-alt-text/spec.md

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
            - { name: cover, label: Picture, type: image, alt: true }
            - { name: hero, label: Hero, type: image, alt: required }
            - { name: body, label: Text, type: markdown }
      """
    And the media folder has the image "harbor.webp"
    And the file "posts/hello.md" contains:
      """
      ---
      title: Hello
      cover:
        src: /media/harbor.webp
        alt: Cranes at dusk
      hero: /media/harbor.webp
      ---
      The first post.
      """

  @US1
  Scenario: The text has its own box under the picture, and describes the miniature
    Given the editor opens "/posts/hello" in the browser
    Then the alternative text of "Picture" says "Cranes at dusk"
    And the miniature of "Picture" is described as "Cranes at dusk"
    And the alternative text of "Picture" has the hint "For people who can’t see it: what the picture shows, in a sentence."

  @US1 @js
  Scenario: Decorative turns the box off, and saves an empty text
    Given the editor opens "/posts/hello" in the browser
    And the save status says "No unsaved changes"
    When they tick "Decorative" for "Picture"
    Then the alternative text of "Picture" is switched off
    When they fill in the alternative text of "Hero" with "The harbour from the water"
    And they press "Save" without waiting
    Then the save status says "Saved just now"
    And the file "posts/hello.md" has "cover" set to the object:
      """
      { "src": "/media/harbor.webp", "alt": "" }
      """
    And the file "posts/hello.md" has "hero" set to the object:
      """
      { "src": "/media/harbor.webp", "alt": "The harbour from the water" }
      """

  @US2
  Scenario: Without JavaScript, a required text missing is listed in the problems box
    Given the editor opens "/posts/hello" in the browser
    When they save
    Then the problems box lists "Hero: describe the picture, or mark it as decorative."
    And the file "posts/hello.md" still has "hero" set to "/media/harbor.webp"
