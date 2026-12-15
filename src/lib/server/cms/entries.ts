// Feature 037: entry files of a folder collection, in Markdown, JSON or YAML.
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import { ConfigError, type Collection } from './config';
import { joinPath } from './files';
import { frontmatterFormat, parseMarkdown, serializeMarkdown, type Frontmatter, type FrontmatterFormat } from './frontmatter';

export const ENTRY_EXTENSIONS = ['md', 'json', 'yml', 'yaml'] as const;
export type EntryExtension = (typeof ENTRY_EXTENSIONS)[number];

export const extensionOf = (collection: Collection): EntryExtension => collection.extension ?? 'md';

/** Markdown entries have a body; JSON and YAML ones keep markdown fields as keys */
export const hasBody = (collection: Collection) => extensionOf(collection) === 'md';

export function entryPath(collection: Collection, slug: string): string {
	return joinPath(collection.folder, `${slug}.${extensionOf(collection)}`);
}

/** The slug of an entry file, or null when the file isn't one of the collection's entries */
export function entrySlug(collection: Collection, path: string): string | null {
	const name = path.split('/').pop()!;
	const end = `.${extensionOf(collection)}`;
	return name.endsWith(end) && name.length > end.length ? name.slice(0, -end.length) : null;
}

export function parseEntry(collection: Collection, text: string): { data: Frontmatter; body: string; format?: FrontmatterFormat } {
	const ext = extensionOf(collection);
	if (ext === 'md') return parseMarkdown(text);
	let data: unknown;
	try {
		data = ext === 'json' ? JSON.parse(text) : parseYaml(text);
	} catch (e) {
		throw new ConfigError(`not valid ${ext === 'json' ? 'JSON' : 'YAML'} (${(e as Error).message})`);
	}
	if (data == null) data = {};
	if (typeof data !== 'object' || Array.isArray(data)) throw new ConfigError('must hold a set of fields, not a list or a value');
	return { data: data as Frontmatter, body: '' };
}

/** Feature 052: `format` is the front matter of a file written afresh (a new entry, a renamed key) */
export function serializeEntry(collection: Collection, data: Frontmatter, body: string, source?: string, format?: FrontmatterFormat): string {
	const ext = extensionOf(collection);
	if (ext === 'json') return `${JSON.stringify(data, null, 2)}\n`;
	if (ext !== 'md') return stringifyYaml(data, { lineWidth: 0 });
	return serializeMarkdown(data, body, source, { format, dates: dateKeys(collection.fields) });
}

/** Feature 052: the keys of date and time fields, which TOML writes as dates */
export const dateKeys = (fields: { name: string; type: string }[]) => fields.filter((f) => f.type === 'date' || f.type === 'datetime').map((f) => f.name);

/**
 * Feature 052: the front matter of a new entry: the collection's `frontmatter`, else
 * the format most of its entries have; YAML when there are none or it's a tie.
 */
export function newEntryFormat(collection: Collection, files: { path: string; text: string }[]): FrontmatterFormat {
	if (collection.frontmatter) return collection.frontmatter;
	const count: Record<string, number> = {};
	for (const f of files) {
		if (entrySlug(collection, f.path) === null) continue;
		const format = frontmatterFormat(f.text);
		if (format) count[format] = (count[format] ?? 0) + 1;
	}
	const [top, second] = Object.entries(count).sort((a, b) => b[1] - a[1]);
	return top && (!second || top[1] > second[1]) ? (top[0] as FrontmatterFormat) : 'yaml';
}
