import { parse } from 'yaml';
import type { Files } from './files';

export const FIELD_TYPES = ['string', 'text', 'date', 'boolean', 'markdown', 'select', 'image', 'reference'] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export interface Field {
	name: string;
	label: string;
	type: FieldType;
	required: boolean;
	/** select (feature 008): the choices, resolved from a shared list if `list` is set */
	options?: string[];
	/** select: the name of the shared list the options come from */
	list?: string;
	/** select, reference: several values, stored as a YAML list */
	multiple?: boolean;
	/** reference (feature 019): the collection whose entries are the choices */
	collection?: string;
	/** reference: that collection's label, for messages */
	collectionLabel?: string;
	/**
	 * reference: slug → title of the entries, filled in when a form is built or
	 * checked (ContentStore.withChoices); `options` then holds the slugs.
	 */
	labels?: Record<string, string>;
	/** image (feature 009): show a miniature in the entry list */
	preview?: boolean;
}

/** Feature 009: where uploads go (inside the content root) and where the site serves them. */
export interface Media {
	folder: string;
	/** "/media" or "https://cdn.example.com/media", never with a trailing "/" */
	url: string;
}

export interface Collection {
	name: string;
	label: string;
	folder: string;
	fields: Field[];
}

export interface Config {
	collections: Collection[];
	/** Feature 008: shared lists of options, by name */
	lists: Record<string, string[]>;
	media?: Media;
	/** Feature 012: settings that concern the site; feature 015: how Bark looks */
	site: Site;
}

/** Feature 015 */
export const THEMES = ['classic', 'soft'] as const;
export const APPEARANCES = ['system', 'light', 'dark'] as const;
/** Feature 017 */
export const LAYOUTS = ['sidebar', 'panes'] as const;
export type Theme = (typeof THEMES)[number];
export type Appearance = (typeof APPEARANCES)[number];
export type Layout = (typeof LAYOUTS)[number];
export interface Look {
	theme: Theme;
	appearance: Appearance;
	layout: Layout;
}
export const DEFAULT_LOOK: Look = { theme: 'classic', appearance: 'system', layout: 'sidebar' };

export interface Site extends Look {
	liveReload: boolean;
}

/** Collection names taken by Bark's own pages. */
export const RESERVED = ['settings', 'auth', 'media'];

export const CONFIG_FILE = 'bark.config.yml';

/** An error meant to be shown to the editor as-is (Constitution IV). */
export class ConfigError extends Error {}

export async function loadConfig(files: Files): Promise<Config> {
	const file = await files.read(CONFIG_FILE);
	if (!file) throw new ConfigError(`Config file not found: ${CONFIG_FILE}`);

	let raw: unknown;
	try {
		raw = parse(file.text);
	} catch (e) {
		throw new ConfigError(`Config is not valid YAML: ${(e as Error).message}`);
	}
	return validateConfig(raw);
}

export function validateConfig(raw: unknown): Config {
	const list = (raw as { collections?: unknown })?.collections;
	if (!Array.isArray(list) || list.length === 0) {
		throw new ConfigError('Config must define at least one collection');
	}
	const lists = validateLists((raw as { lists?: unknown }).lists);
	const media = validateMedia((raw as { media?: unknown }).media);
	const site = validateSite((raw as { site?: unknown }).site);

	const names = new Set<string>();
	const collections = list.map((c: Record<string, unknown>): Collection => {
		const name = String(c?.name ?? '');
		if (!/^[a-z0-9-]+$/.test(name)) {
			throw new ConfigError(`Collection name "${name}" may only use a-z, 0-9 and "-"`);
		}
		if (RESERVED.includes(name)) {
			throw new ConfigError(`The collection name "${name}" is reserved`);
		}
		if (names.has(name)) throw new ConfigError(`Collection "${name}" is defined twice`);
		names.add(name);

		const folder = cleanFolder(c.folder);
		if (!folder) throw new ConfigError(`Collection "${name}" needs a folder`);
		if (escapesRoot(folder)) {
			throw new ConfigError(`Collection "${name}" folder must stay inside the content root`);
		}

		if (!Array.isArray(c.fields) || c.fields.length === 0) {
			throw new ConfigError(`Collection "${name}" needs at least one field`);
		}
		const fieldNames = new Set<string>();
		const fields = c.fields.map((f: Record<string, unknown>): Field => {
			const fieldName = String(f?.name ?? '');
			if (!fieldName) throw new ConfigError(`A field in collection "${name}" has no name`);
			if (!/^[A-Za-z0-9_-]+$/.test(fieldName)) {
				throw new ConfigError(
					`Field name "${fieldName}" in collection "${name}" may only use letters, digits, "_" and "-"`
				);
			}
			if (fieldNames.has(fieldName)) {
				throw new ConfigError(`Field "${fieldName}" is defined twice in collection "${name}"`);
			}
			fieldNames.add(fieldName);
			const type = String(f.type ?? 'string');
			if (!FIELD_TYPES.includes(type as FieldType)) {
				throw new ConfigError(
					`Field "${fieldName}" in collection "${name}" has unknown type "${type}"`
				);
			}
			const field: Field = {
				name: fieldName,
				label: String(f.label ?? fieldName),
				type: type as FieldType,
				required: f.required === true && type !== 'boolean'
			};
			const where = `Field "${fieldName}" in collection "${name}"`;
			if (type === 'select') {
				if (typeof f.options === 'string') {
					if (!lists[f.options]) {
						throw new ConfigError(`${where} uses the list "${f.options}", which is not defined`);
					}
					field.options = lists[f.options];
					field.list = f.options;
				} else if (Array.isArray(f.options) && f.options.length > 0) {
					field.options = options(f.options, where);
				} else {
					throw new ConfigError(`${where} needs options`);
				}
				field.multiple = f.multiple === true;
			}
			if (type === 'reference') {
				// Feature 019: the target is checked once every collection is known
				if (typeof f.collection !== 'string' || !f.collection.trim()) {
					throw new ConfigError(`${where} needs a collection to point to`);
				}
				field.collection = f.collection.trim();
				field.multiple = f.multiple === true;
			}
			if (type === 'image') {
				if (!media) {
					throw new ConfigError(
						`Collection "${name}" has an image field: set the media folder in Settings (media: folder and url)`
					);
				}
				field.preview = f.preview === true;
			}
			return field;
		});
		if (fields.filter((f) => f.type === 'markdown').length > 1) {
			throw new ConfigError(`Collection "${name}" can only have one markdown field`);
		}

		return { name, label: String(c.label ?? name), folder, fields };
	});

	// Feature 019: a reference points to a collection that exists
	for (const c of collections) {
		for (const f of c.fields) {
			if (f.type !== 'reference') continue;
			const target = collections.find((t) => t.name === f.collection);
			if (!target) {
				throw new ConfigError(
					`Field "${f.name}" in collection "${c.name}" points to the collection "${f.collection}", which is not defined`
				);
			}
			f.collectionLabel = target.label;
		}
	}

	return { collections, lists, site, ...(media ? { media } : {}) };
}

function validateSite(raw: unknown): Site {
	const site = (raw ?? {}) as { live_reload?: unknown; theme?: unknown; appearance?: unknown; layout?: unknown };
	const live = site.live_reload;
	if (live !== undefined && typeof live !== 'boolean') {
		throw new ConfigError('site.live_reload must be true or false');
	}
	return {
		liveReload: live === true,
		theme: oneOf(site.theme, THEMES, DEFAULT_LOOK.theme, 'site.theme must be classic or soft'),
		appearance: oneOf(site.appearance, APPEARANCES, DEFAULT_LOOK.appearance, 'site.appearance must be system, light or dark'),
		layout: oneOf(site.layout, LAYOUTS, DEFAULT_LOOK.layout, 'site.layout must be sidebar or panes')
	};
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T, message: string): T {
	if (value === undefined || value === null) return fallback;
	if (typeof value === 'string' && (allowed as readonly string[]).includes(value)) return value as T;
	throw new ConfigError(message);
}

/** A folder inside the content root, without leading "./" or trailing "/". */
export function cleanFolder(value: unknown): string {
	return typeof value === 'string' ? value.trim().replace(/^\.?\/+|\/+$/g, '') : '';
}

const escapesRoot = (folder: string) => folder.split(/[\\/]/).includes('..');

/** Options are strings; YAML numbers (2024) become "2024". No duplicates. */
function options(raw: unknown[], where: string): string[] {
	const out = raw.map((o) => String(o ?? '').trim());
	if (out.some((o) => !o)) throw new ConfigError(`${where} has an empty option`);
	const twice = out.find((o, i) => out.indexOf(o) !== i);
	if (twice) throw new ConfigError(`${where} lists "${twice}" twice`);
	return out;
}

function validateLists(raw: unknown): Record<string, string[]> {
	if (raw == null) return {};
	if (typeof raw !== 'object' || Array.isArray(raw)) {
		throw new ConfigError('lists must map names to lists of options');
	}
	const lists: Record<string, string[]> = {};
	for (const [name, items] of Object.entries(raw)) {
		if (!/^[a-z0-9_-]+$/.test(name)) {
			throw new ConfigError(`List name "${name}" may only use a-z, 0-9, "_" and "-"`);
		}
		if (!Array.isArray(items) || items.length === 0) {
			throw new ConfigError(`The list "${name}" needs at least one item`);
		}
		lists[name] = options(items, `The list "${name}"`);
	}
	return lists;
}

function validateMedia(raw: unknown): Media | undefined {
	if (raw == null) return undefined;
	const m = raw as { folder?: unknown; url?: unknown };
	const folder = cleanFolder(m.folder);
	if (!folder) throw new ConfigError('media needs a folder, e.g. public/media');
	if (escapesRoot(folder)) throw new ConfigError('The media folder must stay inside the content root');
	const url = typeof m.url === 'string' ? m.url.trim().replace(/\/+$/, '') : undefined;
	if (url === undefined || !(url === '' || url.startsWith('/') || /^https?:\/\//.test(url))) {
		throw new ConfigError('The media URL must start with "/" or "https://", e.g. /media');
	}
	return { folder, url };
}
