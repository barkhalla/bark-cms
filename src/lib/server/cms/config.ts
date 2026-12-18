import { parse } from 'yaml';
import { isLang, LANGS, type Lang } from '../../ui/index.ts';
import type { Files } from './files';
import { RULE_IDS, WRITING_LANGS, type WritingLang } from '../../writing/rules.ts';

export const FIELD_TYPES = [
	'string',
	'text',
	'date',
	// Feature 044
	'datetime',
	'boolean',
	'markdown',
	'select',
	'image',
	'reference',
	// Feature 022
	'number',
	'file',
	'object',
	'list',
	// Feature 026
	'color'
] as const;
/** Feature 022: types whose value is made of other fields */
export const STRUCTURE_TYPES: FieldType[] = ['object', 'list'];
export type FieldType = (typeof FIELD_TYPES)[number];

/** Feature 032: what a field shows in the entry list. */
export interface Badge {
	/** boolean: the badge's text when ticked (the field's label unless named) */
	yes?: string;
	/** boolean: a filter for unticked entries; never shown on a row */
	no?: string;
	/** select: only these options get a badge (all if absent) */
	values?: string[];
}

export interface Field {
	name: string;
	label: string;
	/** Feature 051: the label as written, one text per language */
	labelIn?: Record<string, string>;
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
	 * Feature 026: select options written as `{ label, value }` show their label.
	 */
	labels?: Record<string, string>;
	/** image (feature 009): show a miniature in the entry list */
	preview?: boolean;
	/** markdown (feature 031): `plain` keeps the text box instead of the formatted editor */
	editor?: 'plain';
	/** markdown (feature 033): one paragraph of bold, italic and links, for short texts */
	inline?: boolean;
	/**
	 * Feature 032: shown in the entry list. boolean: `true`, or `{ yes, no }` to
	 * name both states (`no` only in the filter); select: `true` or the options to show.
	 */
	badge?: Badge;
	/** Feature 022: shown under the field */
	hint?: string;
	/** Feature 022: the value a new entry (or a new item) starts with */
	default?: unknown;
	/** number; feature 026: for a list, how many items it holds */
	min?: number;
	max?: number;
	step?: number;
	/** file: what the file input accepts, e.g. "audio/mpeg" or "audio/*,application/pdf" */
	accept?: string;
	/** Feature 025: `storage: bucket`, the file goes to the S3-compatible bucket, not the repository */
	bucket?: boolean;
	/** object, list: the fields of the group or of each item */
	fields?: Field[];
	/** list with `types`: the kinds of sections that can be added */
	types?: ItemType[];
	/** list: one line per item, e.g. "{{fields.title}} · {{fields.tag}}" */
	summary?: string;
	/** list: "song" in "Add a song" */
	labelSingular?: string;
	/** Feature 026: a list of plain values (`field:`), stored as ["#fae001", "#292929"]; `fields` holds that one field */
	single?: boolean;
	/** Feature 026: `allow_add: false`, the items can be changed but not added or removed */
	fixed?: boolean;
	/** sections in a `files` collection: other pages of it shown fixed above and below, e.g. the hero and the footer */
	pinned?: { first?: PinnedPage; last?: PinnedPage };
	/** Feature 024: false = the same value in every language (a date, a photo, a company name) */
	translate?: boolean;
	/** Feature 035: a group at the top of an entry that sits in the details column */
	side?: boolean;
	/** Feature 035: a group shown as a search result, from its title and description */
	searchPreview?: boolean;
	/** Feature 055: string and text, in characters as a reader sees them */
	maxLength?: number;
	minLength?: number;
	/** Feature 055: the limits stop a save; without it they warn */
	hardLimit?: boolean;
	/** image (feature 057): ask for alternative text, or require it; stored as `{ src, alt }` */
	alt?: true | 'required';
	/** list (feature 061): `look: rules`, the items say when they apply and the first that does wins */
	rules?: RulesLook;
}

/** Feature 061: a list shown as rules */
export interface RulesLook {
	/** the items' select fields that are their conditions, in the order they are shown */
	when: string[];
	/** field → options: an item with one of them may be passed over, so the next one that applies is named too */
	fallsThrough?: Record<string, string[]>;
}

/** Feature 061: more cases than this can't be listed */
export const MAX_RULE_CASES = 1000;

/** Feature 035: how a kind of section is drawn on its row */
export const LOOKS = ['hero', 'list', 'text-media', 'grid', 'footer'] as const;
export type BlockLook = (typeof LOOKS)[number];

/** Feature 022: a single page shown as a fixed row of a list, linking to its own screen */
export interface PinnedPage {
	collection: string;
	page: string;
	label: string;
}

/** Feature 022: a kind of section in a list with `types` */
export interface ItemType {
	name: string;
	label: string;
	fields: Field[];
	summary?: string;
	/** Feature 035 */
	look?: BlockLook;
}

/** Feature 022: one file edited as one page (a `files:` collection) */
export interface Page {
	name: string;
	label: string;
	/** inside the content root; .json, .yml, .yaml or .md. Feature 024: may hold {locale} */
	file: string;
	fields: Field[];
	/** Feature 024: one file per language, named by `{locale}` in `file` */
	localized?: boolean;
}

/** Feature 024: the languages of a site; `default` is the one others are translated from */
export interface I18n {
	locales: string[];
	default: string;
}

export const LOCALE = '{locale}';

/** Feature 024: the file of a page (or folder of a collection) for one language */
export const inLocale = (path: string, locale: string) => path.replaceAll(LOCALE, locale);

/** Feature 009: where uploads go (inside the content root) and where the site serves them. */
export interface Media {
	folder: string;
	/** "/media" or "https://cdn.example.com/media", never with a trailing "/" */
	url: string;
	/** Feature 022: photos are made smaller in the browser before they upload */
	transform?: Transform;
}

/** Feature 025: an S3-compatible bucket for big files (Cloudflare R2, Amazon S3, Backblaze B2…) */
export interface Storage {
	/** "https://<account>.r2.cloudflarestorage.com", never with a trailing "/" */
	endpoint: string;
	bucket: string;
	/** "auto" for R2 */
	region: string;
	/** where the site serves the files: "https://media.example.com"; "" for a private bucket */
	publicUrl: string;
	/** Feature 038: no public address; fields store the object's key */
	private?: true;
	/** "" or "assets/songs/" */
	prefix: string;
	/** in bytes */
	maxSize: number;
}

export interface Transform {
	format: 'webp';
	/** 1–100 */
	quality: number;
	/** the longest side, in pixels */
	maxSize: number;
}

export interface Collection {
	name: string;
	label: string;
	/** Feature 051: the label as written, one text per language */
	labelIn?: Record<string, string>;
	/** Feature 022: a folder of entries, or a set of single pages */
	kind: 'folder' | 'files';
	/** folder collections; "" for `files` */
	folder: string;
	/** folder collections; [] for `files` */
	fields: Field[];
	/** `files` collections */
	pages?: Page[];
	/** Feature 037: what a folder's entries are stored as; Markdown when missing */
	extension?: 'json' | 'yml' | 'yaml';
	/** Feature 043: the entry list's order; when missing, newest first by date, else by title */
	sort?: EntrySort;
	/** Feature 043: the file name of a new entry, e.g. `{{year}}-{{month}}-{{day}}-{{slug}}` */
	slug?: string;
	/** Feature 052: the front matter of new Markdown entries; when missing, that of the existing ones */
	frontmatter?: 'yaml' | 'toml' | 'json';
	/**
	 * Feature 059: entries in several languages, a file per language with the same
	 * slug: a folder per language (`folder: posts/{locale}`) or the language in the
	 * file's name (`slug: "{{slug}}.{locale}"`). The languages are the site's i18n.
	 */
	localized?: { layout: 'folder' | 'name'; locales: string[]; default: string };
}

/** Feature 043 */
export interface EntrySort {
	field: string;
	order: 'asc' | 'desc';
}
/** Feature 043: fields an entry list can be ordered by */
export const SORTABLE_TYPES: FieldType[] = ['string', 'number', 'date', 'datetime', 'select', 'boolean'];
/** Feature 043: what a file name pattern may use, besides `{{fields.name}}` */
export const SLUG_VARIABLES = ['slug', 'year', 'month', 'day', 'hour', 'minute'] as const;

/** Feature 022: what a page file is stored as */
export function formatOf(file: string): 'json' | 'yaml' | 'md' {
	return file.endsWith('.json') ? 'json' : /\.ya?ml$/.test(file) ? 'yaml' : 'md';
}

export interface Config {
	collections: Collection[];
	/** Feature 008: shared lists of options, by name */
	lists: Record<string, string[]>;
	/** Feature 026: their labels, for options written as `{ label, value }` */
	listLabels?: Record<string, Record<string, string>>;
	media?: Media;
	/** Feature 024 */
	i18n?: I18n;
	/** Feature 025 */
	storage?: Storage;
	/** Feature 012: settings that concern the site; feature 015: how Bark looks */
	site: Site;
	/** Feature 045: writing patterns */
	writing?: Writing;
	/** Feature 057: `check: { accessibility: error }` makes bark check's accessibility notes errors */
	accessibility?: 'error';
}

/** Feature 045 */
export interface Writing {
	check: boolean;
	/** the content's language; null = only the measured rules */
	language: WritingLang | null;
	off: string[];
	phrases: { text: string; tip?: string }[];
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
	/** Feature 040: anyone may try the CMS, on their own copy of the content */
	demo: boolean;
	/** Feature 029: Bark's interface language for everyone (null = each person's browser, English when Bark doesn't have it) */
	language: Lang | null;
	/** Feature 046: the language the content is written in (`ar`, `he`, `es`…), as written in the file; null = not set, so English (feature 047) */
	contentLanguage: string | null;
}

/** Collection names taken by Bark's own pages. */
export const RESERVED = ['settings', 'auth', 'media'];

export const CONFIG_FILE = 'bark.config.yml';

/** An error meant to be shown to the editor as-is (Constitution IV). */
export class ConfigError extends Error {}

/** Feature 051: `lang` is the reader's browser language, for labels written per language */
export async function loadConfig(files: Files, lang: Lang | null = null): Promise<Config> {
	const file = await files.read(CONFIG_FILE);
	if (!file) throw new ConfigError(`Config file not found: ${CONFIG_FILE}`);

	let raw: unknown;
	try {
		raw = parse(file.text);
	} catch (e) {
		throw new ConfigError(`Config is not valid YAML: ${(e as Error).message}`);
	}
	return validateConfig(raw, lang);
}

/**
 * Feature 051: labels written per language are read in Bark's language for this
 * reader (the site's language, else `lang`, their browser's, else English), then
 * in the content language, then in the label's first language.
 */
export function validateConfig(raw: unknown, lang: Lang | null = null): Config {
	const list = (raw as { collections?: unknown })?.collections;
	if (!Array.isArray(list) || list.length === 0) {
		throw new ConfigError('Config must define at least one collection');
	}
	const site = validateSite((raw as { site?: unknown }).site);
	// The editor's interface language, then the content's (English when unset): labels sit next to the content.
	const text = reader([site.language ?? lang ?? 'en', contentLanguageOf(site)]);
	const { lists, labels: listLabels } = validateLists((raw as { lists?: unknown }).lists, text);
	const media = validateMedia((raw as { media?: unknown }).media);
	const i18n = validateI18n((raw as { i18n?: unknown }).i18n);
	const storage = validateStorage((raw as { storage?: unknown }).storage);
	const writing = validateWriting((raw as { writing?: unknown }).writing);
	const accessibility = validateCheck((raw as { check?: unknown }).check);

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

		const label = text(c.label, `Collection "${name}"`) ?? name;
		const labelIn = perLanguage(c.label, `Collection "${name}"`, 'label');
		const ctx: Ctx = { lists, listLabels, media, storage, text };

		// Feature 022: single pages
		if (c.files !== undefined) {
			if (c.folder !== undefined) {
				throw new ConfigError(`Collection "${name}" has both a folder and files: keep one`);
			}
			if (!Array.isArray(c.files) || c.files.length === 0) {
				throw new ConfigError(`Collection "${name}" needs at least one file`);
			}
			const pageNames = new Set<string>();
			const pages = c.files.map((p: Record<string, unknown>): Page => {
				const pageName = String(p?.name ?? '');
				if (!/^[a-z0-9-]+$/.test(pageName)) {
					throw new ConfigError(`Page name "${pageName}" in collection "${name}" may only use a-z, 0-9 and "-"`);
				}
				if (pageNames.has(pageName)) throw new ConfigError(`Page "${pageName}" is defined twice in collection "${name}"`);
				pageNames.add(pageName);
				const file = cleanFolder(p.file);
				const where = `Page "${pageName}" in collection "${name}"`;
				if (!file) throw new ConfigError(`${where} needs a file`);
				const localized = file.includes(LOCALE);
				if (localized && !i18n) throw new ConfigError(`${where}: the file has {locale}, so set the languages first (i18n: locales)`);
				if (escapesRoot(file)) throw new ConfigError(`${where}: the file must stay inside the content root`);
				if (!/\.(json|ya?ml|md)$/.test(file)) throw new ConfigError(`${where}: the file must end in .json, .yml, .yaml or .md`);
				const fields = parseFields(p.fields, `page "${pageName}" in collection "${name}"`, ctx);
				if (formatOf(file) === 'md' && fields.filter((f) => f.type === 'markdown').length > 1) {
					throw new ConfigError(`${where} can only have one markdown field`);
				}
				return { name: pageName, label: text(p.label, where) ?? pageName, file, fields, ...(localized ? { localized } : {}) };
			});
			for (const f of allFields(pages.flatMap((p: Page) => p.fields))) {
				for (const end of Object.values(f.pinned ?? {})) {
					const target = pages.find((p: Page) => p.name === end.page);
					if (!target) throw new ConfigError(`Field "${f.name}" in collection "${name}" pins the page "${end.page}", which is not one of its pages`);
					Object.assign(end, { collection: name, label: target.label });
				}
			}
			return { name, label, ...(labelIn ? { labelIn } : {}), kind: 'files', folder: '', fields: [], pages };
		}

		const folder = cleanFolder(c.folder);
		if (!folder) throw new ConfigError(`Collection "${name}" needs a folder`);
		// Feature 059: {locale} in the folder, or at the end of the file's name
		const rawSlug = typeof c.slug === 'string' ? c.slug.trim() : c.slug;
		const nameHasLocale = typeof rawSlug === 'string' && rawSlug.includes(LOCALE);
		const layout: 'folder' | 'name' | null = folder.includes(LOCALE) ? 'folder' : nameHasLocale ? 'name' : null;
		if (layout && !i18n) throw new ConfigError(`Collection "${name}" has {locale}, so set the languages first (i18n: locales)`);
		if (folder.includes(LOCALE) && nameHasLocale) throw new ConfigError(`Collection "${name}": put {locale} in the folder or in the slug, not both`);
		if (nameHasLocale && (!rawSlug.endsWith(`.${LOCALE}`) || rawSlug.indexOf(LOCALE) !== rawSlug.length - LOCALE.length)) {
			throw new ConfigError(`Collection "${name}": slug: {locale} goes once, at the end, after a dot, e.g. '{{slug}}.{locale}'`);
		}
		const ownSlug = nameHasLocale ? rawSlug.slice(0, -(LOCALE.length + 1)) : rawSlug;
		if (escapesRoot(folder)) {
			throw new ConfigError(`Collection "${name}" folder must stay inside the content root`);
		}

		const fields = parseFields(c.fields, `collection "${name}"`, ctx);
		if (allFields(fields).some((f) => f.pinned)) {
			throw new ConfigError(`Collection "${name}": only single pages can pin other pages`);
		}
		const extension = entryExtension(c, name);
		if (!extension && fields.filter((f) => f.type === 'markdown').length > 1) {
			throw new ConfigError(`Collection "${name}" can only have one markdown field`);
		}

		const sort = entrySort(c, name, fields);
		const slug = slugPattern(ownSlug === '{{slug}}' && nameHasLocale ? undefined : ownSlug, name, fields);
		const frontmatter = entryFrontmatter(c, name, extension);
		const localized = layout && i18n ? { layout, locales: i18n.locales, default: i18n.default } : undefined;
		return { name, label, ...(labelIn ? { labelIn } : {}), kind: 'folder', folder, fields, ...(extension ? { extension } : {}), ...(sort ? { sort } : {}), ...(slug ? { slug } : {}), ...(frontmatter ? { frontmatter } : {}), ...(localized ? { localized } : {}) };
	});

	// Feature 019: a reference points to a collection that exists (anywhere, nested too)
	for (const c of collections) {
		for (const f of allFields([...c.fields, ...(c.pages ?? []).flatMap((p) => p.fields)])) {
			if (f.type !== 'reference') continue;
			const target = collections.find((t) => t.name === f.collection);
			if (!target) {
				throw new ConfigError(
					`Field "${f.name}" in collection "${c.name}" points to the collection "${f.collection}", which is not defined`
				);
			}
			if (target.kind !== 'folder') {
				throw new ConfigError(`Field "${f.name}" in collection "${c.name}" points to "${f.collection}", which has single pages, not entries`);
			}
			f.collectionLabel = target.label;
		}
	}

	return {
		collections,
		lists,
		...(Object.keys(listLabels).length ? { listLabels } : {}),
		site,
		...(media ? { media } : {}),
		...(i18n ? { i18n } : {}),
		...(storage ? { storage } : {}),
		...(writing ? { writing } : {}),
		...(accessibility === 'error' ? { accessibility } : {})
	};
}

/** Feature 047: the content's language, English when the site doesn't say */
export const DEFAULT_CONTENT_LANGUAGE = 'en';
export const contentLanguageOf = (site: Site) => site.contentLanguage ?? DEFAULT_CONTENT_LANGUAGE;

/** Feature 045: what an entry page needs, or null when the site has writing patterns off */
export function writingFor(config: Config, file: string) {
	const w = config.writing;
	// Feature 046: without its own language, the site's content language when patterns exist for it
	const base = config.site.contentLanguage?.split('-')[0];
	const language = w?.language ?? ((WRITING_LANGS as readonly string[]).includes(base ?? '') ? (base as WritingLang) : null);
	return w?.check ? { config: { language, off: w.off, phrases: w.phrases }, file } : null;
}

/** Feature 057: `check: { accessibility: note | error }` */
function validateCheck(raw: unknown): 'note' | 'error' {
	if (raw == null) return 'note';
	const a = (raw as { accessibility?: unknown }).accessibility;
	if (typeof raw !== 'object' || (a !== undefined && a !== 'note' && a !== 'error')) throw new ConfigError('check.accessibility must be note or error');
	return a === 'error' ? 'error' : 'note';
}

/** Feature 045: `writing: { check, language, off, phrases }` */
function validateWriting(raw: unknown): Writing | undefined {
	if (raw === undefined || raw === null) return undefined;
	if (typeof raw !== 'object' || Array.isArray(raw)) throw new ConfigError('writing must be a group of settings (check, language, off, phrases)');
	const w = raw as { check?: unknown; language?: unknown; off?: unknown; phrases?: unknown };
	if (w.check !== undefined && typeof w.check !== 'boolean') throw new ConfigError('writing.check must be true or false');
	if (w.language != null && !(WRITING_LANGS as readonly unknown[]).includes(w.language)) {
		throw new ConfigError(`writing.language must be ${WRITING_LANGS.join(', ')}`);
	}
	if (w.off != null && !Array.isArray(w.off)) throw new ConfigError('writing.off must be a list of pattern names');
	const off = ((w.off as unknown[]) ?? []).map(String);
	const unknown = off.find((id) => !(RULE_IDS as readonly string[]).includes(id));
	if (unknown) throw new ConfigError(`writing.off: "${unknown}" is not a pattern. Use ${RULE_IDS.filter((r) => r !== 'own').join(', ')}`);
	if (w.phrases != null && !Array.isArray(w.phrases)) throw new ConfigError('writing.phrases must be a list');
	const phrases = ((w.phrases as unknown[]) ?? []).map((p) => {
		if (typeof p === 'string' && p.trim()) return { text: p.trim() };
		const o = p as { text?: unknown; tip?: unknown };
		if (o && typeof o === 'object' && typeof o.text === 'string' && o.text.trim()) {
			return { text: o.text.trim(), ...(typeof o.tip === 'string' && o.tip.trim() ? { tip: o.tip.trim() } : {}) };
		}
		throw new ConfigError('Each of writing.phrases is a phrase, or { text, tip }');
	});
	return { check: w.check === true, language: (w.language as WritingLang) ?? null, off, phrases };
}

interface Ctx {
	lists: Record<string, string[]>;
	listLabels: Record<string, Record<string, string>>;
	media?: Media;
	storage?: Storage;
	text: Text;
}

/** Feature 051: a text, or one text per language read in the reader's language; undefined when missing */
type Text = (raw: unknown, where: string, key?: string) => string | undefined;

const PER_LANGUAGE = '{ en: Title, es: Título }';

/** Feature 051: `{ en: Title, es: Título }`, checked; null for a plain text */
function perLanguage(raw: unknown, where: string, key: string): Record<string, string> | null {
	if (raw === null || typeof raw !== 'object' || raw instanceof Date) return null;
	const entries = Array.isArray(raw) ? [] : Object.entries(raw);
	if (!entries.length || entries.some(([code, value]) => !LANG_CODE.test(code) || typeof value !== 'string')) {
		throw new ConfigError(`${where}: ${key} is a text, or one text per language like ${PER_LANGUAGE}`);
	}
	return Object.fromEntries(entries.map(([code, value]) => [code, (value as string).trim()]));
}

/** Feature 051: the first wanted language the map has (`es-AR` stands in for `es`), else its first text */
export function inLanguage(map: Record<string, string>, wanted: (string | null)[]): string {
	const codes = Object.keys(map);
	for (const lang of wanted) {
		if (!lang) continue;
		// An exact key, then the language without its region (es-AR finds es); never es finding es-AR.
		const base = lang.split('-')[0];
		const code = codes.find((c) => c.toLowerCase() === lang.toLowerCase()) ?? (base !== lang ? codes.find((c) => c.toLowerCase() === base.toLowerCase()) : undefined);
		if (code) return map[code];
	}
	return map[codes[0]];
}

function reader(wanted: (string | null)[]): Text {
	return (raw, where, key = 'label') => {
		const map = perLanguage(raw, where, key);
		if (map) return inLanguage(map, wanted);
		return raw == null ? undefined : String(raw);
	};
}

/** Every field, the ones inside groups, items and sections too. */
export function allFields(fields: Field[]): Field[] {
	return fields.flatMap((f) => [f, ...allFields(f.fields ?? []), ...(f.types ?? []).flatMap((t) => allFields(t.fields))]);
}

/** A list of field definitions (a collection's, a page's, or a group's, item's or section's). */
function parseFields(raw: unknown, owner: string, ctx: Ctx): Field[] {
	if (!Array.isArray(raw) || raw.length === 0) {
		throw new ConfigError(`${owner[0].toUpperCase()}${owner.slice(1)} needs at least one field`);
	}
	const name = owner;
	const { media, storage } = ctx;
	const lists = ctx.lists;
	const fieldNames = new Set<string>();
	return raw.map((f: Record<string, unknown>): Field => {
			const fieldName = String(f?.name ?? '');
			if (!fieldName) throw new ConfigError(`A field in ${name} has no name`);
			if (!/^[A-Za-z0-9_-]+$/.test(fieldName)) {
				throw new ConfigError(
					`Field name "${fieldName}" in ${name} may only use letters, digits, "_" and "-"`
				);
			}
			if (fieldNames.has(fieldName)) {
				throw new ConfigError(`Field "${fieldName}" is defined twice in ${name}`);
			}
			fieldNames.add(fieldName);
			const type = String(f.type ?? 'string');
			if (!FIELD_TYPES.includes(type as FieldType)) {
				throw new ConfigError(`Field "${fieldName}" in ${name} has unknown type "${type}"`);
			}
			const where = `Field "${fieldName}" in ${name}`;
			const labelIn = perLanguage(f.label, where, 'label');
			const field: Field = {
				name: fieldName,
				label: ctx.text(f.label, where) ?? fieldName,
				...(labelIn ? { labelIn } : {}),
				type: type as FieldType,
				required: f.required === true && type !== 'boolean'
			};
			if (type === 'select') {
				if (typeof f.options === 'string') {
					if (!lists[f.options]) {
						throw new ConfigError(`${where} uses the list "${f.options}", which is not defined`);
					}
					field.options = lists[f.options];
					field.list = f.options;
					if (ctx.listLabels[f.options]) field.labels = ctx.listLabels[f.options];
				} else if (Array.isArray(f.options) && f.options.length > 0) {
					const read = options(f.options, where, ctx.text);
					field.options = read.values;
					if (read.labels) field.labels = read.labels;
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
			if (f.storage !== undefined) {
				if (type !== 'file' && type !== 'image') throw new ConfigError(`${where}: only file and image fields can go to the bucket`);
				if (f.storage === 'bucket') {
					if (!storage) throw new ConfigError(`${where} goes to the bucket: set it first (storage: bucket, public_url…)`);
					field.bucket = true;
				} else if (f.storage !== 'repository') throw new ConfigError(`${where}: storage is bucket or repository`);
			}
			if (f.editor !== undefined) {
				if (type !== 'markdown' || f.editor !== 'plain') throw new ConfigError(`${where}: editor: plain is for markdown fields`);
				field.editor = 'plain';
			}
			if (f.inline !== undefined && f.inline !== false) {
				if (type !== 'markdown' || f.inline !== true) throw new ConfigError(`${where}: inline: true is for markdown fields`);
				field.inline = true;
			}
			if (f.badge !== undefined && f.badge !== false) field.badge = readBadge(f.badge, field, where, ctx.text);
			if (type === 'image' && !field.bucket) {
				if (!media) {
					throw new ConfigError(
						`${name[0].toUpperCase()}${name.slice(1)} has an image field: set the media folder in Settings (media: folder and url)`
					);
				}
				field.preview = f.preview === true;
			}
			// Feature 057
			if (f.alt !== undefined && f.alt !== false) {
				if (type !== 'image') throw new ConfigError(`${where}: alt is for image fields`);
				if (f.alt !== true && f.alt !== 'required') throw new ConfigError(`${where}: alt is true, false or required`);
				field.alt = f.alt;
			}
			// Feature 022
			if (type === 'file') {
				if (!media && !field.bucket) {
					throw new ConfigError(`${name[0].toUpperCase()}${name.slice(1)} has a file field: set the media folder in Settings (media: folder and url)`);
				}
				if (f.accept !== undefined) field.accept = String(f.accept).trim();
			}
			if (type === 'number') {
				for (const key of ['min', 'max', 'step'] as const) {
					if (f[key] === undefined) continue;
					if (typeof f[key] !== 'number' || !Number.isFinite(f[key])) throw new ConfigError(`${where}: ${key} must be a number`);
					field[key] = f[key] as number;
				}
				if (field.step !== undefined && field.step <= 0) throw new ConfigError(`${where}: step must be more than 0`);
				if (field.min !== undefined && field.max !== undefined && field.min > field.max) {
					throw new ConfigError(`${where}: min is more than max`);
				}
			}
			if (type === 'object') {
				field.fields = parseFields(f.fields, `the group "${fieldName}"`, ctx);
			}
			// Feature 055
			for (const [key, prop] of [['max_length', 'maxLength'], ['min_length', 'minLength']] as const) {
				if (f[key] === undefined || f[key] === null) continue;
				if (type !== 'string' && type !== 'text') throw new ConfigError(`${where}: max_length and min_length are for string and text fields`);
				if (!Number.isInteger(f[key]) || (f[key] as number) < 1) throw new ConfigError(`${where}: ${key} must be a whole number above 0`);
				field[prop] = f[key] as number;
			}
			if (field.minLength !== undefined && field.maxLength !== undefined && field.minLength > field.maxLength) {
				throw new ConfigError(`${where}: min_length is more than max_length`);
			}
			if (f.hard_limit !== undefined && f.hard_limit !== false) {
				if (f.hard_limit !== true) throw new ConfigError(`${where}: hard_limit is true or false`);
				if (field.maxLength === undefined && field.minLength === undefined) throw new ConfigError(`${where}: hard_limit needs max_length or min_length`);
				field.hardLimit = true;
			}
			// Feature 035
			if (f.side !== undefined && f.side !== false) {
				if (type !== 'object' || f.side !== true) throw new ConfigError(`${where}: side: true is for groups (type: object)`);
				field.side = true;
			}
			if (type === 'object' && f.preview !== undefined && f.preview !== false) {
				if (f.preview !== 'search') throw new ConfigError(`${where}: the only preview for a group is "search"`);
				if (!field.fields?.some((x) => x.name === 'title' || x.name === 'description')) {
					throw new ConfigError(`${where}: preview: search needs a title or description field in the group`);
				}
				field.searchPreview = true;
			}
			if (type === 'list') {
				if ([f.fields, f.types, f.field].filter((x) => x !== undefined).length > 1) throw new ConfigError(`${where} has more than one of fields, types and field: keep one`);
				if (f.field !== undefined) {
					// Feature 026: a list of plain values
					const [child] = parseFields([f.field], `the list "${fieldName}"`, ctx);
					if (STRUCTURE_TYPES.includes(child.type) || child.type === 'markdown') throw new ConfigError(`${where}: the field of a list of values can't be a ${child.type}`);
					field.fields = [child];
					field.single = true;
				} else if (f.types !== undefined) {
					if (!Array.isArray(f.types) || f.types.length === 0) throw new ConfigError(`${where} needs at least one type`);
					const typeNames = new Set<string>();
					field.types = f.types.map((t: Record<string, unknown>): ItemType => {
						const typeName = String(t?.name ?? '');
						if (!/^[A-Za-z0-9_-]+$/.test(typeName)) {
							throw new ConfigError(`A type in ${where.toLowerCase()} needs a name of letters, digits, "_" and "-"`);
						}
						if (typeNames.has(typeName)) throw new ConfigError(`${where} has the type "${typeName}" twice`);
						typeNames.add(typeName);
						const fields = Array.isArray(t.fields) && t.fields.length ? parseFields(t.fields, `the type "${typeName}"`, ctx) : [];
						if (fields.some((x) => x.name === 'type')) throw new ConfigError(`The type "${typeName}" can't have a field named "type"`);
						let look: BlockLook | undefined;
						if (t.look !== undefined) {
							if (!LOOKS.includes(t.look as BlockLook)) throw new ConfigError(`The type "${typeName}" in ${where.toLowerCase()}: look must be one of ${LOOKS.join(', ')}`);
							look = t.look as BlockLook;
						}
						const label = ctx.text(t.label, `The type "${typeName}" in ${where.toLowerCase()}`) ?? typeName;
						return { name: typeName, label, fields, ...(t.summary ? { summary: String(t.summary) } : {}), ...(look ? { look } : {}) };
					});
				} else {
					field.fields = parseFields(f.fields, `the list "${fieldName}"`, ctx);
				}
				if (f.summary) field.summary = String(f.summary);
				if (f.pinned !== undefined) {
					const p = (typeof f.pinned === 'object' && f.pinned) || {};
					const ends = Object.entries(p as Record<string, unknown>);
					if (!ends.length || ends.some(([k]) => k !== 'first' && k !== 'last')) {
						throw new ConfigError(`${where}: pinned takes first and last, e.g. pinned: { first: hero, last: footer }`);
					}
					// the pages are checked, and their labels filled in, once the collection is read
					field.pinned = Object.fromEntries(ends.map(([k, v]) => [k, { collection: '', page: String(v), label: '' }]));
				}
				if (f.label_singular) field.labelSingular = ctx.text(f.label_singular, where, 'label_singular');
				// Feature 026
				if (f.allow_add === false) field.fixed = true;
				for (const key of ['min', 'max'] as const) {
					if (f[key] === undefined) continue;
					if (typeof f[key] !== 'number' || !Number.isInteger(f[key]) || (f[key] as number) < 0) throw new ConfigError(`${where}: ${key} must be a whole number`);
					field[key] = f[key] as number;
				}
				if (field.min !== undefined && field.max !== undefined && field.min > field.max) throw new ConfigError(`${where}: min is more than max`);
			}
			// Feature 061
			if (type === 'list') {
				const rules = readRules(f, field, where);
				if (rules) field.rules = rules;
			}
			if (f.hint !== undefined && f.hint !== null) field.hint = ctx.text(f.hint, where, 'hint');
			if (f.translate !== undefined) {
				if (typeof f.translate !== 'boolean') throw new ConfigError(`${where}: translate must be true or false`);
				if (!f.translate) field.translate = false;
			}
			if (f.default !== undefined) field.default = checkDefault(field, f.default, where);
			return field;
		});
}

/** Feature 061: `look: rules` with `when` and `falls_through`, checked against the list's own fields */
function readRules(f: Record<string, unknown>, field: Field, where: string): RulesLook | undefined {
	if (f.look === undefined || f.look === null) {
		if (f.when !== undefined || f.falls_through !== undefined) throw new ConfigError(`${where}: when and falls_through are for look: rules`);
		return undefined;
	}
	if (f.look !== 'rules') throw new ConfigError(`${where}: the only look for a list is rules`);
	if (!field.fields || field.single) throw new ConfigError(`${where}: look: rules is for a list with fields`);
	const names = Array.isArray(f.when) ? f.when.map(String) : [];
	if (!names.length) throw new ConfigError(`${where}: look: rules needs when, e.g. when: [season, weather]`);
	if (names.length > 4) throw new ConfigError(`${where}: when takes at most 4 fields`);
	let cases = 1;
	for (const [i, name] of names.entries()) {
		const condition = field.fields.find((x) => x.name === name);
		if (!condition) throw new ConfigError(`${where}: when names "${name}", which isn't a field of its items`);
		if (condition.type !== 'select') throw new ConfigError(`${where}: when names "${name}", which isn't a choice (type: select)`);
		if (names.indexOf(name) !== i) throw new ConfigError(`${where}: when names "${name}" twice`);
		cases *= condition.options!.length;
	}
	if (cases > MAX_RULE_CASES) throw new ConfigError(`${where}: when makes ${cases} cases; the most is ${MAX_RULE_CASES}`);
	const rules: RulesLook = { when: names };
	if (f.falls_through !== undefined && f.falls_through !== null) {
		const map = typeof f.falls_through === 'object' && !Array.isArray(f.falls_through) ? Object.entries(f.falls_through as Record<string, unknown>) : [];
		if (!map.length) throw new ConfigError(`${where}: falls_through takes a field and its options, e.g. falls_through: { state: [maybe] }`);
		rules.fallsThrough = {};
		for (const [name, raw] of map) {
			const choice = field.fields.find((x) => x.name === name);
			if (!choice || choice.type !== 'select' || choice.multiple) {
				throw new ConfigError(`${where}: falls_through names "${name}", which isn't a choice of one (type: select, without multiple)`);
			}
			const values = (Array.isArray(raw) ? raw : [raw]).map(String);
			const unknown = values.find((v) => !choice.options!.includes(v));
			if (!values.length || unknown !== undefined) throw new ConfigError(`${where}: falls_through: "${unknown ?? ''}" isn't an option of "${name}"`);
			rules.fallsThrough[name] = values;
		}
	}
	return rules;
}

const DATE_VALUE = /^\d{4}-\d{2}-\d{2}$/;
/** Feature 044: a date and time, with seconds and an offset or without */
export const DATETIME_VALUE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/;

/** Feature 022: a default must be a value the field could hold. */
function checkDefault(field: Field, value: unknown, where: string): unknown {
	const bad = (what: string) => new ConfigError(`${where}: the default must be ${what}`);
	switch (field.type) {
		case 'boolean':
			if (typeof value !== 'boolean') throw bad('true or false');
			return value;
		case 'number':
			if (typeof value !== 'number') throw bad('a number');
			return value;
		case 'date': {
			const text = value instanceof Date ? value.toISOString().slice(0, 10) : String(value);
			if (!DATE_VALUE.test(text)) throw bad('a date (YYYY-MM-DD)');
			return text;
		}
		case 'datetime': {
			const text = value instanceof Date ? value.toISOString().slice(0, 19) : String(value);
			if (!DATETIME_VALUE.test(text)) throw bad('a date and time (YYYY-MM-DDTHH:MM)');
			return text;
		}
		case 'select':
			if (field.multiple) {
				if (!Array.isArray(value) || value.some((v) => !field.options?.includes(String(v)))) throw bad('a list of its options');
				return value.map(String);
			}
			if (!field.options?.includes(String(value))) throw bad('one of its options');
			return String(value);
		case 'object':
		case 'list':
			if (field.type === 'list' ? !Array.isArray(value) : typeof value !== 'object' || Array.isArray(value)) {
				throw bad(field.type === 'list' ? 'a list' : 'a set of fields');
			}
			return value;
		default:
			return String(value);
	}
}

/** A language code: `en`, `pt-BR`, `ku-Arab` */
const LANG_CODE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;

/** Feature 024: `i18n: { locales: [en, de], default: en }` */
function validateI18n(raw: unknown): I18n | undefined {
	if (raw == null) return undefined;
	const r = (typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as { locales?: unknown; default?: unknown };
	if (!Array.isArray(r.locales) || r.locales.length < 2) throw new ConfigError('i18n needs at least two locales, e.g. locales: [en, de]');
	const locales = r.locales.map((l) => String(l ?? '').trim());
	const bad = locales.find((l) => !LANG_CODE.test(l));
	if (bad !== undefined) throw new ConfigError(`i18n: "${bad}" is not a language code like en, de or pt-BR`);
	const twice = locales.find((l, i) => locales.indexOf(l) !== i);
	if (twice) throw new ConfigError(`i18n lists "${twice}" twice`);
	const fallback = r.default == null ? locales[0] : String(r.default).trim();
	if (!locales.includes(fallback)) throw new ConfigError(`i18n: the default "${fallback}" is not one of the locales`);
	return { locales, default: fallback };
}

function validateSite(raw: unknown): Site {
	const site = (raw ?? {}) as {
		live_reload?: unknown;
		demo?: unknown;
		theme?: unknown;
		appearance?: unknown;
		layout?: unknown;
		language?: unknown;
		content_language?: unknown;
	};
	const live = site.live_reload;
	if (live !== undefined && typeof live !== 'boolean') {
		throw new ConfigError('site.live_reload must be true or false');
	}
	if (site.demo !== undefined && typeof site.demo !== 'boolean') {
		throw new ConfigError('site.demo must be true or false');
	}
	if (site.language != null && !isLang(site.language)) {
		throw new ConfigError(`site.language must be ${LANGS.join(', ')}`);
	}
	const content = site.content_language == null ? null : String(site.content_language).trim();
	if (content !== null && !LANG_CODE.test(content)) {
		throw new ConfigError(`site.content_language: "${content}" is not a language code like ar, he or pt-BR`);
	}
	return {
		liveReload: live === true,
		demo: site.demo === true,
		language: isLang(site.language) ? site.language : null,
		contentLanguage: content,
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

/**
 * Feature 037: `extension: json | yml | yaml` (or Sveltia's `format`) for a folder of
 * JSON or YAML entries; undefined for Markdown.
 */
function entryExtension(c: Record<string, unknown>, name: string): Collection['extension'] {
	if (c.extension !== undefined) {
		const ext = String(c.extension).trim().replace(/^\./, '');
		if (!['md', 'json', 'yml', 'yaml'].includes(ext)) {
			throw new ConfigError(`Collection "${name}": the extension must be md, json, yml or yaml`);
		}
		return ext === 'md' ? undefined : (ext as Collection['extension']);
	}
	const format = String(c.format ?? '').trim();
	return format === 'json' || format === 'yml' || format === 'yaml' ? format : undefined;
}

/** Feature 052: `frontmatter: yaml | toml | json`, or Decap's `format: toml-frontmatter` */
function entryFrontmatter(c: Record<string, unknown>, name: string, extension: Collection['extension']): Collection['frontmatter'] {
	const decap = /^(yaml|toml|json)-frontmatter$/.exec(String(c.format ?? '').trim())?.[1];
	if (c.frontmatter === undefined && !decap) return undefined;
	const value = c.frontmatter === undefined ? decap : String(c.frontmatter).trim().toLowerCase();
	if (value !== 'yaml' && value !== 'toml' && value !== 'json') throw new ConfigError(`Collection "${name}": frontmatter must be yaml, toml or json`);
	if (extension) throw new ConfigError(`Collection "${name}": frontmatter is for Markdown entries, and these are ${extension} files`);
	return value;
}

/**
 * Feature 043: `sort: { field: date, order: desc }`, or `sort: title` for A–Z.
 * Sveltia's `sortable_fields: { default: { field, direction } }` works too.
 */
function entrySort(c: Record<string, unknown>, name: string, fields: Field[]): EntrySort | undefined {
	let raw = c.sort;
	if (raw == null) {
		const sveltia = (c.sortable_fields as { default?: { field?: unknown; direction?: unknown } } | undefined)?.default;
		if (!sveltia || typeof sveltia !== 'object') return undefined;
		raw = { field: sveltia.field, order: /^desc/i.test(String(sveltia.direction ?? '')) ? 'desc' : 'asc' };
	}
	const r = (typeof raw === 'string' ? { field: raw } : raw) as { field?: unknown; order?: unknown };
	const where = `Collection "${name}": sort`;
	if (typeof r !== 'object' || Array.isArray(r) || typeof r.field !== 'string' || !r.field.trim()) {
		throw new ConfigError(`${where} needs a field, e.g. sort: { field: date, order: desc }`);
	}
	const fieldName = r.field.trim();
	const field = fields.find((f) => f.name === fieldName);
	if (!field) throw new ConfigError(`${where}: there is no field "${r.field}"`);
	if (!SORTABLE_TYPES.includes(field.type)) {
		throw new ConfigError(`${where}: "${field.name}" is a ${field.type} field; sort by a text, number, date, choice or yes/no field`);
	}
	if (field.type === 'select' && field.multiple) throw new ConfigError(`${where}: "${field.name}" holds several choices, so it can't order the list`);
	const order = r.order == null ? 'asc' : String(r.order).trim();
	if (order !== 'asc' && order !== 'desc') throw new ConfigError(`${where}: the order must be asc or desc`);
	return { field: field.name, order };
}

/**
 * Feature 043: `slug: '{{year}}-{{month}}-{{day}}-{{slug}}'`, Decap's and Sveltia's syntax.
 * Only `{{…}}` and letters, digits, "-" and "_" between them, so the name stays one
 * file in the folder (FR-011).
 */
function slugPattern(raw: unknown, name: string, fields: Field[]): string | undefined {
	if (raw == null || raw === '') return undefined;
	const where = `Collection "${name}": slug`;
	if (typeof raw !== 'string') throw new ConfigError(`${where} must be a text like '{{year}}-{{month}}-{{day}}-{{slug}}'`);
	const pattern = raw.trim();
	const tokens = [...pattern.matchAll(/\{\{\s*([^}]*?)\s*\}\}/g)].map((m) => m[1]);
	if (!tokens.length) throw new ConfigError(`${where} needs at least one {{…}}, e.g. {{slug}}`);
	for (const token of tokens) {
		const field = token.startsWith('fields.') ? token.slice('fields.'.length) : null;
		if (field !== null) {
			if (!fields.some((f) => f.name === field)) throw new ConfigError(`${where}: there is no field "${field}"`);
		} else if (!(SLUG_VARIABLES as readonly string[]).includes(token)) {
			throw new ConfigError(`${where}: {{${token}}} is unknown; use ${SLUG_VARIABLES.map((v) => `{{${v}}}`).join(', ')} or {{fields.name}}`);
		}
	}
	const rest = pattern.replace(/\{\{[^}]*\}\}/g, '');
	if (!/^[A-Za-z0-9_-]*$/.test(rest)) throw new ConfigError(`${where}: between the {{…}} only letters, digits, "-" and "_"`);
	return pattern;
}

/** A folder inside the content root, without leading "./" or trailing "/". */
export function cleanFolder(value: unknown): string {
	return typeof value === 'string' ? value.trim().replace(/^\.?\/+|\/+$/g, '') : '';
}

const escapesRoot = (folder: string) => folder.split(/[\\/]/).includes('..');

/**
 * Options are strings; YAML numbers (2024) become "2024". No duplicates.
 * Feature 026: `{ label: Left (-4°), value: '-4' }` stores the value and shows the label.
 */
function options(raw: unknown[], where: string, text: Text): { values: string[]; labels?: Record<string, string> } {
	const labels: Record<string, string> = {};
	const out = raw.map((o) => {
		if (o && typeof o === 'object' && !Array.isArray(o)) {
			const { label, value } = o as { label?: unknown; value?: unknown };
			const v = String(value ?? '').trim();
			// Feature 051: one label per language
			const shown = text(label, where, "an option's label")?.trim();
			if (v && shown) labels[v] = shown;
			return v;
		}
		return String(o ?? '').trim();
	});
	if (out.some((o) => !o)) throw new ConfigError(`${where} has an empty option`);
	const twice = out.find((o, i) => out.indexOf(o) !== i);
	if (twice) throw new ConfigError(`${where} lists "${twice}" twice`);
	return Object.keys(labels).length ? { values: out, labels } : { values: out };
}

function validateLists(raw: unknown, text: Text): { lists: Record<string, string[]>; labels: Record<string, Record<string, string>> } {
	if (raw == null) return { lists: {}, labels: {} };
	if (typeof raw !== 'object' || Array.isArray(raw)) {
		throw new ConfigError('lists must map names to lists of options');
	}
	const lists: Record<string, string[]> = {};
	const labels: Record<string, Record<string, string>> = {};
	for (const [name, items] of Object.entries(raw)) {
		if (!/^[a-z0-9_-]+$/.test(name)) {
			throw new ConfigError(`List name "${name}" may only use a-z, 0-9, "_" and "-"`);
		}
		if (!Array.isArray(items) || items.length === 0) {
			throw new ConfigError(`The list "${name}" needs at least one item`);
		}
		const read = options(items, `The list "${name}"`, text);
		lists[name] = read.values;
		if (read.labels) labels[name] = read.labels;
	}
	return { lists, labels };
}

function validateMedia(raw: unknown): Media | undefined {
	if (raw == null) return undefined;
	const m = raw as { folder?: unknown; url?: unknown; transform?: unknown };
	const folder = cleanFolder(m.folder);
	if (!folder) throw new ConfigError('media needs a folder, e.g. public/media');
	if (escapesRoot(folder)) throw new ConfigError('The media folder must stay inside the content root');
	const url = typeof m.url === 'string' ? m.url.trim().replace(/\/+$/, '') : undefined;
	if (url === undefined || !(url === '' || url.startsWith('/') || /^https?:\/\//.test(url))) {
		throw new ConfigError('The media URL must start with "/" or "https://", e.g. /media');
	}
	return { folder, url, ...(m.transform != null ? { transform: validateTransform(m.transform) } : {}) };
}

/**
 * Feature 025:
 *   storage: { account_id: …, bucket: keenan-music, public_url: https://media.example.com, prefix: assets/songs/ }
 * `account_id` is Cloudflare R2's; any other S3 service gives `endpoint` (and `region`).
 */
function validateStorage(raw: unknown): Storage | undefined {
	if (raw == null) return undefined;
	const s = (typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
	const text = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '');
	const bucket = text(s.bucket);
	if (!/^[a-z0-9][a-z0-9.-]{1,62}$/.test(bucket)) throw new ConfigError('storage needs its bucket name, e.g. bucket: my-files');
	let endpoint = text(s.endpoint).replace(/\/+$/, '');
	const account = text(s.account_id);
	if (!endpoint && account) {
		if (!/^[a-f0-9]{32}$/.test(account)) throw new ConfigError('storage: account_id is the 32-character Cloudflare account ID');
		const eu = s.jurisdiction === 'eu' ? '.eu' : '';
		endpoint = `https://${account}${eu}.r2.cloudflarestorage.com`;
	}
	if (!/^https?:\/\/[^/]+$/.test(endpoint)) throw new ConfigError('storage needs account_id (Cloudflare R2) or endpoint, e.g. endpoint: https://s3.eu-central-1.amazonaws.com');
	const publicUrl = text(s.public_url).replace(/\/+$/, '');
	// Feature 038: a private bucket has no public address
	if (s.private !== undefined && typeof s.private !== 'boolean') throw new ConfigError('storage: private must be true or false');
	const isPrivate = s.private === true;
	if (isPrivate && publicUrl) throw new ConfigError('storage: a private bucket has no public_url; remove it, or remove private: true');
	if (!isPrivate && !/^https?:\/\/[^/]+/.test(publicUrl)) {
		throw new ConfigError('storage needs the public_url the site serves the files from, e.g. https://media.example.com, or private: true for files the site hands out itself');
	}
	const prefix = text(s.prefix).replace(/^\/+/, '');
	if (prefix.split('/').includes('..')) throw new ConfigError('storage: the prefix must not contain ".."');
	const maxMb = s.max_size_mb ?? 500;
	if (typeof maxMb !== 'number' || !(maxMb > 0) || maxMb > 5000) throw new ConfigError('storage: max_size_mb must be a number of megabytes up to 5000');
	return {
		endpoint,
		bucket,
		region: text(s.region) || (account ? 'auto' : 'us-east-1'),
		publicUrl,
		...(isPrivate ? { private: true as const } : {}),
		prefix: prefix && !prefix.endsWith('/') ? `${prefix}/` : prefix,
		maxSize: Math.round(maxMb * 1024 * 1024)
	};
}

/** Feature 022 (FR-2207) */
function validateTransform(raw: unknown): Transform {
	const t = (typeof raw === 'object' && raw ? raw : {}) as Record<string, unknown>;
	const format = t.format ?? 'webp';
	if (format !== 'webp') throw new ConfigError('media transform: format can only be webp');
	const quality = t.quality ?? 85;
	if (typeof quality !== 'number' || !Number.isInteger(quality) || quality < 1 || quality > 100) {
		throw new ConfigError('media transform: quality must be a whole number from 1 to 100');
	}
	const maxSize = t.max_size ?? 2000;
	if (typeof maxSize !== 'number' || !Number.isInteger(maxSize) || maxSize < 100 || maxSize > 10000) {
		throw new ConfigError('media transform: max_size must be a whole number of pixels from 100 to 10000');
	}
	return { format, quality, maxSize };
}

/** Feature 032: `badge` on a yes/no or choice field. */
function readBadge(raw: unknown, field: Field, where: string, text: Text): Badge {
	if (field.type === 'boolean') {
		if (raw === true) return {};
		if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
			const { yes, no, ...rest } = raw as Record<string, unknown>;
			// Feature 051: a text, or one per language
			const isText = (v: unknown) => v === undefined || typeof v === 'string' || (!!v && typeof v === 'object' && !Array.isArray(v));
			if (Object.keys(rest).length || !isText(yes) || !isText(no)) {
				throw new ConfigError(`${where}: badge takes true or { yes, no }`);
			}
			const y = text(yes, where, 'badge yes');
			const n = text(no, where, 'badge no');
			return { ...(y ? { yes: y } : {}), ...(n ? { no: n } : {}) };
		}
		throw new ConfigError(`${where}: badge takes true or { yes, no }`);
	}
	if (field.type === 'select') {
		if (raw === true) return {};
		if (Array.isArray(raw) && raw.length) {
			// an option may be named by its value or by its label (feature 026)
			const byLabel = new Map(Object.entries(field.labels ?? {}).map(([v, l]) => [l, v]));
			const values = raw.map((v) => (field.options?.includes(String(v)) ? String(v) : (byLabel.get(String(v)) ?? String(v))));
			const unknown = values.filter((v) => !field.options?.includes(v));
			if (unknown.length) throw new ConfigError(`${where}: badge names ${unknown.map((v) => `"${v}"`).join(', ')}, which is not one of its options`);
			return { values };
		}
		throw new ConfigError(`${where}: badge takes true or a list of its options`);
	}
	throw new ConfigError(`${where}: badge is for yes/no and choice fields`);
}
