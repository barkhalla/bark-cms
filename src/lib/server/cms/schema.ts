import { stringifyLike } from './yaml-style.ts';
import { isLang, LANG_NAMES, translate, translator, type Key, type Lang, type Params, type T } from '../../ui/index.ts';
import { isMap, isSeq, parseDocument, type Document, type YAMLMap, type YAMLSeq } from 'yaml';
import { CONFIG_FILE, ConfigError, DEFAULT_CONTENT_LANGUAGE, DEFAULT_LOOK, RESERVED, LOCALE, inLocale, validateConfig, type Collection, type Config, type FieldType, type Look, type Writing } from './config';
import { ConflictError, joinPath, type Change, type Expect, type Files } from './files';
import { entryFiles, entrySlug, hasBody, parseEntry, serializeEntry } from './entries';
import { slugify } from './slug';

export type SchemaResult = { ok: true; name?: string } | { ok: false; error: string };

export interface SchemaOptions {
	/** Version the editor saw when the page was loaded (FR-111). */
	version?: string;
	/** Required for removals (FR-106). */
	confirmed?: boolean;
}

export interface FieldInput {
	label?: string;
	name?: string;
	type?: FieldType;
	required?: boolean;
	/** select (feature 008): the options, or the name of a shared list */
	options?: string[] | string;
	/** select, reference: several values */
	multiple?: boolean;
	/** reference (feature 019): the collection it points to */
	collection?: string;
	/** image (feature 009): miniature in the entry list */
	preview?: boolean;
	/** boolean, select (feature 032): a badge in the entry list */
	badge?: boolean;
	/** string, text (feature 055): null removes the limit */
	minLength?: number | null;
	maxLength?: number | null;
	hardLimit?: boolean;
	/** image (feature 057): ask for alternative text, require it, or not */
	alt?: boolean | 'required';
}

/** Thrown inside an operation to stop it with a message for the editor (feature 029: a key, translated when returned). */
class Refused extends Error {
	constructor(
		readonly key: Key,
		readonly params: Params = {}
	) {
		super(translate('en', key, params));
	}
}

export const CONFLICT =
	'The configuration was changed elsewhere — reload to see the latest version';

/** "Steam link" → "steam_link" */
export function fieldKey(label: string): string {
	return slugify(label, true).replace(/-/g, '_');
}

/** Content changes an operation needs besides the config (key renames, folder moves). */
type SideEffect = () => Promise<{ changes: Change[]; expect: Expect }>;

/**
 * Edits bark.config.yml as a YAML *document*, so comments and formatting of
 * untouched lines survive (FR-110). Every change runs through `apply`:
 * version check → change → validate → content changes → ONE commit.
 */
export class SchemaEditor {
	/** Feature 029: `lang` is the browser's language; the site's language (site.language) comes first */
	constructor(
		readonly files: Files,
		readonly lang: Lang | null = null
	) {}

	/** Feature 029: the language of the messages a change returns */
	private async ui(): Promise<T> {
		let site: Lang | null = null;
		try {
			const language = (parseDocument((await this.read()).text).toJS() as { site?: { language?: unknown } } | null)?.site?.language;
			if (isLang(language)) site = language;
		} catch {
			// no readable configuration: the browser's language
		}
		return translator(site ?? this.lang ?? 'en');
	}

	async version(): Promise<string> {
		return (await this.read()).sha;
	}

	async text(): Promise<string> {
		return (await this.read()).text;
	}

	// --- Collections ---------------------------------------------------------

	async addCollection(
		input: { label: string; name?: string; folder?: string },
		opts: SchemaOptions = {}
	): Promise<SchemaResult> {
		let created = '';
		const result = await this.apply(opts, `Add collection "${input.label}"`, (doc, before) => {
			const label = input.label.trim();
			if (!label) throw new Refused('settings.labelRequired');
			const name = input.name?.trim() || slugify(label, true);
			created = name;
			if (RESERVED.includes(name)) {
				throw new Refused('settings.reserved', { name });
			}
			if (before.collections.some((c) => c.name === name)) {
				throw new Refused('settings.collectionExists', { name });
			}
			const collection = doc.createNode({
				name,
				label,
				folder: input.folder?.trim() || name,
				fields: [
					{ name: 'title', label: 'Title', type: 'string', required: true },
					{ name: 'body', label: 'Body', type: 'markdown' }
				]
			}) as YAMLMap;
			for (const field of (collection.get('fields') as YAMLSeq).items) {
				(field as YAMLMap).flow = true;
			}
			const items = collections(doc).items;
			// keep the blank line between collections if the file uses one
			collection.spaceBefore = items.some((c, i) => i > 0 && (c as YAMLMap).spaceBefore);
			items.push(collection);
		});
		return result.ok ? { ok: true, name: created } : result;
	}

	async updateCollection(
		name: string,
		input: { label?: string; folder?: string; sort?: { field: string; order: string } | null; slug?: string },
		opts: SchemaOptions = {}
	): Promise<SchemaResult> {
		let move: { from: string; to: string; locales: string[] } | undefined;
		return this.apply(
			opts,
			`Update collection "${name}"`,
			(doc, before) => {
				const node = findCollection(doc, name);
				const current = before.collections.find((c) => c.name === name)!;
				if (input.label !== undefined) setLabel(node, input.label);
				// Feature 043: the list's order and new file names
				if (input.sort !== undefined) {
					node.delete('sortable_fields');
					if (input.sort && input.sort.field) node.set('sort', doc.createNode({ field: input.sort.field, order: input.sort.order === 'desc' ? 'desc' : 'asc' }, { flow: true }));
					else node.delete('sort');
				}
				if (input.slug !== undefined) {
					const slug = input.slug.trim();
					if (slug && slug !== '{{slug}}') node.set('slug', slug);
					else node.delete('slug');
				}
				const folder = input.folder?.trim().replace(/^\.?\/+|\/+$/g, '');
				if (folder !== undefined && folder !== current.folder) {
					node.set('folder', folder);
					move = { from: current.folder, to: folder, locales: current.localized?.locales ?? [] };
				}
			},
			async () => {
				// FR-108: move the files, but never into a folder that has files
				if (!move) return { changes: [], expect: {} };
				// Feature 059: a folder per language moves language by language
				const { locales } = move;
				const pairs = move.from.includes(LOCALE) || move.to.includes(LOCALE) ? locales.map((l) => ({ from: inLocale(move!.from, l), to: inLocale(move!.to, l) })) : [move];
				for (const pair of pairs) {
					if ((await this.files.readDir(pair.to)).length > 0) throw new Refused('settings.folderHasFiles', { folder: pair.to });
				}
				const changes: Change[] = [];
				const expect: Expect = {};
				for (const pair of pairs) {
					for (const file of await this.files.readDir(pair.from)) {
						const target = joinPath(pair.to, file.path.split('/').pop()!);
						changes.push({ path: target, text: file.text }, { path: file.path, delete: true });
						expect[file.path] = file.sha;
					}
				}
				return { changes, expect };
			}
		);
	}

	/** Removes the collection from the config only; its files stay (FR-106). */
	removeCollection(name: string, opts: SchemaOptions = {}): Promise<SchemaResult> {
		return this.apply(opts, `Remove collection "${name}"`, (doc, before) => {
			requireConfirmation(opts);
			// Feature 019: the config would become invalid
			const users = before.collections.flatMap((c) =>
				c.fields.filter((f) => f.type === 'reference' && f.collection === name).map((f) => `${c.name}.${f.name}`)
			);
			const label = before.collections.find((c) => c.name === name)?.label ?? name;
			if (users.length) throw new Refused('settings.collectionUsed', { label, users: users.join(', ') });
			const items = collections(doc).items;
			items.splice(items.indexOf(findCollection(doc, name)), 1);
		});
	}

	// --- Fields --------------------------------------------------------------

	addField(collection: string, input: FieldInput, opts: SchemaOptions = {}): Promise<SchemaResult> {
		return this.apply(opts, `Add field "${input.label}" to "${collection}"`, (doc) => {
			const label = input.label?.trim() ?? '';
			if (!label) throw new Refused('settings.labelRequired');
			const fields = findFields(doc, collection);
			const type = input.type ?? 'string';
			const node = doc.createNode({
				name: input.name?.trim() || fieldKey(label),
				label,
				type,
				...(input.required ? { required: true } : {})
			}) as YAMLMap;
			setTypeOptions(doc, node, type, input);
			node.flow = fields.items.some((f) => (f as YAMLMap).flow);
			fields.items.push(node);
		});
	}

	updateField(
		collection: string,
		fieldName: string,
		input: FieldInput,
		opts: SchemaOptions = {}
	): Promise<SchemaResult> {
		let rename: { from: string; to: string; collection: Collection } | undefined;
		return this.apply(
			opts,
			`Update field "${fieldName}" in "${collection}"`,
			(doc, before) => {
				const node = findField(doc, collection, fieldName);
				if (input.label !== undefined) setLabel(node, input.label);
				if (input.type !== undefined) node.set('type', input.type);
				if (input.required !== undefined) {
					if (input.required) node.set('required', true);
					else node.delete('required');
				}
				setTypeOptions(doc, node, String(node.get('type') ?? 'string') as FieldType, input);
				const newName = input.name?.trim();
				if (newName && newName !== fieldName) {
					node.set('name', newName);
					renameInCollection(findCollection(doc, collection), fieldName, newName);
					const c = before.collections.find((c) => c.name === collection)!;
					const type = input.type ?? c.fields.find((f) => f.name === fieldName)?.type;
					// The markdown field is the file body, not a frontmatter key (feature 037: except in JSON and YAML)
					if (type !== 'markdown' || !hasBody(c)) rename = { from: fieldName, to: newName, collection: c };
				}
			},
			async () => (rename ? this.renameKeyInEntries(rename) : { changes: [], expect: {} })
		);
	}

	moveField(
		collection: string,
		fieldName: string,
		direction: 'up' | 'down',
		opts: SchemaOptions = {}
	): Promise<SchemaResult> {
		return this.apply(opts, `Move field "${fieldName}" ${direction}`, (doc) => {
			const items = findFields(doc, collection).items;
			const i = items.indexOf(findField(doc, collection, fieldName));
			const j = direction === 'up' ? i - 1 : i + 1;
			if (j < 0 || j >= items.length) return; // already at the edge
			[items[i], items[j]] = [items[j], items[i]];
		});
	}

	/** Removes the field from the config only; entries keep their values (FR-106). */
	removeField(collection: string, fieldName: string, opts: SchemaOptions = {}): Promise<SchemaResult> {
		return this.apply(opts, `Remove field "${fieldName}" from "${collection}"`, (doc) => {
			requireConfirmation(opts);
			const items = findFields(doc, collection).items;
			items.splice(items.indexOf(findField(doc, collection, fieldName)), 1);
			renameInCollection(findCollection(doc, collection), fieldName, null);
		});
	}

	// --- Shared lists (feature 008) ---------------------------------------------

	/** Create or replace a shared list. Fields that use it change with it. */
	setList(name: string, items: string[], opts: SchemaOptions = {}): Promise<SchemaResult> {
		return this.apply(opts, `Update list "${name}"`, (doc) => {
			const key = name.trim();
			if (!key) throw new Refused('settings.listNeedsName');
			const clean = items.map((i) => i.trim()).filter(Boolean);
			if (!clean.length) throw new Refused('settings.listNeedsItem', { name: key });
			// feature 051: the options it keeps keep their labels (one per language too)
			const labels = optionLabels(topMap(doc, 'lists').get(key));
			const seq = doc.createNode(clean.map((v) => (labels.has(v) ? { label: labels.get(v), value: v } : v))) as YAMLSeq;
			seq.flow = true;
			for (const item of seq.items) if (isMap(item)) item.flow = true;
			topMap(doc, 'lists').set(key, seq);
		});
	}

	/** Refused while a field uses the list (the config would become invalid). */
	removeList(name: string, opts: SchemaOptions = {}): Promise<SchemaResult> {
		return this.apply(opts, `Remove list "${name}"`, (doc, before) => {
			requireConfirmation(opts);
			const users = before.collections.flatMap((c) =>
				c.fields.filter((f) => f.list === name).map((f) => `${c.name}.${f.name}`)
			);
			if (users.length) throw new Refused('settings.listUsed', { name, users: users.join(', ') });
			const lists = doc.get('lists');
			if (!isMap(lists) || !lists.has(name)) throw new Refused('settings.unknownList', { name });
			lists.delete(name);
			if (lists.items.length === 0) doc.delete('lists');
		});
	}

	// --- Media (feature 009) -----------------------------------------------------

	setMedia(input: { folder: string; url: string }, opts: SchemaOptions = {}): Promise<SchemaResult> {
		return this.apply(opts, 'Update media settings', (doc) => {
			const media = topMap(doc, 'media');
			media.set('folder', input.folder.trim());
			media.set('url', input.url.trim());
		});
	}

	/** Feature 022 (FR-2207): photos made smaller in the browser. Off: the key goes. */
	setTransform(input: { on: boolean; quality: string; maxSize: string }, opts: SchemaOptions = {}): Promise<SchemaResult> {
		return this.apply(opts, `Turn photo resizing ${input.on ? 'on' : 'off'}`, (doc) => {
			const media = doc.get('media');
			if (!isMap(media)) throw new Refused('settings.mediaFirst');
			if (!input.on) {
				media.delete('transform');
				return;
			}
			const number = (text: string) => (/^\s*\d+\s*$/.test(text) ? Number(text) : text.trim());
			const node = doc.createNode({ format: 'webp', quality: number(input.quality), max_size: number(input.maxSize) }) as YAMLMap;
			node.flow = true;
			media.set('transform', node);
		});
	}

	// --- Site (feature 012) -------------------------------------------------------

	/**
	 * On: `site: { live_reload: true }`. Off: the key goes, and `site` with it when empty.
	 * Feature 040: `demo` the same way, when given.
	 */
	setSite(input: { liveReload: boolean; demo?: boolean }, opts: SchemaOptions = {}): Promise<SchemaResult> {
		const message = input.demo === undefined ? `Turn live reload ${input.liveReload ? 'on' : 'off'}` : 'Change the publishing settings';
		return this.apply(opts, message, (doc) => {
			const flags: [string, boolean | undefined][] = [
				['live_reload', input.liveReload],
				['demo', input.demo]
			];
			for (const [key, on] of flags) {
				if (on === undefined) continue;
				if (on) {
					topMap(doc, 'site').set(key, true);
					continue;
				}
				const site = doc.get('site');
				if (!isMap(site)) continue;
				site.delete(key);
				if (site.items.length === 0) doc.delete('site');
			}
		});
	}

	// --- Look (feature 015) --------------------------------------------------------

	/** Defaults (classic, system) are not written; `site` goes when nothing is left in it. */
	/** Only the given parts change (feature 017 sets the layout on its own). */
	setLook(input: Partial<Look>, opts: SchemaOptions = {}): Promise<SchemaResult> {
		const given = (Object.keys(DEFAULT_LOOK) as (keyof Look)[]).filter((key) => input[key] !== undefined);
		const summary = given.map((key) => input[key]).join(', ');
		return this.apply(opts, `Change Bark's look to ${summary}`, (doc) => {
			const keys = given.map((key) => [key, input[key]!, DEFAULT_LOOK[key]] as const);
			for (const [key, value, fallback] of keys) {
				if (value !== fallback) {
					topMap(doc, 'site').set(key, value);
					continue;
				}
				const site = doc.get('site');
				if (isMap(site)) site.delete(key);
			}
			const site = doc.get('site');
			if (isMap(site) && site.items.length === 0) doc.delete('site');
		});
	}

	// --- Bark's language (feature 029) ----------------------------------------------

	/** null: each person's browser decides, and nothing is written */
	setLanguage(language: Lang | null, opts: SchemaOptions = {}): Promise<SchemaResult> {
		return this.apply(opts, language ? `Show Bark in ${LANG_NAMES[language]}` : "Show Bark in each person's browser language", (doc) => {
			if (language) {
				topMap(doc, 'site').set('language', language);
				return;
			}
			const site = doc.get('site');
			if (!isMap(site)) return;
			site.delete('language');
			if (site.items.length === 0) doc.delete('site');
		});
	}

	// --- The content's language (feature 047) -------------------------------------

	/** English, the default, is not written */
	setContentLanguage(code: string, opts: SchemaOptions = {}): Promise<SchemaResult> {
		const name = (() => {
			try {
				return new Intl.DisplayNames(['en'], { type: 'language' }).of(code) ?? code;
			} catch {
				return code;
			}
		})();
		return this.apply(opts, `Write the content in ${name}`, (doc) => {
			if (code && code !== DEFAULT_CONTENT_LANGUAGE) {
				topMap(doc, 'site').set('content_language', code);
				return;
			}
			const site = doc.get('site');
			if (!isMap(site)) return;
			site.delete('content_language');
			if (site.items.length === 0) doc.delete('site');
		});
	}

	// --- Writing patterns (feature 045) --------------------------------------------

	/** `writing:` as given; the block goes when nothing is left in it */
	setWriting(input: Writing, opts: SchemaOptions = {}): Promise<SchemaResult> {
		return this.apply(opts, input.check ? 'Turn writing patterns on' : 'Change the writing patterns', (doc) => {
			const w = topMap(doc, 'writing');
			const set = (key: string, value: unknown, keep: boolean) => (keep ? w.set(key, doc.createNode(value)) : w.delete(key));
			set('check', true, input.check);
			set('language', input.language, !!input.language);
			const off = doc.createNode(input.off) as YAMLSeq;
			off.flow = true;
			if (input.off.length) w.set('off', off);
			else w.delete('off');
			set('phrases', input.phrases.map((p) => (p.tip ? { text: p.text, tip: p.tip } : p.text)), input.phrases.length > 0);
			const phrases = w.get('phrases');
			if (isSeq(phrases)) for (const item of phrases.items) if (isMap(item)) item.flow = true;
			if (w.items.length === 0) doc.delete('writing');
		});
	}

	// --- Raw text (US6) --------------------------------------------------------

	async saveRaw(text: string, opts: SchemaOptions = {}): Promise<SchemaResult> {
		try {
			const current = await this.read();
			if (opts.version && opts.version !== current.sha) throw new Refused('settings.conflict');
			const doc = parseDocument(text);
			if (doc.errors.length) {
				throw new ConfigError(`Config is not valid YAML: ${doc.errors[0].message}`);
			}
			validateConfig(doc.toJS());
			await this.files.commit(
				[{ path: CONFIG_FILE, text: text.endsWith('\n') ? text : text + '\n' }],
				`Update ${CONFIG_FILE}`,
				{ [CONFIG_FILE]: current.sha }
			);
			return { ok: true };
		} catch (e) {
			return failure(e, await this.ui());
		}
	}

	// --- Pipeline ------------------------------------------------------------

	private async apply(
		opts: SchemaOptions,
		message: string,
		change: (doc: Document, before: Config) => void,
		sideEffect?: SideEffect
	): Promise<SchemaResult> {
		try {
			const current = await this.read();
			if (opts.version && opts.version !== current.sha) throw new Refused('settings.conflict');
			const doc = parseDocument(current.text);
			const before = validateConfig(doc.toJS());
			change(doc, before);
			validateConfig(doc.toJS()); // FR-109: never write an invalid config
			const extra = (await sideEffect?.()) ?? { changes: [], expect: {} };
			await this.files.commit(
				[{ path: CONFIG_FILE, text: stringifyLike(doc, current.text) }, ...extra.changes],
				message,
				{ [CONFIG_FILE]: current.sha, ...extra.expect }
			);
			return { ok: true };
		} catch (e) {
			return failure(e, await this.ui());
		}
	}

	private async read() {
		const file = await this.files.read(CONFIG_FILE);
		if (!file) throw new ConfigError(`Config file not found: ${CONFIG_FILE}`);
		return file;
	}

	/** FR-107: rename a frontmatter key in every entry, keeping value and position. */
	private async renameKeyInEntries({ collection, from, to }: { collection: Collection; from: string; to: string }) {
		// Feature 059: in every language's files
		const files = (await entryFiles(this.files, collection))
			.flatMap((f) => {
				try {
					return [{ ...f, ...parseEntry(collection, f.text) }];
				} catch {
					return []; // unreadable files are left alone
				}
			});

		const clashes = files.filter((f) => to in f.data).map((f) => f.slug);
		if (clashes.length) {
			const n = clashes.length;
			throw new Refused('settings.renameClash', { n, key: to, entries: clashes.join(', ') });
		}

		const changes: Change[] = [];
		const expect: Expect = {};
		for (const { path, sha, data, body, format } of files) {
			if (!(from in data)) continue;
			const renamed = Object.fromEntries(
				Object.entries(data).map(([k, v]) => [k === from ? to : k, v])
			);
			changes.push({ path, text: serializeEntry(collection, renamed, body, undefined, format) }); // feature 052: in the file's format
			expect[path] = sha;
		}
		return { changes, expect };
	}
}

// --- helpers -----------------------------------------------------------------

function failure(e: unknown, t: T): SchemaResult {
	if (e instanceof Refused) return { ok: false, error: t(e.key, e.params) };
	if (e instanceof ConfigError) return { ok: false, error: e.message };
	if (e instanceof ConflictError) return { ok: false, error: t('settings.conflict') };
	throw e;
}

/**
 * Keys that only make sense for one type: options/multiple for select,
 * preview for image (search for a group), badge for boolean and select. Switching type drops the others (spec 008 edge case).
 */
function setTypeOptions(doc: Document, node: YAMLMap, type: FieldType, input: FieldInput) {
	if (type !== 'reference') node.delete('collection');
	else if (input.collection !== undefined) {
		// Feature 019; validation names a missing or unknown collection
		if (input.collection.trim()) node.set('collection', input.collection.trim());
		else node.delete('collection');
	}
	if (type !== 'select') node.delete('options');
	if (type !== 'select' && type !== 'reference') node.delete('multiple');
	else if (input.multiple !== undefined) {
		if (input.multiple) node.set('multiple', true);
		else node.delete('multiple');
	}
	if (type === 'select') {
		if (input.options !== undefined) {
			if (typeof input.options === 'string') node.set('options', input.options.trim());
			else {
				const clean = input.options.map((o) => o.trim()).filter(Boolean);
				// feature 026: options written as { label, value } keep their label
				const labels = optionLabels(node.get('options'));
				if (!clean.length) node.delete('options'); // validation says "needs options"
				else {
					const seq = doc.createNode(clean.map((v) => (labels.has(v) ? { label: labels.get(v), value: v } : v))) as YAMLSeq;
					seq.flow = true;
					node.set('options', seq);
				}
			}
		}
	}
	// Feature 032: ticking keeps a badge written by hand ({ yes, no } or a list of options)
	if (type !== 'boolean' && type !== 'select') node.delete('badge');
	else if (input.badge !== undefined) {
		const before = node.get('badge');
		if (!input.badge) node.delete('badge');
		else if (before === undefined || before === false || (type === 'select' && isMap(before)) || (type === 'boolean' && isSeq(before))) node.set('badge', true);
	}
	// Feature 055: lengths only on text; an empty box removes one, validation names a wrong number
	if (type !== 'string' && type !== 'text') for (const key of ['min_length', 'max_length', 'hard_limit']) node.delete(key);
	else {
		for (const [key, value] of [['min_length', input.minLength], ['max_length', input.maxLength]] as const) {
			if (value === undefined) continue;
			if (value === null) node.delete(key);
			else node.set(key, value);
		}
		if (input.hardLimit !== undefined) {
			if (input.hardLimit) node.set('hard_limit', true);
			else node.delete('hard_limit');
		}
	}
	// Feature 035: a group's `preview: search` is written by hand and stays
	if (type === 'object') return;
	if (type !== 'image') {
		node.delete('preview');
		node.delete('alt');
		return;
	}
	if (input.preview !== undefined) {
		if (input.preview) node.set('preview', true);
		else node.delete('preview');
	}
	// Feature 057
	if (input.alt !== undefined) {
		if (input.alt) node.set('alt', input.alt);
		else node.delete('alt');
	}
}

/** Feature 051: a label written per language is changed in the file, never replaced by one text */
function setLabel(node: YAMLMap, label: string) {
	if (isMap(node.get('label'))) throw new Refused('settings.labelLanguages');
	if (!label.trim()) throw new Refused('settings.labelRequired');
	node.set('label', label.trim());
}

/** Feature 026: value → label of options written as { label, value }; a label per language stays a node */
function optionLabels(options: unknown): Map<string, unknown> {
	const labels = new Map<string, unknown>();
	if (isSeq(options)) for (const item of options.items) if (isMap(item)) labels.set(String(item.get('value') ?? ''), item.get('label'));
	return labels;
}

/** A top-level map like `lists:` or `media:`, created above `collections:` if missing. */
function topMap(doc: Document, key: string): YAMLMap {
	const existing = doc.get(key);
	if (isMap(existing)) return existing;
	const node = doc.createNode({}) as YAMLMap;
	node.flow = false;
	const root = doc.contents as YAMLMap;
	const pair = doc.createPair(key, node);
	// A comment above the first key opens the file ("# The contract between…"):
	// it stays on top, and the new block goes right below it.
	const first = root.items[0]?.key as { commentBefore?: string | null } | undefined;
	if (first?.commentBefore) {
		(pair.key as { commentBefore?: string | null }).commentBefore = first.commentBefore;
		first.commentBefore = null;
	}
	root.items.unshift(pair as (typeof root.items)[number]);
	return node;
}

function requireConfirmation(opts: SchemaOptions) {
	if (!opts.confirmed) throw new Refused('settings.tickToConfirm');
}

function collections(doc: Document): YAMLSeq {
	const seq = doc.get('collections');
	if (!isSeq(seq)) throw new ConfigError('Config must define at least one collection');
	return seq;
}

function findCollection(doc: Document, name: string): YAMLMap {
	const node = collections(doc).items.find((c) => isMap(c) && c.get('name') === name);
	if (!node) throw new Refused('settings.unknownCollection', { name });
	return node as YAMLMap;
}

function findFields(doc: Document, collection: string): YAMLSeq {
	return findCollection(doc, collection).get('fields') as YAMLSeq;
}

function findField(doc: Document, collection: string, field: string): YAMLMap {
	const node = findFields(doc, collection).items.find((f) => isMap(f) && f.get('name') === field);
	if (!node) throw new Refused('settings.unknownField', { field, collection });
	return node as YAMLMap;
}

/**
 * Feature 043: a renamed field (or a removed one, `to` null) in the collection's
 * `sort` and `slug`, so the configuration stays valid.
 */
function renameInCollection(node: YAMLMap, from: string, to: string | null) {
	const sort = node.get('sort');
	if (sort === from) {
		if (to) node.set('sort', to);
		else node.delete('sort');
	} else if (isMap(sort) && sort.get('field') === from) {
		if (to) sort.set('field', to);
		else node.delete('sort');
	}
	const slug = node.get('slug');
	if (typeof slug === 'string') {
		const token = new RegExp(`\\{\\{\\s*fields\\.${from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\}\\}`, 'g');
		if (!token.test(slug)) return;
		const next = to ? slug.replace(token, `{{fields.${to}}}`) : slug.replace(token, '').replace(/-{2,}/g, '-').replace(/^[-_]+|[-_]+$/g, '');
		if (next.includes('{{')) node.set('slug', next);
		else node.delete('slug');
	}
}
