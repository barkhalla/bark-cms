@F023 @cli
Feature: bark init sets Bark up in a project
  Spec: specs/023-bark-init/spec.md

  Background:
    Given a site project with the package file:
      """
      { "name": "portfolio", "scripts": { "build": "astro build" }, "dependencies": { "astro": "^4.0.0" } }
      """
    And the project file "src/i18n/en.json" contains:
      """
      { "HERO": "Hello, I am Kseniia", "ABOUT": "<p>A longer text with markup.</p>", "EXPERIENCE": { "DELOITTE": { "COMPANY": "Deloitte", "TIMELINE": "2026" }, "PM": { "COMPANY": "Payever", "TIMELINE": "2021" } }, "nav.home": "Home" }
      """
    And the project file "src/i18n/de.json" contains:
      """
      { "HERO": "Hallo, ich bin Kseniia", "ABOUT": "<p>Ein längerer Text.</p>", "EXPERIENCE": { "DELOITTE": { "COMPANY": "Deloitte", "TIMELINE": "2026" }, "PM": { "COMPANY": "Payever", "TIMELINE": "2021" } }, "nav.home": "Start" }
      """

  @US1
  Scenario: A file per language becomes one page in two languages, and the content passes the check
    When the developer runs "bark init --yes --no-install --skip-github --repo owner/portfolio --site https://example.com"
    Then the command succeeds
    And it prints "Texts: Site texts (src/i18n/{locale}.json)"
    And it prints "Languages: en, de (en is the one the others are translated from)"
    And it prints "nav.home"
    And the project file "bark.config.yml" still contains "locales: [ en, de ]"
    When the developer runs "bark check --content ."
    Then it prints "✓ 1 collections, 2 entries"

  @US1
  Scenario: Text files that aren't languages become single pages that share their fields
    Given the project file "src/i18n/en.json" contains:
      """
      { "HERO": "Hello" }
      """
    And the project file "src/i18n/de.json" contains:
      """
      { "HERO": "Hallo" }
      """
    And the project file "src/data/home.json" contains:
      """
      { "title": "Home", "intro": "Hi" }
      """
    And the project file "src/data/about.json" contains:
      """
      { "title": "About", "intro": "Me" }
      """
    When the developer runs "bark init --yes --no-install --skip-github --repo owner/portfolio --site https://example.com"
    Then it prints "About (src/data/about.json), Home (src/data/home.json)"
    And the project file "bark.config.yml" still contains "fields: *fields"

  @US1
  Scenario: Bark is added to the build without losing the site's own build
    When the developer runs "bark init --yes --no-install --skip-github --repo owner/portfolio --site https://example.com"
    Then the project file "package.json" still contains "astro build && bark build --base /admin --out dist/admin --content ."
    And the project file "package.json" still contains "bark dev --content ."
    And the project file ".gitignore" still contains ".netlify"

  @F039
  Scenario: A site on Vercel builds into Vercel's output, and the variables go to Vercel
    Given the project file "vercel.json" contains "{}"
    When the developer runs "bark init --yes --no-install --skip-github --repo owner/portfolio --site https://example.com"
    Then the project file "package.json" still contains "astro build && bark build --base /admin --static dist --content ."
    And the project file ".gitignore" still contains ".vercel"
    And it prints "Add these in Vercel → your project → Settings → Environment Variables."

  @F039
  Scenario: A site on Amplify gets the build settings Amplify reads
    When the developer runs "bark init --yes --no-install --skip-github --repo owner/portfolio --site https://example.com --host amplify"
    Then the project file "amplify.yml" still contains "baseDirectory: .amplify-hosting"
    And the project file "amplify.yml" still contains "npm run build"
    And the project file ".gitignore" still contains ".amplify-hosting"

  @F052
  Scenario: A folder of Hugo posts in TOML and JSON gets its fields
    Given the project file "content/posts/first.md" contains:
      """
      +++
      title = "First"
      date = 2026-10-02
      draft = false
      +++
      Hello.
      """
    And the project file "content/posts/second.md" contains:
      """
      {
        "title": "Second",
        "date": "2026-10-03"
      }
      Hi.
      """
    When the developer runs "bark init --yes --no-install --skip-github --repo owner/portfolio --site https://example.com --content content"
    Then the command succeeds
    And it prints "Posts: posts/*.md"
    And the project file "content/bark.config.yml" still contains "name: date, label: Date, type: date"
    And the project file "content/bark.config.yml" still contains "name: draft, label: Draft, type: boolean"
    When the developer runs "bark check --content content"
    Then it prints "✓ 1 collections, 2 entries"

  @US1
  Scenario: A configuration that is already there is kept
    Given the project file "bark.config.yml" contains:
      """
      collections:
        - { name: texts, label: Mine, files: [{ name: en, label: English, file: src/i18n/en.json, fields: [{ name: HERO, label: Hero, type: string }] }] }
      """
    When the developer runs "bark init --yes --no-install --skip-github --repo owner/portfolio --site https://example.com"
    Then it prints "Kept bark.config.yml"
    And the project file "bark.config.yml" still contains "label: Mine"

  @US2
  Scenario: The GitHub App is created from a filled-in form, and only its client id and secret are kept
    When the developer runs "bark init --yes --no-install --repo barkhalla/site --site https://example.com" and creates the GitHub App
    Then the command succeeds
    And GitHub was asked for an app with the callback "https://example.com/admin/auth/callback" and "contents" set to "write"
    And GitHub was asked for an app that other people can sign in with
    And it prints "Iv1.fakeclientid"
    And it prints "fake-client-secret"
    And it prints "SESSION_SECRET"
    And no file in the project contains "fake-client-secret"

  @F050
  Scenario: Bark is pinned to the version that ran init
    When the developer runs "bark init --yes --no-install --skip-github --repo owner/portfolio --site https://example.com"
    Then the command succeeds
    And the project's devDependencies have "bark-cms" at "github:barkhalla/bark-cms#v<version>"
    And it prints "added bark-cms to devDependencies, pinned to v<version>"

  @F050
  Scenario: A pinned Bark that is already there is kept
    Given the project file "package.json" contains:
      """
      { "name": "portfolio", "scripts": { "build": "astro build" }, "dependencies": { "astro": "^4.0.0", "bark-cms": "github:barkhalla/bark-cms#v0.3.0" } }
      """
    When the developer runs "bark init --yes --no-install --skip-github --repo owner/portfolio --site https://example.com"
    Then the command succeeds
    And the project's dependencies have "bark-cms" at "github:barkhalla/bark-cms#v0.3.0"
    And the project's devDependencies have no "bark-cms"
    And it prints "kept bark-cms as it is (github:barkhalla/bark-cms#v0.3.0)"
    And it doesn't print "installs follow main"

  @F050
  Scenario: An unpinned Bark that is already there is kept, and init says how to pin it
    Given the project file "package.json" contains:
      """
      { "name": "portfolio", "scripts": { "build": "astro build" }, "devDependencies": { "bark-cms": "github:barkhalla/bark-cms" } }
      """
    When the developer runs "bark init --yes --no-install --skip-github --repo owner/portfolio --site https://example.com"
    Then the command succeeds
    And the project's devDependencies have "bark-cms" at "github:barkhalla/bark-cms"
    And it prints "kept bark-cms as it is (github:barkhalla/bark-cms)"
    And it prints "it has no release tag, so installs follow main; pin one with #v<version>"
