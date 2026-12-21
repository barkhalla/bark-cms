import { error, fail, redirect } from '@sveltejs/kit';
import { translate, type Lang } from '#lib/ui/index.ts';
import { ENTRY_CONFLICT, formToUploads, formToValues, isDeleteConfirmed, structureOp } from '#lib/server/cms/index.ts';
import { toValues } from '#lib/structures.ts';
import { ContentStore } from '#lib/server/cms/index.ts';
import { contentLanguageOf, formatOf, inLocale, writingFor } from '#lib/server/cms/config.ts';
import { contentLang } from '#lib/direction.ts';
import { entryPath, hasBody } from '#lib/server/cms/entries.ts';
import { localesOf, localizedFields, missing } from '#lib/i18n.ts';
import { getStore, lastChange, mediaInfo, presenceBucket } from '#lib/server/store.ts';
import { editing, leave, PRESENCE_RENEW_MS, touch } from '#lib/server/presence.ts';
import { ago } from '#lib/ui/ago.ts';
import type { Actions, PageServerLoad } from './$types';
import { resolve } from '$app/paths';

export const load: PageServerLoad = async ({ params, url, locals }) => {
	const store = getStore(locals);
	const collection = await store.collection(params.collection);
	if (!collection) error(404, 'Collection not found');

	// Feature 024: a page in several languages, one form with a group per language
	const pageDef = collection.kind === 'files' ? collection.pages?.find((p) => p.name === params.slug) : undefined;
	if (pageDef?.localized) {
		let t;
		try {
			t = await store.getTranslatedPage(collection.name, params.slug);
		} catch (e) {
			error(422, `This file can't be read: ${(e as Error).message}`);
		}
		if (!t) error(404, 'Page not found');
		const page = await store.pageWithChoices(t.page);
		const values = ContentStore.translatedValues(t);
		const locales = localesOf(t.i18n);
		const lang = url.searchParams.get('lang');
		return {
			collection: { name: collection.name, label: collection.label, folder: '' },
			fields: localizedFields(page.fields, t.i18n),
			page: { name: page.name, label: page.label, file: page.file, exists: true },
			translation: {
				fields: page.fields,
				locales,
				default: t.i18n.default,
				active: locales.some((l) => l.code === lang) ? lang! : t.i18n.locales.find((l) => l !== t.i18n.default)!,
				onlyMissing: url.searchParams.has('missing'),
				files: locales.map((l) => ({ ...l, path: t.files[l.code].path, exists: t.files[l.code].sha !== null }))
			},
			presence: await presence(locals, collection.name, page.name, url.searchParams.has('edit')),
			media: await mediaInfo(store),
			entry: { slug: page.name, title: page.label, sha: t.sha },
			writing: writingFor(await store.config(), page.file),
			content: contentLang(contentLanguageOf((await store.config()).site)),
			values,
			saved: url.searchParams.has('saved')
		};
	}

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
			writing: writingFor(await store.config(), page.file),
			content: contentLang(contentLanguageOf((await store.config()).site)),
			translation: null,
			// a JSON or YAML page has no body: its markdown fields are keys like the rest
			values: toValues(page.fields, entry.data, formatOf(page.file) === 'md' ? entry.body : undefined),
			saved: url.searchParams.has('saved')
		};
	}

	// Feature 059: an entry in several languages, edited like a translated page
	if (collection.localized) {
		let t;
		try {
			t = await store.getTranslatedEntry(collection.name, params.slug);
		} catch (e) {
			error(422, `This file can't be read: ${(e as Error).message}`);
		}
		if (!t) error(404, 'Entry not found');
		const withChoices = await store.withChoices(collection);
		const locales = localesOf(t.i18n);
		const lang = url.searchParams.get('lang');
		return {
			collection: { name: collection.name, label: collection.label, folder: collection.folder },
			fields: localizedFields(withChoices.fields, t.i18n),
			page: null,
			translation: {
				fields: withChoices.fields,
				locales,
				default: t.i18n.default,
				// the default language opens first; the one in the address after a save or a switch
				active: locales.some((l) => l.code === lang) ? lang! : t.i18n.default,
				onlyMissing: url.searchParams.has('missing'),
				files: locales.map((l) => ({ ...l, path: t.files[l.code].path, exists: t.files[l.code].sha !== null }))
			},
			presence: await presence(locals, collection.name, t.slug, url.searchParams.has('edit')),
			media: await mediaInfo(store),
			entry: { slug: t.slug, title: t.title, sha: t.sha },
			writing: writingFor(await store.config(), `${collection.name}/${t.slug}`),
			content: contentLang(contentLanguageOf((await store.config()).site)),
			values: ContentStore.translatedEntryValues(t),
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
		translation: null,
		presence: await presence(locals, collection.name, entry.slug, url.searchParams.has('edit')),
		media: await mediaInfo(store),
		entry: { slug: entry.slug, title: entry.title, sha: entry.sha },
		writing: writingFor(await store.config(), `${collection.name}/${entry.slug}`),
		content: contentLang(contentLanguageOf((await store.config()).site)),
		// Turn the file back into form values
		values: toValues(collection.fields, entry.data, hasBody(collection) ? entry.body : undefined),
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
		const i18n = (await store.config()).i18n;
		const pageFields = found ? (await store.pageWithChoices(found.page)).fields : collection.fields;
		// Feature 024: a translated page has a group per language
		const fields = (found?.page.localized || collection.localized) && i18n ? localizedFields(pageFields, i18n) : pageFields;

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
			const file = found ? (i18n ? inLocale(found.page.file, i18n.default) : found.page.file) : entryPath(collection, params.slug);
			const by = await lastChange(locals, file);
			const conflict: Conflict | null = by ? { name: by.name, avatar: by.avatar, ago: ago(by.date, (await store.config()).site.language ?? locals.lang ?? 'en') } : null;
			return fail(409, { values, errors, conflict });
		}
		if (!result.ok) return fail(400, { values, errors: result.errors });

		// Feature 024: back on the language (and filter) that was open
		const lang = String(form.get('__lang') ?? '');
		const keep = `${/^[A-Za-z0-9-]+$/.test(lang) ? `&lang=${lang}` : ''}${form.has('__missing') ? '&missing=1' : ''}`;
		redirect(303, `${resolve('/[collection]/[slug]', { collection: collection.name, slug: encodeURIComponent(params.slug) })}?saved=1${keep}`);
	},

	delete: async ({ params, request, locals }) => {
		// Feature 022: a single page can't be deleted from the editor
		if ((await getStore(locals).collection(params.collection))?.kind === 'files') error(405, 'A single page can’t be deleted');
		const form = await request.formData();
		if (!isDeleteConfirmed(form)) {
			return fail(400, { deleteError: (await getStore(locals).ui())('entry.tickToDelete') });
		}
		// Feature 059: "only" one language of an entry in several, else every language
		const only = String(form.get('only') ?? '');
		const one = /^[A-Za-z0-9-]+$/.test(only) ? only : undefined;
		// Feature 065: the notice on the list names the entry by its title
		const title = (await getStore(locals).get(params.collection, params.slug))?.title ?? params.slug;
		if (!(await getStore(locals).remove(params.collection, params.slug, one))) {
			error(404, 'Entry not found');
		}
		if (one) redirect(303, `${resolve('/[collection]/[slug]', { collection: params.collection, slug: encodeURIComponent(params.slug) })}?deleted=${encodeURIComponent(one)}`);
		if (locals.user?.token) await leave(params.collection, params.slug, locals.user.login, presenceBucket(locals));
		redirect(303, `${resolve('/[collection]', { collection: params.collection })}?deleted=${encodeURIComponent(title)}`);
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
	const everyone = await editing(collection, slug, '', presenceBucket(locals));
	const others = everyone.filter((e) => e.login !== me.login);
	const mine = everyone.length > others.length;
	const readOnly = others.length > 0 && !editAnyway && !mine;
	if (!readOnly) await touch(collection, slug, { login: me.login, name: me.name, avatar: me.avatar }, presenceBucket(locals));
	return { editing: others, readOnly, renewMs: PRESENCE_RENEW_MS };
}
