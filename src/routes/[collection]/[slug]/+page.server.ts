import { error, fail, redirect } from '@sveltejs/kit';
import { ENTRY_CONFLICT, formToUploads, formToValues, isDeleteConfirmed, structureOp } from '#lib/server/cms/index.ts';
import { toValues } from '#lib/structures.ts';
import { getStore, lastChange, mediaInfo } from '#lib/server/store.ts';
import { editing, leave, PRESENCE_RENEW_MS, touch } from '#lib/server/presence.ts';
import type { Actions, PageServerLoad } from './$types';
import { resolve } from '$app/paths';

export const load: PageServerLoad = async ({ params, url, locals }) => {
	const store = getStore(locals);
	const collection = await store.collection(params.collection);
	if (!collection) error(404, 'Collection not found');

	// Feature 022: a single page opens straight in the editor
	if (collection.kind === 'files') {
		let entry;
		try {
			entry = await store.getPage(collection.name, params.slug);
		} catch (e) {
			error(422, `This file can't be read: ${(e as Error).message}`);
		}
		if (!entry) error(404, 'Page not found');
		const page = await store.pageWithChoices(entry.page);
		return {
			collection: { name: collection.name, label: collection.label, folder: '' },
			fields: page.fields,
			page: { name: page.name, label: page.label, file: page.file, exists: entry.sha !== null },
			presence: await presence(locals, collection.name, page.name, url.searchParams.has('edit')),
			media: await mediaInfo(store),
			entry: { slug: page.name, title: page.label, sha: entry.sha ?? '' },
			values: toValues(page.fields, entry.data, entry.body),
			saved: url.searchParams.has('saved')
		};
	}

	let entry;
	try {
		entry = await store.get(collection.name, params.slug); // null for unsafe slugs too (FR-011)
	} catch (e) {
		error(422, `This file can't be read: ${(e as Error).message}`);
	}
	if (!entry) error(404, 'Entry not found');

	// Feature 019: reference fields list the entries they can point to
	const withChoices = await store.withChoices(collection);
	return {
		collection: { name: collection.name, label: collection.label, folder: collection.folder },
		fields: withChoices.fields,
		page: null,
		presence: await presence(locals, collection.name, entry.slug, url.searchParams.has('edit')),
		media: await mediaInfo(store),
		entry: { slug: entry.slug, title: entry.title, sha: entry.sha },
		// Turn the file back into form values
		values: toValues(collection.fields, entry.data, entry.body),
		saved: url.searchParams.has('saved')
	};
};

export const actions: Actions = {
	save: async ({ params, request, locals }) => {
		const store = getStore(locals);
		const collection = await store.collection(params.collection);
		if (!collection) error(404, 'Collection not found');

		const found = collection.kind === 'files' ? await store.page(collection.name, params.slug) : null;
		if (collection.kind === 'files' && !found) error(404, 'Page not found');
		const fields = found ? (await store.pageWithChoices(found.page)).fields : collection.fields;

		const form = await request.formData();
		// Feature 022 (FR-2205): an add, move or remove button, without JavaScript
		const op = structureOp(fields, form);
		if (op) return { values: op.values, open: op.open, errors: {}, pending: true };

		const values = formToValues({ fields }, form);
		// FR-206: the version this form was loaded with
		const sha = typeof form.get('sha') === 'string' ? String(form.get('sha')) : undefined;
		const uploads = formToUploads({ fields }, form);
		const result = found
			? await store.savePage(collection.name, params.slug, values, sha, uploads)
			: await store.update(collection.name, params.slug, values, sha, uploads);
		if (!result.ok && result.errors._ === ENTRY_CONFLICT) {
			// FR-1801: say who, keep what was typed, and link to their version
			const { _, ...errors } = result.errors;
			const by = await lastChange(locals, found ? found.page.file : `${collection.folder}/${params.slug}.md`);
			const conflict: Conflict | null = by ? { name: by.name, avatar: by.avatar, ago: ago(by.date) } : null;
			return fail(409, { values, errors, conflict });
		}
		if (!result.ok) return fail(400, { values, errors: result.errors });

		redirect(303, resolve('/[collection]/[slug]?saved=1', { collection: collection.name, slug: params.slug }));
	},

	delete: async ({ params, request, locals }) => {
		// Feature 022: a single page can't be deleted from the editor
		if ((await getStore(locals).collection(params.collection))?.kind === 'files') error(405, 'A single page can’t be deleted');
		if (!isDeleteConfirmed(await request.formData())) {
			return fail(400, { deleteError: 'Tick the box to confirm the deletion.' });
		}
		if (!(await getStore(locals).remove(params.collection, params.slug))) {
			error(404, 'Entry not found');
		}
		if (locals.user?.token) await leave(params.collection, params.slug, locals.user.login);
		redirect(303, `${resolve('/[collection]', { collection: params.collection })}?deleted=${encodeURIComponent(params.slug)}`);
	}
};

/** Feature 018: who saved in between, for a refused save */
interface Conflict {
	name: string;
	avatar: string | null;
	ago: string;
}

/**
 * Feature 018. Only in GitHub mode, where several people can sign in. Opening
 * an entry someone else is editing opens it read-only (FR-1803), unless you
 * chose "Edit anyway" (?edit) or are already editing it (after a save, say).
 * Reading does not count as editing.
 */
async function presence(locals: App.Locals, collection: string, slug: string, editAnyway: boolean) {
	const me = locals.user;
	if (!me?.token) return null;
	const everyone = await editing(collection, slug, '');
	const others = everyone.filter((e) => e.login !== me.login);
	const mine = everyone.length > others.length;
	const readOnly = others.length > 0 && !editAnyway && !mine;
	if (!readOnly) await touch(collection, slug, { login: me.login, name: me.name, avatar: me.avatar });
	return { editing: others, readOnly, renewMs: PRESENCE_RENEW_MS };
}

/** "2 minutes ago", for the conflict message */
function ago(date: string) {
	const s = Math.max(0, Math.round((Date.now() - Date.parse(date)) / 1000));
	if (Number.isNaN(s)) return '';
	if (s < 60) return 'just now';
	const unit = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'} ago`;
	if (s < 3600) return unit(Math.floor(s / 60), 'minute');
	if (s < 86400) return unit(Math.floor(s / 3600), 'hour');
	return unit(Math.floor(s / 86400), 'day');
}
