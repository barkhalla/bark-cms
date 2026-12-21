import { error, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { getStore, presenceBucket } from '#lib/server/store.ts';
import { editingIn } from '#lib/server/presence.ts';
import type { Field } from '#lib/server/cms/config.ts';
import type { EntrySummary } from '#lib/server/cms/store.ts';
import type { PageServerLoad } from './$types';

/** Feature 032: one link above the list per badge value, with how many entries have it. */
function filtersOf(fields: Field[], entries: EntrySummary[]) {
	const has = (e: EntrySummary, key: string) => !!e.badges?.some((b) => b.key === key);
	const out: { key: string; text: string; count: number }[] = [];
	for (const field of fields) {
		if (!field.badge) continue;
		if (field.type === 'boolean') {
			const yes = `${field.name}:yes`;
			out.push({ key: yes, text: field.badge.yes ?? field.label, count: entries.filter((e) => has(e, yes)).length });
			if (field.badge.no) out.push({ key: `${field.name}:no`, text: field.badge.no, count: entries.filter((e) => !e.error && !has(e, yes)).length });
		} else {
			for (const option of field.badge.values ?? field.options ?? []) {
				const key = `${field.name}:${option}`;
				out.push({ key, text: field.labels?.[option] ?? option, count: entries.filter((e) => has(e, key)).length });
			}
		}
	}
	return out;
}

/** The entries a filter key keeps: `name:no` is every readable entry without `name:yes`. */
function keep(entries: EntrySummary[], key: string) {
	if (key.endsWith(':no')) {
		const yes = `${key.slice(0, -3)}:yes`;
		return entries.filter((e) => !e.error && !e.badges?.some((b) => b.key === yes));
	}
	return entries.filter((e) => e.badges?.some((b) => b.key === key));
}

export const load: PageServerLoad = async ({ params, url, cookies, locals, parent }) => {
	const store = getStore(locals);
	const collection = await store.collection(params.collection);
	if (!collection) error(404, 'Collection not found');
	// Feature 022: single pages have no list; the collection opens on its first page
	if (collection.kind === 'files') {
		redirect(303, resolve('/[collection]/[slug]', { collection: collection.name, slug: collection.pages![0].name }));
	}

	// Feature 017: in Panes the layout has listed them already
	const all = (await parent()).pane?.entries ?? (await store.list(collection.name));
	const filters = filtersOf(collection.fields, all);
	// Feature 059: the entries not written in a language yet
	for (const code of collection.localized?.locales ?? []) {
		const key = `missing:${code}`;
		const count = all.filter((e) => e.missing?.includes(code)).length;
		const text = all.find((e) => e.missing?.includes(code))?.badges?.find((b) => b.key === key)?.text;
		if (count && text) filters.push({ key, text, count });
	}
	const show = url.searchParams.get('show');
	const current = filters.find((f) => f.key === show) ?? null;

	// Feature 034: the filter stays chosen while the browser is open, so coming
	// back to the list from an entry (or from the sidebar) shows it again.
	// "All" asks for ?show=all, which forgets it.
	const remembered = `bark_show_${collection.name}`;
	const where = { path: resolve('/[collection]', { collection: collection.name }), httpOnly: true, sameSite: 'lax' as const, secure: url.protocol === 'https:' };
	if (show === null) {
		const was = cookies.get(remembered);
		if (was && filters.some((f) => f.key === was && f.count > 0)) {
			const back = new URL(url);
			back.searchParams.set('show', was);
			redirect(303, back.pathname + back.search);
		}
		if (was) cookies.delete(remembered, where);
	} else if (current) cookies.set(remembered, current.key, where);
	else cookies.delete(remembered, where);

	return {
		collection: { name: collection.name, label: collection.label },
		mediaUrl: (await store.config()).media?.url ?? null,
		entries: current ? keep(all, current.key) : all,
		// Feature 032: only values some entry has, and the one being shown
		filters: filters.filter((f) => f.count > 0 || f === current),
		total: all.length,
		show: current?.key ?? null,
		// Feature 018 (FR-1805): who else has which entry open
		editing: locals.user?.token ? await editingIn(collection.name, locals.user.login, presenceBucket(locals)) : {},
		deleted: url.searchParams.get('deleted'),
		// Feature 065: Delete… from a row's menu asks first, in a dialog
		deleting: all.find((e) => !e.error && e.slug === url.searchParams.get('delete')) ?? null,
		localized: !!collection.localized
	};
};
