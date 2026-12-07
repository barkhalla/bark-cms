// Cucumber profiles. Step definitions are TypeScript, loaded through tsx
// (see the NODE_OPTIONS in package.json scripts).
const common = {
	paths: ['features/**/*.feature'],
	import: ['features/support/**/*.ts', 'features/steps/**/*.ts'],
	format: ['progress-bar', 'summary'],
	formatOptions: { snippetInterface: 'async-await' }
};

export default {
	...common,
	tags: 'not @ui'
};

export const ui = {
	...common,
	tags: '@ui'
};
