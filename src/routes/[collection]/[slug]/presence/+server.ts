import { error, json } from '@sveltejs/kit';
import { isSafeSlug } from '#lib/server/cms/index.ts';
import { leave, touch } from '#lib/server/presence.ts';
import { getStore, presenceBucket } from '#lib/server/store.ts';
import type { RequestHandler } from './$types';

/**
 * Feature 018 (FR-1804): an open editor renews its record here every 30 s,
 * and sends `leave=1` when the page closes. Answers who else is editing.
 */
export const POST: RequestHandler = async ({ params, request, locals }) => {
	const me = locals.user;
	if (!me?.token) return json({ editing: [] }); // local mode: one person
	if (!isSafeSlug(params.slug) || !(await getStore(locals).collection(params.collection))) error(404, 'Not found');

	const form = await request.formData().catch(() => new FormData());
	if (form.get('leave') === '1') {
		await leave(params.collection, params.slug, me.login, presenceBucket(locals));
		return json({ editing: [] });
	}
	const editing = await touch(params.collection, params.slug, { login: me.login, name: me.name, avatar: me.avatar }, presenceBucket(locals));
	return json({ editing });
};
