import { resolve } from 'node:path';
import { HUGIN_ROOT } from '$app/env/private';
import { ContentStore, GitHubFiles, LocalFiles, SchemaEditor, type Files } from './cms/index.ts';
import { githubRepo } from './auth.ts';

/**
 * Storage for this request: the local folder, or the GitHub repository
 * accessed with the signed-in person's own token.
 */
export function filesFor(locals: App.Locals): Files {
	const repo = githubRepo();
	if (!repo) return new LocalFiles(resolve(HUGIN_ROOT));
	if (!locals.user?.token) throw new Error('Not signed in');
	return new GitHubFiles(repo, locals.user.token);
}

export function getStore(locals: App.Locals): ContentStore {
	return new ContentStore(filesFor(locals));
}

export function getSchemaEditor(locals: App.Locals): SchemaEditor {
	return new SchemaEditor(filesFor(locals));
}
