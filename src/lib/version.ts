// The version of Bark itself, read from its own package.json at build time, so a
// site's editors can always see which Bark they run (and so can whoever helps them).
// A named import: Vite keeps just this one string, not the whole package.json.
import { version } from '../../package.json';

export const BARK_VERSION: string = version;
export const RELEASE_NOTES = `https://github.com/barkhalla/bark-cms/releases/tag/v${version}`;
