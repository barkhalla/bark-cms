import { error, fail, redirect } from '@sveltejs/kit';
import { formToUploads, formToValues, isDeleteConfirmed, type FieldValues } from '#lib/server/cms/index.ts';
import { getStore, mediaInfo } from '#lib/server/store.ts';
import type { Actions, PageServerLoad } from './$types';
import { resolve } from '$app/paths';

export const load: PageServerLoad = async ({ params, url, locals }) => {
	const store = getStore(locals);
	const collection = await store.collection(params.collection);
	if (!collection) error(404, 'Collection not found');

	let entry;
	try {
		entry = await store.get(collection.name, params.slug); // null for unsafe slugs too (FR-011)
	} catch (e) {
		error(422, `This file can't be read: ${(e as Error).message}`);
	}
	if (!entry) error(404, 'Entry not found');

	// Turn the file back into form values
	const values: FieldValues = {};
	for (const field of collection.fields) {
		const raw = field.type === 'markdown' ? entry.body : entry.data[field.name];
		values[field.name] =
			field.type === 'boolean'
				? raw === true
				: field.type === 'select' && field.multiple
					? (Array.isArray(raw) ? raw : raw == null ? [] : [raw]).map(String)
					: raw == null
						? ''
						: String(raw);
	}

	return {
		collection,
		media: await mediaInfo(store),
		entry: { slug: entry.slug, title: entry.title, sha: entry.sha },
		values,
		saved: url.searchParams.has('saved')
	};
};

export const actions: Actions = {
	save: async ({ params, request, locals }) => {
		const store = getStore(locals);
		const collection = await store.collection(params.collection);
		if (!collection) error(404, 'Collection not found');

		const form = await request.formData();
		const values = formToValues(collection, form);
		// FR-206: the version this form was loaded with
		const sha = typeof form.get('sha') === 'string' ? String(form.get('sha')) : undefined;
		const result = await store.update(collection.name, params.slug, values, sha, formToUploads(collection, form));
		if (!result.ok) return fail(400, { values, errors: result.errors });

		redirect(303, resolve('/[collection]/[slug]?saved=1', { collection: collection.name, slug: params.slug }));
	},

	delete: async ({ params, request, locals }) => {
		if (!isDeleteConfirmed(await request.formData())) {
			return fail(400, { deleteError: 'Tick the box to confirm the deletion.' });
		}
		if (!(await getStore(locals).remove(params.collection, params.slug))) {
			error(404, 'Entry not found');
		}
		redirect(303, `${resolve('/[collection]', { collection: params.collection })}?deleted=${encodeURIComponent(params.slug)}`);
	}
};
