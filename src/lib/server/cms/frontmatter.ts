import { parse, stringify } from 'yaml';

export type Frontmatter = Record<string, unknown>;

export class FrontmatterError extends Error {}

const FENCE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

/** Split a Markdown file into its YAML frontmatter and body. */
export function parseMarkdown(source: string): { data: Frontmatter; body: string } {
	if (!source.startsWith('---')) return { data: {}, body: source };

	const match = FENCE.exec(source);
	if (!match) throw new FrontmatterError('Frontmatter is not closed with ---');

	let data: unknown;
	try {
		data = parse(match[1]) ?? {};
	} catch (e) {
		throw new FrontmatterError((e as Error).message);
	}
	if (typeof data !== 'object' || Array.isArray(data)) {
		throw new FrontmatterError('Frontmatter must be a key/value map');
	}
	return { data: data as Frontmatter, body: match[2] };
}

/** Turn frontmatter + body back into a Markdown file. Key order is preserved. */
export function serializeMarkdown(data: Frontmatter, body: string): string {
	const yaml = Object.keys(data).length ? stringify(data, { lineWidth: 0 }) : '';
	const text = body.endsWith('\n') || body === '' ? body : body + '\n';
	return `---\n${yaml}---\n${text}`;
}
