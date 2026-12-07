import { redirect } from '@sveltejs/kit';
import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import { resolve as resolvePath } from '$app/paths';
import { BASE, can, clearSession, githubRepo, readSession } from '#lib/server/auth.ts';
import { ConfigError, fetchRole, GitHubAuthError } from '#lib/server/cms/index.ts';

const PUBLIC = ['/auth/'];

/**
 * Every request passes here first (FR-201, FR-204, FR-207):
 * local mode → admin; GitHub mode → valid session + current role from GitHub.
 */
export const handle: Handle = async ({ event, resolve }) => {
	const repo = githubRepo();
	// Path inside the CMS: "/admin/posts" → "/posts" (feature 004)
	const path = event.url.pathname.slice(BASE.length) || '/';

	if (!repo) {
		event.locals.user = { login: 'local', name: 'Local', role: 'admin', token: null };
		return resolve(event);
	}

	event.locals.user = null;
	if (PUBLIC.some((p) => path.startsWith(p))) return resolve(event);

	const isRead = event.request.method === 'GET' || event.request.method === 'HEAD';
	const next = encodeURIComponent(event.url.pathname + event.url.search);
	const signin = resolvePath('/auth/signin');

	const session = readSession(event.cookies);
	if (!session) {
		// Writes without a session are refused; nothing reaches an action.
		redirect(303, `${signin}?next=${next}${isRead ? '' : '&expired=1'}`);
	}

	// Ask GitHub on every request, so removed access applies immediately.
	let role;
	try {
		role = await fetchRole(repo, session.token);
	} catch (e) {
		if (!(e instanceof GitHubAuthError)) throw e;
		clearSession(event.cookies);
		redirect(303, `${signin}?next=${next}&expired=1`);
	}
	if (!role) {
		clearSession(event.cookies);
		redirect(303, `${signin}?error=no-access`);
	}

	event.locals.user = { login: session.login, name: session.name, role, token: session.token };

	// Actions are blocked here; pages get a styled 403 from settings/+layout.server.ts.
	if (path.startsWith('/settings') && !isRead && !can(role, 'settings')) {
		return new Response("You don't have permission to change the configuration", {
			status: 403,
			headers: { 'Content-Type': 'text/plain; charset=utf-8' }
		});
	}

	return resolve(event);
};

// Constitution IV: configuration problems are shown as readable messages,
// even when a page's load function hits them. Everything else keeps
// SvelteKit's defaults.
export const handleError: HandleServerError = ({ kind, error }) => {
	if (kind !== 'unknown') return;
	if (error instanceof ConfigError) return { message: error.message };
	console.error(error); // our own hook replaces SvelteKit's default logging
};
