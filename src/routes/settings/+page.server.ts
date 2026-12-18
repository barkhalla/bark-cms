import { rulesLists } from '#lib/rules.ts';
import { getStore } from '#lib/server/store.ts';
import type { PageServerLoad } from './$types';

// Feature 020: the Settings overview. Each row says how this part is set up
// now, so the page answers "how is this site set up?" at a glance.
export const load: PageServerLoad = async ({ locals, url }) => {
	const store = getStore(locals);
	const { collections, lists, media, site, writing } = await store.config();
	const t = await store.ui();
	const fields = collections.reduce((n, c) => n + c.fields.length, 0);
	const listNames = Object.keys(lists);
	const rules = rulesLists(collections).length;
	const appearance = t(`settings.summary.${site.appearance}`);
	const theme = t(site.theme === 'soft' ? 'settings.theme.soft' : 'settings.theme.classic');
	const layout = t(site.layout === 'panes' ? 'settings.layout.panes' : 'settings.layout.sidebar');
	return {
		summaries: {
			collections: `${collections.map((c) => c.label).join(', ')} · ${t('settings.summary.fields', { n: fields })}`,
			lists: listNames.length ? listNames.join(', ') : t('settings.summary.noLists'),
			media: media ? `${media.folder} → ${media.url}` : t('settings.summary.noMedia'),
			appearance: `${theme} · ${layout} · ${appearance}`,
			writing: writing?.check ? `${t('settings.summary.writingOn')}${writing.language ? ` · ${writing.language}` : ''}` : t('settings.summary.writingOff'),
			rules: rules ? t('settings.summary.rulesIn', { n: rules }) : t('settings.summary.rulesNone'),
			publishing: t(site.liveReload ? 'settings.summary.liveOn' : 'settings.summary.liveOff'),
			raw: t('settings.summary.raw')
		},
		removed: url.searchParams.get('removed')
	};
};
