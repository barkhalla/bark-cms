import { error, fail, redirect } from '@sveltejs/kit';
import { formToValues, isDeleteConfirmed, type FieldValues } from '#lib/server/cms/index.ts';
import { getStore } from '#lib/server/store.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params, url }) => {
	const store = getStore();
	const collection = store.collection(params.collection);
	if (!collection) error(404, 'Collection not found');

	let entry;
	try {
		entry = store.get(collection.name, params.slug); // null for unsafe slugs too (FR-011)
	} catch (e) {
		error(422, `This file can't be read: ${(e as Error).message}`);
	}
	if (!entry) error(404, 'Entry not found');

	// Turn the file back into form values
	const values: FieldValues = {};
	for (const field of collection.fields) {
		const raw = field.type === 'markdown' ? entry.body : entry.data[field.name];
		values[field.name] = field.type === 'boolean' ? raw === true : raw == null ? '' : String(raw);
	}

	return {
		collection,
		entry: { slug: entry.slug, title: entry.title },
		values,
		saved: url.searchParams.has('saved')
	};
};

export const actions: Actions = {
	save: async ({ params, request }) => {
		const store = getStore();
		const collection = store.collection(params.collection);
		if (!collection) error(404, 'Collection not found');

		const values = formToValues(collection, await request.formData());
		const result = store.update(collection.name, params.slug, values);
		if (!result.ok) return fail(400, { values, errors: result.errors });

		redirect(303, `/${collection.name}/${params.slug}?saved=1`);
	},

	delete: async ({ params, request }) => {
		if (!isDeleteConfirmed(await request.formData())) {
			return fail(400, { deleteError: 'Tick the box to confirm the deletion.' });
		}
		if (!getStore().remove(params.collection, params.slug)) error(404, 'Entry not found');
		redirect(303, `/${params.collection}?deleted=${encodeURIComponent(params.slug)}`);
	}
};
