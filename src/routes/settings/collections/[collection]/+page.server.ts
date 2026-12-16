import { error } from '@sveltejs/kit';
import { FIELD_TYPES, SORTABLE_TYPES, type FieldType } from '#lib/server/cms/index.ts';
import { finish, getSchemaEditor, readForm } from '#lib/server/settings.ts';
import { getStore } from '#lib/server/store.ts';
import { resolve } from '$app/paths';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url, locals }) => {
	const store = getStore(locals);
	const collection = await store.collection(params.collection);
	if (!collection) error(404, 'Collection not found');
	const config = await store.config();

	// Feature 007: the confirm dialog's open state lives in the URL, so it
	// works without JavaScript. Unknown values simply show no dialog.
	const remove = url.searchParams.get('remove');
	const field = collection.fields.find((f) => f.name === remove);
	const removing =
		remove === 'collection'
			? { kind: 'collection' as const, name: collection.name, label: collection.label }
			: field
				? { kind: 'field' as const, name: field.name, label: field.label }
				: null;

	return {
		collection,
		// Feature 043: what the list can be ordered by
		sortable: collection.fields.filter((f) => SORTABLE_TYPES.includes(f.type) && !(f.type === 'select' && f.multiple)).map((f) => ({ name: f.name, label: f.label })),
		// Feature 022: single pages are set up in bark.config.yml
		singles: collection.kind === 'files' ? (collection.pages ?? []).map((p) => ({ label: p.label, file: p.file, fields: p.fields.length })) : null,
		types: FIELD_TYPES,
		lists: Object.keys(config.lists),
		// Feature 019: what a reference field can point to
		collections: config.collections.map((c) => ({ name: c.name, label: c.label })),
		hasMedia: !!config.media,
		version: await getSchemaEditor(locals).version(),
		saved: url.searchParams.has('saved'),
		open: url.searchParams.get('open') ?? (field ? field.name : null),
		removing
	};
};

/** Back to this collection's settings, keeping one field row open. */
const withOpen = (params: { collection: string }, field?: string, saved = true) =>
	`${resolve('/settings/collections/[collection]', params)}?${saved ? 'saved=1&' : ''}open=${encodeURIComponent(field ?? '')}`;

const type = (value: string | undefined) =>
	FIELD_TYPES.includes(value as FieldType) ? (value as FieldType) : undefined;

const length = (value: string | undefined) => (value?.trim() ? Number(value.trim()) : null);

/**
 * The type-specific inputs of a field form (features 008, 009). A shared list
 * wins over typed options; options are one per line. Other types ignore them.
 */
function typeOptions(get: (key: string) => string | undefined, form: FormData) {
	const list = get('list')?.trim();
	return {
		options: list || (get('options') ?? '').split(/\r?\n/).map((o) => o.trim()).filter(Boolean),
		multiple: form.has('multiple'),
		collection: get('collection') ?? '',
		preview: form.has('preview'),
		badge: form.has('badge'),
		// Feature 057: "" no, "true" ask for it, "required"
		...(form.has('alt') ? { alt: get('alt') === 'required' ? ('required' as const) : get('alt') === 'true' } : {}),
		// Feature 055: an empty box is no limit; anything else is checked with the configuration
		...(form.has('max_length') ? { minLength: length(get('min_length')), maxLength: length(get('max_length')), hardLimit: form.has('hard_limit') } : {})
	};
}

export const actions: Actions = {
	updateCollection: async ({ params, request, locals }) => {
		const { get, opts } = await readForm(request);
		const result = await getSchemaEditor(locals).updateCollection(
			params.collection,
			{
				label: get('label'),
				folder: get('folder'),
				// Feature 043: "date:desc", or "" for the default order
				...(get('sort') !== undefined ? { sort: get('sort') ? { field: get('sort')!.replace(/:(asc|desc)$/, ''), order: get('sort')!.endsWith(':desc') ? 'desc' : 'asc' } : null } : {}),
				...(get('slug') !== undefined ? { slug: get('slug') } : {})
			},
			opts
		);
		return finish(result, resolve('/settings/collections/[collection]?saved=1', params), 'updateCollection');
	},

	removeCollection: async ({ params, request, locals }) => {
		const { opts } = await readForm(request);
		const result = await getSchemaEditor(locals).removeCollection(params.collection, opts);
		return finish(result, `${resolve('/settings/collections')}?removed=${params.collection}`, 'removeCollection');
	},

	addField: async ({ params, request, locals }) => {
		const { get, form, opts } = await readForm(request);
		const result = await getSchemaEditor(locals).addField(
			params.collection,
			{
				label: get('label'),
				name: get('name'),
				type: type(get('type')),
				required: form.has('required'),
				...typeOptions(get, form)
			},
			opts
		);
		return finish(result, resolve('/settings/collections/[collection]?saved=1', params), 'addField');
	},

	updateField: async ({ params, request, locals }) => {
		const { get, form, opts } = await readForm(request);
		const result = await getSchemaEditor(locals).updateField(
			params.collection,
			get('field') ?? '',
			{
				label: get('label'),
				name: get('name'),
				type: type(get('type')),
				required: form.has('required'),
				...typeOptions(get, form)
			},
			opts
		);
		return finish(result, withOpen(params, get('name') || get('field')), `field:${get('field')}`);
	},

	moveField: async ({ params, request, locals }) => {
		const { get, opts } = await readForm(request);
		const result = await getSchemaEditor(locals).moveField(
			params.collection,
			get('field') ?? '',
			get('direction') === 'up' ? 'up' : 'down',
			opts
		);
		return finish(result, withOpen(params, get('field'), false), `field:${get('field')}`);
	},

	removeField: async ({ params, request, locals }) => {
		const { get, opts } = await readForm(request);
		const result = await getSchemaEditor(locals).removeField(params.collection, get('field') ?? '', opts);
		return finish(result, resolve('/settings/collections/[collection]?saved=1', params), `field:${get('field')}`);
	}
};
