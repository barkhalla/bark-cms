import { getStore } from '#lib/server/store.ts';
import type { PageServerLoad } from './$types';

// Feature 020: the Settings overview. Each row says how this part is set up
// now, so the page answers "how is this site set up?" at a glance.
export const load: PageServerLoad = async ({ locals, url }) => {
	const { collections, lists, media, site } = await getStore(locals).config();
	const fields = collections.reduce((n, c) => n + c.fields.length, 0);
	const listNames = Object.keys(lists);
	const appearance = { system: 'match the computer', light: 'always light', dark: 'always dark' }[site.appearance];
	const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
	return {
		summaries: {
			collections: `${collections.map((c) => c.label).join(', ')} · ${fields} ${fields === 1 ? 'field' : 'fields'}`,
			lists: listNames.length ? listNames.join(', ') : 'None yet',
			media: media ? `${media.folder} → ${media.url}` : 'Not set up: no image fields yet',
			appearance: `${cap(site.theme)} · ${cap(site.layout)} · ${appearance}`,
			publishing: `Live reload ${site.liveReload ? 'on' : 'off'}`,
			raw: 'The whole file, for what the forms don’t cover'
		},
		removed: url.searchParams.get('removed')
	};
};
