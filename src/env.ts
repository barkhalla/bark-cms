import { defineEnvVars } from '@sveltejs/kit/env';

// SvelteKit 3: environment variables are declared here and imported from
// $app/env/private (server-only).
export const variables = defineEnvVars({
	HUGIN_ROOT: {
		description: 'Folder that contains hugin.config.yml and the content',
		schema: (value) => value || 'site'
	}
});
