// Feature 020: the Settings pages, in the groups the sidebar and the
// Settings overview show them in. Feature 029: names are keys of the interface texts.
import type { Key } from './ui/index.ts';

export type SettingsPage = 'collections' | 'lists' | 'media' | 'appearance' | 'writing' | 'rules' | 'publishing' | 'raw';

export const SETTINGS_MENU: { group: Key; pages: { page: SettingsPage; label: Key }[] }[] = [
	{
		group: 'settings.group.model',
		pages: [
			{ page: 'collections', label: 'settings.collections' },
			{ page: 'lists', label: 'settings.lists' }
		]
	},
	{
		group: 'settings.group.site',
		pages: [
			{ page: 'media', label: 'nav.media' },
			{ page: 'appearance', label: 'settings.appearance' },
			{ page: 'publishing', label: 'settings.publishing' }
		]
	},
	{ group: 'settings.group.advanced', pages: [{ page: 'raw', label: 'settings.raw' }] },
	// Feature 045: features whose behaviour may still change between patch releases
	{ group: 'settings.group.experimental', pages: [
			{ page: 'writing', label: 'settings.writing' },
			// Feature 061
			{ page: 'rules', label: 'settings.rules' }
		]
	}
];
