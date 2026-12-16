import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (value: string | undefined) => value || undefined;

// SvelteKit 3: environment variables are declared here and imported from
// $app/env/private (server-only). See README "Deploying to Netlify".
export const variables = defineEnvVars({
	BARK_ROOT: {
		description: 'Local mode: folder that contains bark.config.yml and the content',
		schema: (value) => value || 'site'
	},
	BARK_LOCAL: {
		description: 'Set to 1 to allow local mode (no sign-in, everyone is admin) in a built server. Only on your own machine.',
		schema: optional
	},
	GITHUB_REPO: {
		description: 'GitHub mode: "owner/name" of the content repository. Unset = the host\'s repository, else local mode',
		schema: optional
	},
	GITHUB_BRANCH: {
		description: 'Branch Bark reads and commits to (main when unset, or the host\'s production branch)',
		schema: optional
	},
	GITHUB_CONTENT_DIR: {
		description: 'Folder inside the repository that holds bark.config.yml ("" = root)',
		schema: (value: string | undefined) => value
	},
	GITHUB_CLIENT_ID: { description: 'GitHub App client ID', schema: optional },
	GITHUB_CLIENT_SECRET: { description: 'GitHub App client secret', schema: optional },
	SESSION_SECRET: {
		description: 'Long random string used to encrypt the session cookie',
		schema: optional
	},
	GITHUB_API_URL: {
		description: 'GitHub REST API base (change only for tests or GitHub Enterprise)',
		schema: (value) => value || 'https://api.github.com'
	},
	BARK_RELEASES_URL: {
		description: 'Where Bark looks for its own latest release, to tell admins about updates. "off" turns the check off',
		schema: (value) => value || 'https://api.github.com/repos/barkhalla/bark-cms/releases/latest'
	},
	GITHUB_WEB_URL: {
		description: 'GitHub web base for sign-in (change only for tests or GitHub Enterprise)',
		schema: (value) => value || 'https://github.com'
	}
});
