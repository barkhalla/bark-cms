import { srcOf } from '../../images.ts';
import { ConfigError, formatOf, inLocale, loadConfig, type Collection, type Config, type Field, type I18n, type Media, type Page } from './config';
import { translator, type Lang, type T } from '../../ui/index.ts';
import { copyShared, fieldsFor, localizedFields, missing } from '../../i18n.ts';
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import { defaultData, toValues, type Values } from '../../structures.ts';
import { applyFields, fileSlots, setAt } from './values';
import { ConflictError, type Change, type Expect, type Files } from './files';
import { MediaLibrary } from './media';
import { Bucket, bucketKeys, NO_KEYS } from './bucket';
import { DemoFiles } from './demo';
import { parseMarkdown, serializeMarkdown, type Frontmatter, type FrontmatterFormat } from './frontmatter';
import { compareValues, isSafeSlug, slugFromPattern, slugify } from './slug';
import { dateKeys, entryFiles, entryPath, entrySlug, hasBody, newEntryFormat, parseEntry, serializeEntry } from './entries';

export interface EntrySummary {
	slug: string;
	title: string;
	date?: string;
	/** Feature 009: the stored value of the first image field with `preview: true` */
	thumbnail?: string;
	/** Feature 032: the badges it shows, in field and option order */
	badges?: ListBadge[];
	error?: string;
	/** Feature 059: the languages it has no file in yet */
	missing?: string[];
}

/** Feature 032: one badge on a row; `key` is what the list's filter uses. */
export interface ListBadge {
	key: string;
	text: string;
}

/** Feature 032: the badges an entry's data shows. */
export function badgesOf(fields: Field[], data: Record<string, unknown>): ListBadge[] {
	const out: ListBadge[] = [];
	for (const field of fields) {
		if (!field.badge) continue;
		const value = data[field.name];
		if (field.type === 'boolean') {
			if (value === true) out.push({ key: `${field.name}:yes`, text: field.badge.yes ?? field.label });
			continue;
		}
		const chosen = new Set((Array.isArray(value) ? value : [value]).filter((v) => v !== undefined && v !== null && v !== '').map(String));
		const shown = field.badge.values ?? field.options ?? [...chosen];
		for (const option of shown) {
			if (chosen.has(option)) out.push({ key: `${field.name}:${option}`, text: field.labels?.[option] ?? option });
		}
	}
	return out;
}

/** Feature 031: the text a file had when it was read, if the reader kept it. */
export const sourceOf = (read: object): string | undefined => (read as { source?: string }).source;

export interface Entry {
	slug: string;
	title: string;
	data: Frontmatter;
	body: string;
	/** Version of the file when it was read (FR-206). */
	sha: string;
}

/**
 * Raw values as they come from a form: strings for text-like fields, booleans
 * for checkboxes, lists for multiple choices (feature 008), and since feature
 * 022 groups (objects) and lists of items.
 */
export type FieldValues = Values;

/** Files chosen in the form's image and file fields, by input path (feature 009, 022). */
export type Uploads = Record<string, File>;

/** Feature 022: a single page as read from its file (or empty when the file doesn't exist yet). */
export interface PageEntry {
	page: Page;
	data: Frontmatter;
	body: string;
	/** null: the file doesn't exist yet */
	sha: string | null;
}

/** Feature 024: a page in every language, as read from its files */
export interface TranslatedPage {
	page: Page;
	i18n: I18n;
	/** by language; a file that doesn't exist yet is empty, with sha null */
	files: Record<string, { path: string; data: Frontmatter; body: string; sha: string | null }>;
	/** the versions of all the files, for FR-206: "en:abc,de:" */
	sha: string;
}

/** Feature 059: an entry in every language, as read from its files */
export interface TranslatedEntry {
	collection: Collection;
	slug: string;
	/** the title in the default language, else in the first language it has */
	title: string;
	i18n: I18n;
	/** by language; a file that doesn't exist yet is empty, with sha null */
	files: Record<string, { path: string; data: Frontmatter; body: string; sha: string | null }>;
	/** "en:abc,de:" */
	sha: string;
}

export type SaveResult =
	| { ok: true; slug: string }
	| { ok: false; errors: Record<string, string> };

export const ENTRY_CONFLICT =
	'This entry was changed by someone else — reload to see the latest version';

/**
 * All content access goes through here. Framework-free on purpose (see plan.md),
 * so Cucumber can test it directly. Storage is whatever `Files` it gets:
 * the local disk or a GitHub repository.
 */
export class ContentStore {
	private cached?: Promise<Config>;

	/**
	 * Feature 029: `lang` is the browser's language, for the messages a save can
	 * return. The site's language (Settings → Appearance) comes first.
	 */
	constructor(
		readonly files: Files,
		readonly lang: Lang | null = null
	) {}

	/** Feature 029: the site's language, else the browser's, else English */
	async ui(): Promise<T> {
		return translator((await this.config().catch(() => null))?.site.language ?? this.lang ?? 'en');
	}

	/** Loaded once per store; a store lives for one request. */
	config(): Promise<Config> {
		this.cached ??= loadConfig(this.files, this.lang); // feature 051: labels in the reader's language
		return this.cached;
	}

	async collection(name: string): Promise<Collection | undefined> {
		return (await this.config()).collections.find((c) => c.name === name);
	}

	/**
	 * Feature 019: the collection with each reference field's choices filled
	 * in: `options` the slugs and `labels` their titles, A–Z by title. Other
	 * collections are read once each, only when a field points to them.
	 */
	async withChoices(collection: Collection): Promise<Collection> {
		if (!collection.fields.some((f) => f.type === 'reference')) return collection;
		const read = new Map<string, Promise<EntrySummary[]>>();
		const fields = await Promise.all(
			collection.fields.map(async (field) => {
				if (field.type !== 'reference') return field;
				const target = field.collection!;
				if (!read.has(target)) read.set(target, this.list(target));
				const entries = (await read.get(target)!)
					.filter((e) => !e.error)
					.sort((a, b) => a.title.localeCompare(b.title));
				return {
					...field,
					options: entries.map((e) => e.slug),
					labels: Object.fromEntries(entries.map((e) => [e.slug, e.title]))
				};
			})
		);
		return { ...collection, fields };
	}

	/** The media folder (feature 009). */
	async media(): Promise<MediaLibrary> {
		const config = await this.config();
		if (!config.media) throw new ConfigError('Set the media folder in Settings first (media: folder and url)');
		return new MediaLibrary(this.files, config as Config & { media: Media });
	}

	/** Feature 025: the bucket for big files, with its keys from the environment. */
	async bucket(): Promise<Bucket> {
		// Feature 040: a demo visitor's configuration is theirs to change, so the
		// site's bucket keys must never sign anything for it
		if (this.files instanceof DemoFiles) throw new ConfigError(translator(this.lang ?? 'en')('demo.noBucket'));
		const { storage } = await this.config();
		if (!storage) throw new ConfigError('No bucket is set up (storage: in the configuration)');
		const keys = bucketKeys();
		if (!keys) throw new ConfigError(NO_KEYS);
		return new Bucket(storage, keys);
	}

	/**
	 * FR-003: newest first if there is a date field, otherwise A–Z by title.
	 * Feature 043: or as the collection's `sort` says; entries without a value last.
	 */
	async list(collectionName: string): Promise<EntrySummary[]> {
		const collection = await this.require(collectionName);
		if (collection.kind === 'files') return []; // feature 022: single pages are not entries
		const dateField = collection.fields.find((f) => f.type === 'date' || f.type === 'datetime');
		const previewField = collection.fields.find((f) => f.type === 'image' && f.preview);

		const sortKey = new Map<string, unknown>();
		// Feature 059: an entry in several languages is one row, read from its default
		// language's file (else the first language it has), with the languages it lacks
		const all = await entryFiles(this.files, collection);
		const loc = collection.localized;
		const t = loc ? await this.ui() : null;
		const bySlug = new Map<string, typeof all>();
		for (const f of all) bySlug.set(f.slug, [...(bySlug.get(f.slug) ?? []), f]);
		const rows = loc
			? [...bySlug.values()].map((fs) => {
					const shown = [loc.default, ...loc.locales].map((l) => fs.find((f) => f.locale === l)).find(Boolean)!;
					return { ...shown, missing: loc.locales.filter((l) => !fs.some((f) => f.locale === l)) };
				})
			: all.map((f) => ({ ...f, missing: [] as string[] }));
		const entries = rows
			.map((file): EntrySummary => {
				const slug = file.slug;
				const missing = file.missing.length ? { missing: file.missing } : {};
				const gaps = file.missing.map((l) => ({ key: `missing:${l}`, text: t!('list.missingIn', { code: l.toUpperCase() }) }));
				try {
					const { data } = parseEntry(collection, file.text);
					if (collection.sort) sortKey.set(slug, data[collection.sort.field]);
					const date = dateField ? data[dateField.name] : undefined;
					const thumbnail = previewField ? srcOf(data[previewField.name]) : undefined; // feature 057: { src, alt } too
					const badges = [...badgesOf(collection.fields, data), ...gaps];
					return {
						slug,
						title: titleOf(collection, data, slug),
						date: typeof date === 'string' ? date : undefined,
						...(typeof thumbnail === 'string' && thumbnail ? { thumbnail } : {}),
						...(badges.length ? { badges } : {}),
						...missing
					};
				} catch (e) {
					return { slug, title: slug, error: (e as Error).message, ...missing };
				}
			});

		if (collection.sort) {
			const { order } = collection.sort;
			return entries.sort((a, b) => compareValues(sortKey.get(a.slug), sortKey.get(b.slug), order) || a.title.localeCompare(b.title));
		}
		return entries.sort((a, b) =>
			dateField
				? (b.date ?? '').localeCompare(a.date ?? '') || a.title.localeCompare(b.title)
				: a.title.localeCompare(b.title)
		);
	}

	/** Returns null for unknown or unsafe slugs (FR-011). */
	async get(collectionName: string, slug: string): Promise<Entry | null> {
		const collection = await this.require(collectionName);
		if (!isSafeSlug(slug)) return null;
		// Feature 059: the default language's file, else the first language it has
		let file = null;
		for (const l of collection.localized ? [collection.localized.default, ...collection.localized.locales] : [undefined]) {
			file = await this.files.read(entryPath(collection, slug, l));
			if (file) break;
		}
		if (!file) return null;
		const { data, body } = parseEntry(collection, file.text);
		const entry = { slug, title: titleOf(collection, data, slug), data, body, sha: file.sha };
		// Feature 031: the file as read, so a save keeps what didn't change; not sent to the browser
		Object.defineProperty(entry, 'source', { value: file.text, enumerable: false });
		return entry;
	}

	async create(collectionName: string, values: FieldValues, uploads: Uploads = {}): Promise<SaveResult> {
		const collection = await this.withChoices(await this.require(collectionName));
		const media = await this.images(collection.fields, values, uploads, {});
		// Feature 022: a new entry starts from the defaults
		const result = applyValues(collection, defaultData(collection.fields), '', media.values, media.errors, await this.ui());
		if (!result.ok) return result;

		// FR-006: never overwrite, append -2, -3, …
		const inFolder = collection.localized ? await entryFiles(this.files, collection) : await this.files.readDir(collection.folder);
		const taken = new Set(inFolder.map((f) => f.path.split('/').pop()));
		// Feature 059: a slug any language uses is taken; a new entry starts in the default language
		const slugs = new Set(inFolder.map((f) => ('slug' in f ? (f.slug as string) : '')).filter(Boolean));
		const base = collection.slug ? slugFromPattern(collection, result.data, titleOf(collection, result.data, '')) : slugify(titleOf(collection, result.data, ''));
		let slug = base;
		const nameOf = (s: string) => entryPath(collection, s).split('/').pop();
		for (let n = 2; taken.has(nameOf(slug)) || slugs.has(slug); n++) slug = `${base}-${n}`;

		const path = entryPath(collection, slug);
		try {
			await this.files.commit(
				[...media.changes, { path, text: serializeEntry(collection, hasBody(collection) ? result.data : inFieldOrder(collection.fields, result.data), result.body, undefined, newEntryFormat(collection, inFolder)) }],
				`Create ${path}`,
				{ ...media.expect, [path]: null } // fail instead of overwriting, even in a race
			);
		} catch (e) {
			if (e instanceof ConflictError) return { ok: false, errors: { _: ENTRY_CONFLICT } };
			throw e;
		}
		return { ok: true, slug };
	}

	/**
	 * FR-008/009: merge into the existing file, keep its name and unknown keys.
	 * FR-206: `sha` is the version the editor loaded; a newer file wins.
	 */
	async update(
		collectionName: string,
		slug: string,
		values: FieldValues,
		sha?: string,
		uploads: Uploads = {}
	): Promise<SaveResult> {
		const collection = await this.withChoices(await this.require(collectionName));
		if (collection.localized) return this.saveTranslatedEntry(collection, slug, values, sha, uploads);
		const existing = await this.get(collectionName, slug);
		if (!existing) return { ok: false, errors: { _: 'Entry not found' } };
		if (sha && sha !== existing.sha) return { ok: false, errors: { _: ENTRY_CONFLICT } };

		const media = await this.images(collection.fields, values, uploads, existing.data);
		const result = applyValues(collection, existing.data, existing.body, media.values, media.errors, await this.ui());
		if (!result.ok) return result;
		keepUnchanged(collection.fields, existing, result);

		const path = entryPath(collection, slug);
		const text = serializeEntry(collection, result.data, result.body, sourceOf(existing));
		// Feature 037: like a page, a JSON or YAML entry saved without changes isn't written
		if (!hasBody(collection) && !media.changes.length && (text === sourceOf(existing) || text === serializeEntry(collection, existing.data, ''))) return { ok: true, slug };
		try {
			await this.files.commit(
				[...media.changes, { path, text }],
				`Update ${path}`,
				{ ...media.expect, [path]: sha ?? existing.sha }
			);
		} catch (e) {
			if (e instanceof ConflictError) return { ok: false, errors: { _: ENTRY_CONFLICT } };
			throw e;
		}
		return { ok: true, slug };
	}

	/**
	 * Feature 059: an entry in several languages loses every file, or only the
	 * one of `only`, in one commit.
	 */
	async remove(collectionName: string, slug: string, only?: string): Promise<boolean> {
		const collection = await this.require(collectionName);
		if (!isSafeSlug(slug)) return false;
		if (collection.localized) {
			const langs = only ? collection.localized.locales.filter((l) => l === only) : collection.localized.locales;
			const found = (await Promise.all(langs.map((l) => this.files.read(entryPath(collection, slug, l))))).filter((f) => f !== null);
			if (!found.length) return false;
			await this.files.commit(
				found.map((f) => ({ path: f.path, delete: true as const })),
				`Delete ${found.map((f) => f.path).join(', ')}`,
				Object.fromEntries(found.map((f) => [f.path, f.sha]))
			);
			return true;
		}
		const path = entryPath(collection, slug);
		const file = await this.files.read(path);
		if (!file) return false;
		await this.files.commit([{ path, delete: true }], `Delete ${path}`, { [path]: file.sha });
		return true;
	}

	/**
	 * Feature 009: turn uploads into media files that go into the entry's commit,
	 * and check that paths under the media URL point to existing files.
	 * Feature 022: file fields too, and fields inside groups and items.
	 */
	private async images(fields: Field[], values: FieldValues, uploads: Uploads, existing: Frontmatter) {
		const t = await this.ui();
		const changes: Change[] = [];
		const expect: Expect = {};
		const errors: Record<string, string> = {};
		const out: FieldValues = structuredClone(values);
		const slots = fileSlots(fields, out);
		// Feature 025: a file field that goes to the bucket, sent with the form (no JavaScript)
		for (const slot of slots.filter((s) => s.field.bucket)) {
			const file = uploads[slot.path];
			if (!file || file.size === 0) continue;
			try {
				const bucket = await this.bucket();
				if (file.size > bucket.storage.maxSize) {
					errors[slot.path] = t('error.tooLarge', { field: slot.label, mb: Math.round(bucket.storage.maxSize / 1024 / 1024) });
					continue;
				}
				const key = await bucket.freeKey(file.name);
				await bucket.put(key, new Uint8Array(await file.arrayBuffer()), file.type);
				setAt(fields, out, slot.path, bucket.valueOf(key));
			} catch (e) {
				errors[slot.path] = `${slot.label}: ${(e as Error).message}`;
			}
		}
		const local = slots.filter((s) => !s.field.bucket);
		if (!local.length) return { values: out, changes, expect, errors };

		const media = await this.media();
		const listed = await media.listed();
		const before = new Set(strings(existing));
		for (const slot of local) {
			const file = uploads[slot.path];
			if (file && file.size > 0) {
				const prepared =
					slot.field.type === 'file'
						? await media.prepareFile(slot.label, file, slot.field.accept, listed, t)
						: await media.prepare(slot.label, file, listed, t);
				if (!prepared.ok) {
					errors[slot.path] = prepared.error;
					continue;
				}
				setAt(fields, out, slot.path, prepared.url);
				if (prepared.change) {
					changes.push(prepared.change);
					expect[prepared.path] = null; // never overwrite another upload
					listed.push({ path: prepared.path, sha: '', size: file.size });
				}
				continue;
			}
			const value = slot.value;
			if (!value || !media.owns(value) || before.has(value)) continue;
			const name = media.fileOf(value);
			if (!name || !listed.some((f) => f.path === media.pathOf(name))) {
				errors[slot.path] = `${slot.label}: ${value} is not in the media folder`;
			}
		}
		return { values: out, changes, expect, errors };
	}

	/** Feature 022: a single page of a `files` collection. */
	async page(collectionName: string, pageName: string): Promise<{ collection: Collection; page: Page } | null> {
		const collection = await this.collection(collectionName);
		const page = collection?.pages?.find((p) => p.name === pageName);
		return collection && page ? { collection, page } : null;
	}

	/** Feature 022: a page's fields with reference choices filled in. */
	async pageWithChoices(page: Page): Promise<Page> {
		const filled = await this.withChoices({ name: '', label: '', kind: 'folder', folder: '', fields: page.fields });
		return { ...page, fields: filled.fields };
	}

	async getPage(collectionName: string, pageName: string): Promise<PageEntry | null> {
		const found = await this.page(collectionName, pageName);
		if (!found) return null;
		const { page } = found;
		const file = await this.files.read(page.file);
		// a page whose file doesn't exist yet opens with its defaults
		if (!file) return { page, data: defaultData(page.fields), body: '', sha: null };
		const entry = { page, ...parsePage(page, file.text), sha: file.sha };
		Object.defineProperty(entry, 'source', { value: file.text, enumerable: false }); // feature 031
		return entry;
	}

	/** Feature 024: a page with {locale} in its file, read in every language. */
	async getTranslatedPage(collectionName: string, pageName: string): Promise<TranslatedPage | null> {
		const found = await this.page(collectionName, pageName);
		const { i18n } = await this.config();
		if (!found || !found.page.localized || !i18n) return null;
		const { page } = found;
		const read = await Promise.all(
			i18n.locales.map(async (l) => {
				const path = inLocale(page.file, l);
				const file = await this.files.read(path);
				if (!file) return [l, { path, data: l === i18n.default ? defaultData(page.fields) : {}, body: '', sha: null }] as const;
				const read = { path, ...parsePage({ ...page, file: path }, file.text), sha: file.sha };
				Object.defineProperty(read, 'source', { value: file.text, enumerable: false }); // feature 031
				return [l, read] as const;
			})
		);
		const files = Object.fromEntries(read);
		return { page, i18n, files, sha: i18n.locales.map((l) => `${l}:${files[l].sha ?? ''}`).join(',') };
	}

	/** Feature 024: the form values of a translated page, one group per language. */
	static translatedValues(t: TranslatedPage): Values {
		return Object.fromEntries(
			t.i18n.locales.map((l) => [l, toValues(fieldsFor(t.page.fields, l, t.i18n), t.files[l].data, formatOf(t.page.file) === 'md' ? t.files[l].body : undefined)])
		);
	}

	/** Feature 024: what is missing in each page of a collection, by page name and language. */
	async missingIn(collection: Collection): Promise<Record<string, string[]>> {
		const out: Record<string, string[]> = {};
		for (const p of collection.pages ?? []) {
			if (!p.localized) continue;
			try {
				const t = await this.getTranslatedPage(collection.name, p.name);
				if (t) out[p.name] = missing(p.fields, ContentStore.translatedValues(t), t.i18n);
			} catch {
				// a file that can't be read says so when it is opened
			}
		}
		return out;
	}

	/** Feature 024: save every language of a page in one commit. */
	private async saveTranslatedPage(collectionName: string, pageName: string, values: FieldValues, sha?: string | null, uploads: Uploads = {}): Promise<SaveResult> {
		const found = (await this.getTranslatedPage(collectionName, pageName))!;
		if (sha !== undefined && sha !== null && sha !== found.sha) return { ok: false, errors: { _: ENTRY_CONFLICT } };
		const page = await this.pageWithChoices(found.page);
		return this.saveTranslations(page.fields, found, values, uploads, page.name, {
			body: formatOf(page.file) === 'md',
			serialize: (path, data, body, source, format) => serializePage({ ...page, file: path }, data, body, source, format)
		});
	}

	/**
	 * Feature 024 (pages), 059 (entries): every language in one commit. The shared
	 * fields (translate: false) are written to every file; a language whose file
	 * doesn't exist and has nothing written stays without a file.
	 */
	private async saveTranslations(
		pageFields: Field[],
		found: { i18n: I18n; files: TranslatedPage['files'] },
		values: FieldValues,
		uploads: Uploads,
		slug: string,
		how: { body: boolean; serialize: (path: string, data: Frontmatter, body: string, source?: string, format?: FrontmatterFormat) => string }
	): Promise<SaveResult> {
		const { i18n } = found;
		const fields = localizedFields(pageFields, i18n);
		const existing = Object.fromEntries(i18n.locales.map((l) => [l, found.files[l].data]));
		const media = await this.images(fields, values, uploads, existing);
		const errors = { ...media.errors };
		const t = await this.ui();
		const translatable = pageFields.filter((f) => f.translate !== false);
		const results = Object.fromEntries(
			i18n.locales.map((l) => {
				const file = found.files[l];
				const own = (media.values[l] as Values) ?? {};
				const at = { path: `${l}.`, label: '' };
				const mine: Record<string, string> = {};
				const result = applyFields(fieldsFor(pageFields, l, i18n), file.data, own, mine, { keepEmpty: !how.body, t }, at, how.body ? file.body : undefined);
				if (how.body && file.sha) keepUnchanged(pageFields, file, result); // feature 031
				// Feature 059: a language not written yet, and still empty, isn't checked: it gets no file
				if (!file.sha && l !== i18n.default && !hasText(translatable, result.data, result.body)) return [l, result];
				Object.assign(errors, mine);
				return [l, result];
			})
		);
		if (Object.keys(errors).length) return { ok: false, errors };

		const changes: Change[] = [...media.changes];
		const expect: Expect = { ...media.expect };
		for (const l of i18n.locales) {
			const file = found.files[l];
			const result = results[l];
			if (l !== i18n.default) copyShared(pageFields, results[i18n.default].data, result.data);
			// Feature 052: a missing language's file takes the front matter of the default language's
			const frontmatter = (file as { format?: FrontmatterFormat }).format ?? (found.files[i18n.default] as { format?: FrontmatterFormat }).format;
			const text = how.serialize(file.path, result.data, result.body ?? '', sourceOf(file), frontmatter);
			if (file.sha && (text === sourceOf(file) || text === how.serialize(file.path, file.data, file.body, undefined, frontmatter))) continue;
			if (!file.sha && l !== i18n.default && !hasText(translatable, result.data, result.body)) continue;
			// Feature 059: an entry written only in another language gets no empty default file
			if (!file.sha && l === i18n.default && !hasText(pageFields, result.data, result.body) && Object.values(found.files).some((f) => f.sha)) continue;
			changes.push({ path: file.path, text });
			expect[file.path] = file.sha;
		}
		if (changes.length === media.changes.length) return { ok: true, slug };
		try {
			const paths = changes.slice(media.changes.length).map((c) => c.path);
			await this.files.commit(changes, `Update ${paths.join(', ')}`, expect);
		} catch (e) {
			if (e instanceof ConflictError) return { ok: false, errors: { _: ENTRY_CONFLICT } };
			throw e;
		}
		return { ok: true, slug };
	}

	/** Feature 059: an entry with a file per language, read in every language; null when it has none. */
	async getTranslatedEntry(collectionName: string, slug: string): Promise<TranslatedEntry | null> {
		const collection = await this.require(collectionName);
		const loc = collection.localized;
		if (!loc || !isSafeSlug(slug)) return null;
		const i18n = { locales: loc.locales, default: loc.default };
		const read = await Promise.all(
			loc.locales.map(async (l) => {
				const path = entryPath(collection, slug, l);
				const file = await this.files.read(path);
				if (!file) return [l, { path, data: {}, body: '', sha: null }] as const;
				const read = { path, ...parseEntry(collection, file.text), sha: file.sha };
				Object.defineProperty(read, 'source', { value: file.text, enumerable: false }); // feature 031
				return [l, read] as const;
			})
		);
		const files = Object.fromEntries(read) as TranslatedEntry['files'];
		const first = [loc.default, ...loc.locales].find((l) => files[l].sha);
		if (!first) return null;
		return {
			collection,
			slug,
			title: titleOf(collection, files[first].data, slug),
			i18n,
			files,
			sha: loc.locales.map((l) => `${l}:${files[l].sha ?? ''}`).join(',')
		};
	}

	/** Feature 059: the form values of an entry in several languages, one group per language. */
	static translatedEntryValues(t: TranslatedEntry): Values {
		return Object.fromEntries(t.i18n.locales.map((l) => [l, toValues(fieldsFor(t.collection.fields, l, t.i18n), t.files[l].data, hasBody(t.collection) ? t.files[l].body : undefined)]));
	}

	/** Feature 059 */
	private async saveTranslatedEntry(collection: Collection, slug: string, values: FieldValues, sha?: string, uploads: Uploads = {}): Promise<SaveResult> {
		const found = await this.getTranslatedEntry(collection.name, slug);
		if (!found) return { ok: false, errors: { _: 'Entry not found' } };
		if (sha && sha !== found.sha) return { ok: false, errors: { _: ENTRY_CONFLICT } };
		return this.saveTranslations(collection.fields, found, values, uploads, slug, {
			body: hasBody(collection),
			serialize: (_path, data, body, source, format) => serializeEntry(collection, data, body, source, format)
		});
	}

	async savePage(collectionName: string, pageName: string, values: FieldValues, sha?: string | null, uploads: Uploads = {}): Promise<SaveResult> {
		const found = await this.page(collectionName, pageName);
		if (!found) return { ok: false, errors: { _: 'Page not found' } };
		if (found.page.localized) return this.saveTranslatedPage(collectionName, pageName, values, sha, uploads);
		const page = await this.pageWithChoices(found.page);
		const existing = (await this.getPage(collectionName, pageName))!;
		// FR-206: "" means the form was loaded while the file didn't exist
		if (sha !== undefined && (sha || null) !== existing.sha) return { ok: false, errors: { _: ENTRY_CONFLICT } };

		const format = formatOf(page.file);
		const media = await this.images(page.fields, values, uploads, existing.data);
		const errors = { ...media.errors };
		const result = applyFields(page.fields, existing.data, media.values, errors, { keepEmpty: format !== 'md', t: await this.ui() }, undefined, format === 'md' ? existing.body : undefined);
		if (Object.keys(errors).length) return { ok: false, errors };
		if (format === 'md') keepUnchanged(page.fields, existing, result);

		const text =
			format === 'json'
				? `${JSON.stringify(result.data, null, 2)}\n`
				: format === 'yaml'
					? stringifyYaml(result.data, { lineWidth: 0 })
					: serializeMarkdown(result.data, result.body ?? '', sourceOf(existing), { dates: dateKeys(page.fields) });
		if (existing.sha && (text === sourceOf(existing) || text === serializePage(page, existing.data, existing.body))) return { ok: true, slug: page.name };
		try {
			await this.files.commit([...media.changes, { path: page.file, text }], `Update ${page.file}`, {
				...media.expect,
				[page.file]: existing.sha
			});
		} catch (e) {
			if (e instanceof ConflictError) return { ok: false, errors: { _: ENTRY_CONFLICT } };
			throw e;
		}
		return { ok: true, slug: page.name };
	}

	private async require(name: string): Promise<Collection> {
		const collection = await this.collection(name);
		if (!collection) throw new NotFoundError(`Unknown collection "${name}"`);
		return collection;
	}
}

export class NotFoundError extends Error {}

export function titleField(collection: Collection): Field | undefined {
	return (
		collection.fields.find((f) => f.name === 'title') ??
		collection.fields.find((f) => f.type === 'string')
	);
}

function titleOf(collection: Collection, data: Frontmatter, fallback: string): string {
	const field = titleField(collection);
	const value = field ? data[field.name] : undefined;
	return typeof value === 'string' && value.trim() ? value : fallback;
}

/**
 * Validate the submitted values and merge them into a copy of the existing
 * frontmatter. Keys that are not in the config are never touched.
 */
function applyValues(
	collection: Collection,
	existing: Frontmatter,
	existingBody: string,
	values: FieldValues,
	known: Record<string, string> = {},
	t?: T
):
	| { ok: true; data: Frontmatter; body: string }
	| { ok: false; errors: Record<string, string> } {
	const errors: Record<string, string> = { ...known };
	// Feature 037: JSON and YAML entries have no body, and keep an emptied text as ""
	const md = hasBody(collection);
	const { data, body } = applyFields(collection.fields, existing, values, errors, { t, keepEmpty: !md }, undefined, md ? existingBody : undefined);
	return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data, body: body ?? '' };
}

/** Feature 037: a new JSON or YAML entry lists its keys in the order of the fields */
function inFieldOrder(fields: Field[], data: Frontmatter): Frontmatter {
	const known = fields.filter((f) => f.name in data).map((f) => [f.name, data[f.name]]);
	return { ...Object.fromEntries(known), ...data };
}

/** Feature 022: every string in stored data, to tell an unchanged media path from a new one. */
function strings(value: unknown): string[] {
	if (typeof value === 'string') return [value];
	if (Array.isArray(value)) return value.flatMap(strings);
	if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
	return [];
}

/** Feature 022: a page file → data (and body for Markdown). */
export function parsePage(page: Page, text: string): { data: Frontmatter; body: string; format?: FrontmatterFormat } {
	const format = formatOf(page.file);
	if (format === 'md') return parseMarkdown(text);
	let data: unknown;
	try {
		data = format === 'json' ? JSON.parse(text) : parseYaml(text);
	} catch (e) {
		throw new ConfigError(`${page.file} can't be read: ${(e as Error).message}`);
	}
	if (data == null) data = {};
	if (typeof data !== 'object' || Array.isArray(data)) throw new ConfigError(`${page.file} must hold a set of fields, not a list or a value`);
	return { data: data as Frontmatter, body: '' };
}

/** Feature 024: has anything been written in these fields? */
function hasText(fields: Field[], data: Frontmatter, body?: string): boolean {
	if (body?.trim()) return true;
	return fields.some((f) => {
		const v = data[f.name];
		if (f.type === 'object') return v && typeof v === 'object' && !Array.isArray(v) ? hasText(f.fields ?? [], v as Frontmatter) : false;
		return Array.isArray(v) ? v.length > 0 : typeof v === 'string' ? v.trim() !== '' : typeof v === 'number';
	});
}

function serializePage(page: Page, data: Frontmatter, body: string, source?: string, frontmatter?: FrontmatterFormat): string {
	const format = formatOf(page.file);
	return format === 'json'
		? `${JSON.stringify(data, null, 2)}\n`
		: format === 'yaml'
			? stringifyYaml(data, { lineWidth: 0 })
			: serializeMarkdown(data, body, source, { format: frontmatter, dates: dateKeys(page.fields) });
}

/**
 * Feature 031: a save without changes leaves the file as it was. An unticked box the
 * file never had stays out of it, the same choices keep the file's order, and a text
 * that lost its first new line gets it back: a text box can't start with one.
 */
function keepUnchanged(fields: Field[], existing: { data: Record<string, unknown>; body: string }, result: { data: Record<string, unknown>; body?: string }) {
	for (const f of fields) {
		const now = result.data[f.name], was = existing.data[f.name];
		if (f.type === 'boolean' && now === false && !(f.name in existing.data)) delete result.data[f.name];
		else if (Array.isArray(now) && Array.isArray(was) && sameChoices(now, was)) result.data[f.name] = was;
		else if (typeof was === 'string' && was === '\n' + now) result.data[f.name] = was;
	}
	if (result.body !== undefined && existing.body === '\n' + result.body) result.body = existing.body;
}

/** Two lists of plain values holding the same items, in any order */
function sameChoices(a: unknown[], b: unknown[]) {
	if (a.length !== b.length || a.some((v) => typeof v === 'object' && v !== null)) return false;
	const rest = [...b];
	return a.every((v) => {
		const i = rest.indexOf(v);
		return i >= 0 && rest.splice(i, 1).length === 1;
	});
}
