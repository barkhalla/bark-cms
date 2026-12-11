// Feature 020: the Settings pages, in the groups the sidebar and the
// Settings overview show them in.

export type SettingsPage = 'collections' | 'lists' | 'media' | 'appearance' | 'publishing' | 'raw';

export const SETTINGS_MENU: { group: string; pages: { page: SettingsPage; label: string }[] }[] = [
	{
		group: 'Content model',
		pages: [
			{ page: 'collections', label: 'Collections' },
			{ page: 'lists', label: 'Shared lists' }
		]
	},
	{
		group: 'Site',
		pages: [
			{ page: 'media', label: 'Media' },
			{ page: 'appearance', label: 'Appearance' },
			{ page: 'publishing', label: 'Publishing' }
		]
	},
	{ group: 'Advanced', pages: [{ page: 'raw', label: 'bark.config.yml' }] }
];
