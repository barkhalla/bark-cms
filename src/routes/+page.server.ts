import { ConfigError } from '#lib/server/cms/index.ts';
import { getStore, lastChange, presenceBucket } from '#lib/server/store.ts';
import { editingAll } from '#lib/server/presence.ts';
import { BASE, githubRepo } from '#lib/server/auth.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const store = getStore(locals);
	// Feature 030: "View the site" when Bark runs inside it (/studio); at the root "/" would be Bark itself
	const site = githubRepo() && BASE ? '/' : null;
	try {
		const { collections } = await store.config();
		const entries = await Promise.all(collections.map((c) => (c.pages ? null : store.list(c.name))));
		const titleOf = (i: number, slug: string) => collections[i].pages?.find((p) => p.name === slug)?.label ?? entries[i]?.find((e) => e.slug === slug)?.title;

		// Feature 030: who else is editing what, in this site; only the hosted CMS records it
		const others = locals.user?.token ? await editingAll(locals.user.login, '', presenceBucket(locals)) : {};
		const editing = Object.entries(others).flatMap(([key, editors]) => {
			const cut = key.indexOf('/');
			const i = collections.findIndex((c) => c.name === key.slice(0, cut));
			const slug = key.slice(cut + 1);
			const label = i < 0 ? undefined : titleOf(i, slug);
			return label ? [{ collection: collections[i].name, slug, label, names: editors.map((e) => e.name) }] : [];
		});

		return {
			overview: collections.map((c, i) => ({
				name: c.name,
				label: c.label,
				folder: c.folder,
				// Feature 022: a collection of single pages counts its pages
				pages: c.pages?.map((p) => ({ name: p.name, label: p.label })) ?? null,
				count: c.pages ? c.pages.length : entries[i]!.length
			})),
			editing,
			// Feature 030: the latest save to the content, on the hosted CMS
			last: await lastChange(locals, ''),
			site
		};
	} catch (e) {
		if (e instanceof ConfigError) return { overview: [], editing: [], last: null, site }; // the layout shows the error
		throw e;
	}
};
