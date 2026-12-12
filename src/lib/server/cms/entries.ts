// Feature 037: entry files of a folder collection, in Markdown, JSON or YAML.
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import { ConfigError, type Collection } from './config';
import { joinPath } from './files';
import { parseMarkdown, serializeMarkdown, type Frontmatter } from './frontmatter';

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

export function parseEntry(collection: Collection, text: string): { data: Frontmatter; body: string } {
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

export function serializeEntry(collection: Collection, data: Frontmatter, body: string, source?: string): string {
	const ext = extensionOf(collection);
	if (ext === 'json') return `${JSON.stringify(data, null, 2)}\n`;
	if (ext !== 'md') return stringifyYaml(data, { lineWidth: 0 });
	return serializeMarkdown(data, body, source);
}
