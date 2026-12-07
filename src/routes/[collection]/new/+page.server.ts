import { error, fail, redirect } from '@sveltejs/kit';
import { formToValues } from '#lib/server/cms/index.ts';
import { getStore } from '#lib/server/store.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const collection = getStore().collection(params.collection);
	if (!collection) error(404, 'Collection not found');
	return { collection };
};

export const actions: Actions = {
	default: async ({ params, request }) => {
		const store = getStore();
		const collection = store.collection(params.collection);
		if (!collection) error(404, 'Collection not found');

		const values = formToValues(collection, await request.formData());
		const result = store.create(collection.name, values);
		if (!result.ok) return fail(400, { values, errors: result.errors });

		redirect(303, `/${collection.name}/${result.slug}?saved=1`);
	}
};
