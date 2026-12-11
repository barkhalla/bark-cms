import { isMap, parse, parseDocument, stringify } from 'yaml';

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

/**
 * Turn frontmatter + body back into a Markdown file. Key order is preserved.
 * Feature 031: given the file as it was, every key whose value didn't change
 * keeps its exact text (quotes, block scalars, comments), and an unchanged
 * body is kept byte for byte, so a save without edits writes the same file.
 */
export function serializeMarkdown(data: Frontmatter, body: string, original?: string): string {
	const kept = original === undefined ? null : keepFormatting(data, body, original);
	if (kept !== null) return kept;
	const yaml = Object.keys(data).length ? stringify(data, { lineWidth: 0 }) : '';
	const text = body.endsWith('\n') || body === '' ? body : body + '\n';
	return `---\n${yaml}---\n${text}`;
}

function same(a: unknown, b: unknown): boolean {
	if (a === b) return true;
	if (a instanceof Date || b instanceof Date) return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
	if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i]));
	if (typeof a === 'object' && typeof b === 'object' && a && b) {
		const ka = Object.keys(a);
		const kb = Object.keys(b);
		return ka.length === kb.length && ka.every((k, i) => k === kb[i] && same((a as Frontmatter)[k], (b as Frontmatter)[k]));
	}
	return false;
}

/** Null when the original can't be followed line by line (no frontmatter, CRLF, a YAML error). */
function keepFormatting(data: Frontmatter, body: string, original: string): string | null {
	if (!original.startsWith('---') || original.includes('\r')) return null;
	const match = FENCE.exec(original);
	if (!match) return null;
	const yaml = match[1] + '\n';
	const doc = parseDocument(yaml);
	if (doc.errors.length || !isMap(doc.contents)) return null;
	const before = (parse(yaml) ?? {}) as Frontmatter;

	const lineStart = (i: number) => yaml.lastIndexOf('\n', i - 1) + 1;
	const lineAfter = (i: number) => {
		const n = yaml.indexOf('\n', Math.max(i - 1, 0));
		return n < 0 ? yaml.length : n + 1;
	};
	const pairs = doc.contents.items.flatMap((pair) => {
		const key = pair.key as { value?: unknown; range?: [number, number, number] } | null;
		const value = pair.value as { range?: [number, number, number] } | null;
		if (!key?.range || typeof key.value !== 'string') return [];
		return [{ name: key.value, start: lineStart(key.range[0]), end: lineAfter(value?.range?.[1] ?? key.range[1]) }];
	});
	if (pairs.length !== doc.contents.items.length || pairs.length === 0) return null;

	let out = yaml.slice(0, pairs[0].start);
	pairs.forEach((p, i) => {
		const next = i + 1 < pairs.length ? pairs[i + 1].start : yaml.length;
		const trailing = yaml.slice(Math.min(p.end, next), next); // blank lines and comments up to the next key
		if (!(p.name in data)) return;
		if (same(before[p.name], data[p.name])) out += yaml.slice(p.start, next);
		else out += stringify({ [p.name]: data[p.name] }, { lineWidth: 0 }) + trailing;
	});
	const added = Object.fromEntries(Object.entries(data).filter(([k]) => !(k in before)));
	if (Object.keys(added).length) out += stringify(added, { lineWidth: 0 });

	const fenceEnd = original.length - match[2].length;
	const closing = original.slice(original.indexOf('\n---', match[1].length + 3) + 1, fenceEnd); // "---\n"
	const text = body === match[2] ? body : body.endsWith('\n') || body === '' ? body : body + '\n';
	return `---\n${out}${closing}${text}`;
}
