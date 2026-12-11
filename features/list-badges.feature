@F032
Feature: Badges in the entry list
  A yes/no or choice field can show in the list as a small label.
  Spec: specs/032-list-badges/spec.md

  Background:
    Given the configuration file contains:
      """
      collections:
        - name: posts
          label: Artículos
          folder: posts
          fields:
            - { name: title, label: Title, type: string, required: true }
            - { name: date, label: Date, type: date }
            - { name: draft, label: Borrador, type: boolean, badge: { no: Publicado } }
            - { name: review, label: Review, type: select, options: [En revisión, Lista, Publicada], badge: [En revisión] }
            - { name: labels, label: Labels, type: select, options: [Needs fix, Provisional, Ready], multiple: true, badge: true }
      """
    And the file "posts/one.md" contains:
      """
      ---
      title: One
      date: 2026-12-01
      draft: true
      review: En revisión
      ---
      """
    And the file "posts/two.md" contains:
      """
      ---
      title: Two
      date: 2026-11-01
      review: Publicada
      labels: [Provisional, Needs fix]
      ---
      """

  Scenario: A ticked box shows the field's label, an unticked one nothing
    When the editor opens the "posts" collection
    Then the entry "one" shows the badges "Borrador, En revisión"
    And the entry "two" shows the badges "Needs fix, Provisional"

  Scenario: A badge list leaves the other options unmarked
    When the editor opens the "posts" collection
    Then the entry "two" has no badge "Publicada"

  Scenario: Badges are only for yes/no and choice fields
    Given the configuration file contains:
      """
      collections:
        - name: posts
          folder: posts
          fields:
            - { name: title, label: Title, type: string, badge: true }
      """
    When the editor opens the CMS
    Then they see the configuration error "Field "title" in collection "posts": badge is for yes/no and choice fields"

  Scenario: A badge names an option the field doesn't have
    Given the configuration file contains:
      """
      collections:
        - name: posts
          folder: posts
          fields:
            - { name: title, label: Title, type: string }
            - { name: status, label: Status, type: select, options: [Draft, Live], badge: [Archived] }
      """
    When the editor opens the CMS
    Then they see the configuration error "Field "status" in collection "posts": badge names "Archived", which is not one of its options"
