import { error, fail, redirect } from '@sveltejs/kit';
import { formToUploads, formToValues, structureOp } from '#lib/server/cms/index.ts';
import { defaultValues, toValues } from '#lib/structures.ts';
import { hasBody } from '#lib/server/cms/entries.ts';
import { titleField } from '#lib/server/cms/store.ts';
import { slugify } from '#lib/server/cms/slug.ts';
import { getStore, mediaInfo } from '#lib/server/store.ts';
import { contentLanguageOf, writingFor } from '#lib/server/cms/config.ts';
import { contentLang } from '#lib/direction.ts';
import type { Actions, PageServerLoad } from './$types';
import { resolve } from '$app/paths';

export const load: PageServerLoad = async ({ params, url, locals }) => {
	const store = getStore(locals);
	const collection = await store.collection(params.collection);
	if (!collection || collection.kind === 'files') error(404, 'Collection not found');
	// Feature 019: reference fields list the entries they can point to
	const withChoices = await store.withChoices(collection);
	// Feature 022: a new entry starts from the defaults; feature 065: or as a copy of one (?from=)
	let values = defaultValues(withChoices.fields);
	const from = url.searchParams.get('from');
	const original = from ? await store.get(collection.name, from) : null;
	if (original) {
		values = toValues(withChoices.fields, original.data, hasBody(collection) ? original.body : undefined);
		const title = titleField(collection);
		const suffix = (await store.ui())('entry.copySuffix');
		if (title && typeof values[title.name] === 'string') values[title.name] = `${values[title.name]}${suffix}`;
		// a site that builds the address from a `slug` field would give both the same address
		const own = withChoices.fields.find((f) => f.name === 'slug' && f.type === 'string');
		if (own && typeof values.slug === 'string' && values.slug) values.slug = `${values.slug}-${slugify(suffix)}`;
		if (withChoices.fields.some((f) => f.name === 'draft' && f.type === 'boolean')) values.draft = true;
	}
	return { collection: withChoices, media: await mediaInfo(store), values, copy: !!original, writing: writingFor(await store.config(), `${collection.name}/new`),
		content: contentLang(contentLanguageOf((await store.config()).site))
	};
};

export const actions: Actions = {
	default: async ({ params, request, locals }) => {
		const store = getStore(locals);
		const collection = await store.collection(params.collection);
		if (!collection || collection.kind === 'files') error(404, 'Collection not found');

		const form = await request.formData();
		// Feature 022 (FR-2205): an add, move or remove button, without JavaScript
		const op = structureOp(collection.fields, form);
		if (op) return { values: op.values, open: op.open, errors: {}, pending: true };
		const values = formToValues(collection, form);
		const result = await store.create(collection.name, values, formToUploads(collection, form));
		if (!result.ok) return fail(400, { values, errors: result.errors });

		redirect(303, resolve('/[collection]/[slug]?saved=1', { collection: collection.name, slug: encodeURIComponent(result.slug) }));
	}
};
