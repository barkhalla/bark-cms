# 050 · bark init pins the version it ran from

Follow-up to 023. `bark init` added Bark to the site's `package.json` as `github:barkhalla/bark-cms`, with no tag. A site set up with `npx github:barkhalla/bark-cms#v0.4.6 init` then installed whatever `main` was at its next install, and a minor release (0.5) may change the file format.

## Decisions (2026-12-15)

- **init pins the dependency to its own version**: `github:barkhalla/bark-cms#v<version>`, where `<version>` is the `version` in the `package.json` of the Bark that runs init (read next to `bin/init.mjs`, not from the site). The output names the pin: `added bark-cms to devDependencies, pinned to v0.4.6`.
- **From a checkout that isn't a release** (`main`, a branch, `npm link`), init still pins to that `package.json`'s version. The release process keeps it current: the version goes up in the pull request and the tag is made on the merged commit, so the pin names the release that commit becomes. No git lookups, no network.
- **A Bark dependency that is already there is kept as it is**, in `dependencies` or `devDependencies`, pinned or not, and init says so: `kept bark-cms as it is (github:barkhalla/bark-cms#v0.3.0)`. Changing it is an update, and updating is the site's choice (Settings shows **Update available**). When the kept one has no tag, init adds that installs follow `main` and how to pin: `it has no release tag, so installs follow main; pin one with #v0.4.6`.
- The docs show init run from a tag (`npx github:barkhalla/bark-cms#v0.4.6 init`), like the README's install line.

## Requirements

- FR-5001 Without a `bark-cms` dependency, init adds `"bark-cms": "github:barkhalla/bark-cms#v<version>"` to `devDependencies`, `<version>` from Bark's own `package.json`, and prints the tag.
- FR-5002 With a `bark-cms` dependency in `dependencies` or `devDependencies`, init leaves it byte for byte and prints that it kept it, with its value.
- FR-5003 A kept dependency without `#` gets a line saying installs follow `main`, with the tag to pin.

## Tests

`features/cli-init.feature` (@F050: a new site gets the pinned tag; a pinned dependency is kept; an unpinned one is kept with the hint). The scenarios read the expected version from Bark's `package.json`, so a release doesn't break them.
