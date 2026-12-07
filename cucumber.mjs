// Cucumber profiles. Step definitions are TypeScript, loaded through tsx
// (see the NODE_OPTIONS in package.json scripts).
const common = {
	paths: ['features/**/*.feature'],
	import: ['features/support/**/*.ts', 'features/steps/**/*.ts'],
	format: ['progress-bar', 'summary'],
	formatOptions: { snippetInterface: 'async-await' }
};

/** Domain scenarios against a temp folder on disk (local mode). */
export default {
	...common,
	tags: 'not @ui and not @cli and not @github-only',
	worldParameters: { backend: 'local' }
};

/** The SAME domain scenarios against the fake GitHub (hosted mode). */
export const github = {
	...common,
	tags: 'not @ui and not @cli and not @local-only',
	worldParameters: { backend: 'github' }
};

/** Real browser against the built app. */
export const ui = {
	...common,
	tags: '@ui',
	worldParameters: { backend: 'local' }
};

/** The hugin command in temporary projects (real Vite builds, slow). */
export const cli = {
	...common,
	tags: '@cli',
	worldParameters: { backend: 'local' }
};
