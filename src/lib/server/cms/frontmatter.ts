import { isMap, parse, parseDocument, stringify } from 'yaml';
import { parse as parseToml, patch as patchToml, stringify as stringifyToml } from '@decimalturn/toml-patch';

export type Frontmatter = Record<string, unknown>;

/** Feature 052: YAML between ---, TOML between +++, or a JSON object at the top (Hugo) */
export type FrontmatterFormat = 'yaml' | 'toml' | 'json';
export const FRONTMATTER_FORMATS: FrontmatterFormat[] = ['yaml', 'toml', 'json'];

export class FrontmatterError extends Error {}

const FENCE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;
const TOML_FENCE = /^\+\+\+\r?\n(?:([\s\S]*?)\r?\n)??\+\+\+[ \t]*(?:\r?\n|$)([\s\S]*)$/;

/** Feature 052: the front matter format a file starts with, null when it has none */
export function frontmatterFormat(source: string): FrontmatterFormat | null {
	if (source.startsWith('---')) return 'yaml';
	if (source.startsWith('+++')) return 'toml';
	if (source.startsWith('{')) return 'json';
	return null;
}

/** Options for writing a file afresh: its format, and the keys of date fields (TOML writes those as dates). */
export interface WriteOptions {
	format?: FrontmatterFormat;
	dates?: string[];
}

/** Split a Markdown file into its frontmatter and body. */
export function parseMarkdown(source: string): { data: Frontmatter; body: string; format?: FrontmatterFormat } {
	const format = frontmatterFormat(source);
	if (format === 'toml') {
		const match = TOML_FENCE.exec(source);
		if (!match) throw new FrontmatterError('Front matter is not closed with +++');
		return { data: fromToml(readToml(match[1] ?? '')) as Frontmatter, body: match[2], format };
	}
	if (format === 'json') {
		const found = scanJson(source);
		if (!found) throw new FrontmatterError('Front matter is not a valid JSON object');
		let data: unknown;
		try {
			data = JSON.parse(source.slice(0, found.end));
		} catch (e) {
			throw new FrontmatterError((e as Error).message);
		}
		return { data: data as Frontmatter, body: source.slice(found.end).replace(/^\r?\n/, ''), format };
	}
	if (format !== 'yaml') return { data: {}, body: source };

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
	return { data: data as Frontmatter, body: match[2], format };
}

/**
 * Turn frontmatter + body back into a Markdown file. Key order is preserved.
 * Feature 031: given the file as it was, every key whose value didn't change
 * keeps its exact text (quotes, block scalars, comments), and an unchanged
 * body is kept byte for byte, so a save without edits writes the same file.
 * Feature 052: the file keeps its format; a new one is written in `options.format`.
 */
export function serializeMarkdown(data: Frontmatter, body: string, original?: string, options: WriteOptions = {}): string {
	const format = (original !== undefined && frontmatterFormat(original)) || options.format || 'yaml';
	if (original !== undefined) {
		const kept =
			format === 'toml' ? keepToml(data, body, original, options) : format === 'json' ? keepJson(data, body, original) : keepFormatting(data, body, original);
		if (kept !== null) return kept;
	}
	const text = body.endsWith('\n') || body === '' ? body : body + '\n';
	if (format === 'toml') return `+++\n${tomlText(data, {}, options.dates)}+++\n${text}`;
	if (format === 'json') return `${JSON.stringify(data, null, 2)}\n${text}`;
	const yaml = Object.keys(data).length ? stringify(data, { lineWidth: 0 }) : '';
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

/** The body as written: kept byte for byte when unchanged, else ending in a line break */
const bodyText = (body: string, was: string) => (body === was ? body : body.endsWith('\n') || body === '' ? body : body + '\n');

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
	return `---\n${out}${closing}${bodyText(body, match[2])}`;
}

// --- TOML (feature 052) ----------------------------------------------------------

function readToml(text: string): Record<string, unknown> {
	try {
		return parseToml(text) as Record<string, unknown>;
	} catch (e) {
		const lines = (e as Error).message.split('\n'); // "Error parsing TOML (1, 1):", the line, "^", the reason
		throw new FrontmatterError(`${lines.at(-1)} ${lines[0].replace(/^Error parsing TOML /, 'at ').replace(/:$/, '')}`.trim());
	}
}

/** TOML values as Bark holds them: dates and times as their text, plain objects, safe numbers */
function fromToml(value: unknown): unknown {
	if (value instanceof Date) return (value as { originalFormat?: string }).originalFormat ?? value.toISOString();
	if (typeof value === 'bigint') return Number.isSafeInteger(Number(value)) ? Number(value) : String(value);
	if (Array.isArray(value)) return value.map(fromToml);
	if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fromToml(v)]));
	return value;
}

const DATE_TEXT = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?)?$/i;

/** A TOML date for a text like 2026-10-02 or 2026-10-02T09:30:00+02:00, else null */
function tomlDate(text: string): Date | null {
	if (!DATE_TEXT.test(text)) return null;
	try {
		const v = (parseToml(`v = ${text}`) as { v?: unknown }).v;
		return v instanceof Date ? v : null;
	} catch {
		return null;
	}
}

/**
 * Bark's value → a TOML value, with the value the file had as a guide: a date stays
 * a date, a quoted text stays text. Null has no TOML form, so it is left out (undefined).
 */
function toToml(value: unknown, was: unknown, isDate = false): unknown {
	if (value === null || value === undefined) return undefined;
	if (typeof value === 'string') return ((was instanceof Date || (was === undefined && isDate)) && tomlDate(value)) || value;
	if (Array.isArray(value)) {
		const old = Array.isArray(was) ? was : [];
		return value.map((v, i) => toToml(v, old[i] ?? old[0])).filter((v) => v !== undefined);
	}
	if (typeof value === 'object') {
		const old = was && typeof was === 'object' && !(was instanceof Date) ? (was as Record<string, unknown>) : {};
		const out: Record<string, unknown> = {};
		for (const [k, v] of Object.entries(value)) {
			const t = toToml(v, old[k]);
			if (t !== undefined) out[k] = t;
		}
		return out;
	}
	return value;
}

/** The TOML object to write: unchanged keys keep the file's own value (and so its text) */
function tomlData(data: Frontmatter, raw: Record<string, unknown>, dates: string[] = []): Record<string, unknown> {
	const out: Record<string, unknown> = {};
	for (const [k, v] of Object.entries(data)) {
		const t = k in raw && same(fromToml(raw[k]), v) ? raw[k] : toToml(v, raw[k], dates.includes(k));
		if (t !== undefined) out[k] = t;
	}
	return out;
}

function tomlText(data: Frontmatter, raw: Record<string, unknown>, dates?: string[]): string {
	const out = tomlData(data, raw, dates);
	return Object.keys(out).length ? stringifyToml(out) : '';
}

function keepToml(data: Frontmatter, body: string, original: string, options: WriteOptions): string | null {
	const match = TOML_FENCE.exec(original);
	if (!match) return null;
	const inner = match[1] ?? '';
	let raw: Record<string, unknown>;
	try {
		raw = parseToml(inner) as Record<string, unknown>;
	} catch {
		return null;
	}
	const head = original.slice(0, original.indexOf('\n') + 1); // "+++\n"
	const fenceEnd = original.length - match[2].length;
	const innerEnd = head.length + inner.length;
	const nl = match[1] === undefined ? '' : original.startsWith('\r\n', innerEnd) ? '\r\n' : '\n';
	const closing = original.slice(innerEnd + nl.length, fenceEnd);
	const before = fromToml(raw) as Frontmatter;
	const unchanged = same(before, Object.fromEntries(Object.entries(data).filter(([, v]) => v !== null && v !== undefined)));

	let text: string;
	if (unchanged) text = inner + nl;
	else if (!inner.trim()) text = tomlText(data, raw, options.dates);
	else {
		try {
			const eol = original.includes('\r\n') ? '\r\n' : '\n';
			text = patchToml(inner + eol, tomlData(data, raw, options.dates));
		} catch {
			return null;
		}
	}
	return `${head}${text}${closing}${bodyText(body, match[2])}`;
}

// --- JSON (feature 052) ----------------------------------------------------------

interface JsonKey {
	name: string;
	/** where the key's quotes start and end */
	start: number;
	keyEnd: number;
	/** where its value starts and ends */
	valueStart: number;
	end: number;
}

/** The top-level keys of the JSON object a text starts with, and where the object ends; null if it isn't one */
function scanJson(text: string): { keys: JsonKey[]; end: number } | null {
	let i = 0;
	const ws = () => {
		while (i < text.length && ' \t\r\n'.includes(text[i])) i++;
	};
	const str = () => {
		if (text[i] !== '"') return false;
		for (i++; i < text.length; i++) {
			if (text[i] === '\\') i++;
			else if (text[i] === '"') return ++i, true;
		}
		return false;
	};
	const value = (): boolean => {
		if (text[i] === '"') return str();
		if (text[i] === '{' || text[i] === '[') {
			let depth = 0;
			while (i < text.length) {
				const c = text[i];
				if (c === '"') {
					if (!str()) return false;
					continue;
				}
				if (c === '{' || c === '[') depth++;
				else if (c === '}' || c === ']') depth--;
				i++;
				if (depth === 0) return true;
			}
			return false;
		}
		const from = i;
		while (i < text.length && !',}] \t\r\n'.includes(text[i])) i++;
		return i > from;
	};

	if (text[0] !== '{') return null;
	i = 1;
	const keys: JsonKey[] = [];
	ws();
	if (text[i] === '}') return { keys, end: i + 1 };
	while (i < text.length) {
		const start = i;
		if (!str()) return null;
		const keyEnd = i;
		let name: string;
		try {
			name = JSON.parse(text.slice(start, keyEnd));
		} catch {
			return null;
		}
		ws();
		if (text[i++] !== ':') return null;
		ws();
		const valueStart = i;
		if (!value()) return null;
		keys.push({ name, start, keyEnd, valueStart, end: i });
		ws();
		if (text[i] === '}') return { keys, end: i + 1 };
		if (text[i++] !== ',') return null;
		ws();
	}
	return null;
}

function keepJson(data: Frontmatter, body: string, original: string): string | null {
	const found = scanJson(original);
	if (!found || !found.keys.length) return null;
	let before: Frontmatter;
	try {
		before = JSON.parse(original.slice(0, found.end));
	} catch {
		return null;
	}
	const { keys } = found;
	const eol = original.includes('\r\n') ? '\r\n' : '\n';
	const rest = original.slice(found.end);
	const was = rest.replace(/^\r?\n/, '');
	const afterObject = rest.slice(0, rest.length - was.length);

	/** A value written at a key's place, indented like the key's line */
	const render = (v: unknown, at: JsonKey) => {
		const line = original.lastIndexOf('\n', at.start) + 1;
		const indent = original.slice(line, at.start);
		const multiline = original.slice(0, keys[0].start).includes('\n') && /^[ \t]*$/.test(indent);
		if (!multiline) return JSON.stringify(v);
		const unit = original.slice(original.lastIndexOf('\n', keys[0].start) + 1, keys[0].start) || '  ';
		return JSON.stringify(v, null, unit).split('\n').join(eol + indent);
	};

	let out = original.slice(0, keys[0].start);
	let first = true;
	keys.forEach((k, i) => {
		if (!(k.name in data)) return;
		if (!first) out += original.slice(keys[i - 1].end, k.start);
		first = false;
		const kept = same(before[k.name], data[k.name]);
		out += original.slice(k.start, k.valueStart) + (kept ? original.slice(k.valueStart, k.end) : render(data[k.name], k));
	});
	const last = keys[keys.length - 1];
	const sep = keys.length > 1 ? original.slice(keys[keys.length - 2].end, last.start) : `,${eol}  `;
	const colon = original.slice(last.keyEnd, last.valueStart);
	for (const [name, v] of Object.entries(data)) {
		if (name in before) continue;
		out += (first ? '' : sep) + JSON.stringify(name) + colon + render(v, last);
		first = false;
	}
	if (first) return null; // nothing left: written afresh as {}
	out += original.slice(last.end, found.end);
	const text = bodyText(body, was);
	return `${out}${afterObject || (text ? eol : '')}${text}`;
}
