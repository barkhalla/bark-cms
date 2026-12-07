import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (value: string | undefined) => value || undefined;

// SvelteKit 3: environment variables are declared here and imported from
// $app/env/private (server-only). See README "Deploying to Netlify".
export const variables = defineEnvVars({
	HUGIN_ROOT: {
		description: 'Local mode: folder that contains hugin.config.yml and the content',
		schema: (value) => value || 'site'
	},
	GITHUB_REPO: {
		description: 'GitHub mode: "owner/name" of the content repository. Unset = local mode',
		schema: optional
	},
	GITHUB_BRANCH: {
		description: 'Branch Hugin reads and commits to',
		schema: (value) => value || 'main'
	},
	GITHUB_CONTENT_DIR: {
		description: 'Folder inside the repository that holds hugin.config.yml ("" = root)',
		schema: (value) => (value ?? '').replace(/^\/+|\/+$/g, '')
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
	GITHUB_WEB_URL: {
		description: 'GitHub web base for sign-in (change only for tests or GitHub Enterprise)',
		schema: (value) => value || 'https://github.com'
	}
});
