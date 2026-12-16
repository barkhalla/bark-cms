@cli @F039
Feature: bark build for Vercel and AWS Amplify
  Spec: specs/039-hosts/spec.md
  Bark joins the site's own deploy under its path, in the folder each host
  reads: .vercel/output (Build Output API) or .amplify-hosting (deploy manifest).

  Background:
    Given a project with Bark installed and the example content in "src/content"
    And the project file "dist/index.html" contains "<h1>The site</h1>"
    And the project file "dist/404.html" contains "<h1>Not here</h1>"

  @US1
  Scenario: A static site on Vercel
    When the developer runs "bark build --base /admin" on Vercel
    Then the command succeeds
    And the project has the file ".vercel/output/static/index.html"
    And the project has the folder ".vercel/output/static/admin/_app"
    And the project has the file ".vercel/output/static/admin/version.json"
    And Vercel routes "/admin" and "/admin/…" to Bark's function after its files
    And Vercel serves the site's "/404.html" for missing pages
    And the project's Vercel function runs without any node_modules

  @F053
  Scenario: A Vercel build without GITHUB_REPO carries the repository into the CMS
    Given Vercel builds the project from the GitHub repository "paper/lanterns"
    When the developer runs "bark build --base /admin --content src/content" on Vercel
    Then the command succeeds
    And Bark's Vercel function knows "paper/lanterns" and "src/content"

  @US1
  Scenario: Bark joins a framework's Vercel output, before its catch-all
    Given the project file ".vercel/output/config.json" contains:
      """
      {"version":3,"routes":[{"src":"^/old$","status":308,"headers":{"location":"/new"}},{"handle":"filesystem"},{"src":"/.*","dest":"/fn"}]}
      """
    When the developer runs "bark build --base /admin --adapter vercel"
    And the developer runs "bark build --base /admin --adapter vercel"
    Then the command succeeds
    And the Vercel routes are, in order: "^/old$", "filesystem", "^/admin(?:/.*)?$", "/.*"
    And the project has no file ".vercel/output/static/index.html"

  @US2
  Scenario: A static site on AWS Amplify
    When the developer runs "bark build --base /admin" on Amplify
    Then the command succeeds
    And the project has the file ".amplify-hosting/static/index.html"
    And the project has the folder ".amplify-hosting/static/admin/_app"
    And the Amplify routes are, in order: "/admin/_app/immutable/*", "/admin/*.*", "/admin", "/admin/*", "/*"
    And the Amplify server runs without any node_modules and answers "/admin/"

  @US2
  Scenario: A site that runs its own server on Amplify
    Given the project file ".amplify-hosting/deploy-manifest.json" contains:
      """
      {"version":1,"routes":[{"path":"/*","target":{"kind":"Compute","src":"default"}}],"computeResources":[{"name":"default","runtime":"nodejs22.x","entrypoint":"server.js"}]}
      """
    When the developer runs "bark build --base /admin --adapter amplify"
    Then the command fails with exit code 2
    And it prints "Put the CMS in a second Amplify app"
