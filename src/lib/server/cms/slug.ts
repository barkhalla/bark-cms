const GERMAN: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' };
// Latin letters that don't come apart into a letter and an accent
const LATIN: Record<string, string> = { ø: 'o', ł: 'l', đ: 'd', ð: 'd', þ: 'th', æ: 'ae', œ: 'oe', ı: 'i' };

/**
 * "Über Hamburg!" → "ueber-hamburg" (FR-005). Accents come off Latin letters.
 * Feature 042: other alphabets keep their letters, "Привет, Гамбург" →
 * "привет-гамбург"; with `latinOnly` (media files, field names) they are
 * dropped as before. Returns "untitled" if nothing is left.
 */
export function slugify(title: string, latinOnly = false): string {
	const slug = title
		.toLowerCase()
		.replace(/[äöüß]/g, (c) => GERMAN[c])
		.replace(/[øłđðþæœı]/g, (c) => LATIN[c])
		.normalize('NFKD')
		// only after a Latin letter: й and ё stay themselves, and so does Greek
		.replace(/([a-z])[̀-ͯ]+/g, '$1')
		.normalize('NFC')
		.replace(latinOnly ? /[^a-z0-9]+/g : /[^\p{L}\p{N}\p{M}]+/gu, '-')
		.replace(/^-+|-+$/g, '');
	return slug || 'untitled';
}

// A letter or digit of any alphabet first, then letters, digits, marks, "-" and "_".
// Never "/", "\", ".", a space or a control character (FR-011).
const SAFE_SLUG = /^[\p{L}\p{N}][\p{L}\p{N}\p{M}_-]*$/u;

/** Whitelist check: a slug can never contain "/", "\" or ".." (FR-011). */
export function isSafeSlug(slug: string): boolean {
	return slug.length <= 200 && slug === slug.normalize('NFC') && SAFE_SLUG.test(slug);
}

/**
 * Feature 043: a new entry's name from the collection's pattern, e.g.
 * `{{year}}-{{month}}-{{day}}-{{slug}}` → `2026-12-15-hello`. The date is the
 * entry's first date field when filled, otherwise today (UTC).
 */
export function slugFromPattern(
	collection: { slug?: string; fields: { name: string; type: string }[] },
	data: Record<string, unknown>,
	title: string,
	now = new Date()
): string {
	const dateField = collection.fields.find((f) => f.type === 'date' || f.type === 'datetime');
	const dated = dateField ? String(data[dateField.name] ?? '') : '';
	const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(dated);
	const iso = now.toISOString();
	const [year, month, day] = m ? [m[1], m[2], m[3]] : [iso.slice(0, 4), iso.slice(5, 7), iso.slice(8, 10)];
	const [hour, minute] = m?.[4] ? [m[4], m[5]] : m ? ['00', '00'] : [iso.slice(11, 13), iso.slice(14, 16)];
	const vars: Record<string, string> = { year, month, day, hour, minute, slug: slugify(title) };
	const name = collection
		.slug!.replace(/\{\{\s*([^}]*?)\s*\}\}/g, (_, token: string) => {
			if (token.startsWith('fields.')) {
				const value = data[token.slice('fields.'.length)];
				return value == null || value === '' ? '' : slugify(String(value));
			}
			return vars[token] ?? '';
		})
		.replace(/-{2,}/g, '-')
		.replace(/^[-_]+|[-_]+$/g, '');
	return isSafeSlug(name) ? name : slugify(title);
}

/** Feature 043: compare two field values for the entry list; missing values go last. */
export function compareValues(a: unknown, b: unknown, order: 'asc' | 'desc'): number {
	const missing = (v: unknown) => v == null || v === '';
	if (missing(a) || missing(b)) return missing(a) === missing(b) ? 0 : missing(a) ? 1 : -1;
	const sign = order === 'desc' ? -1 : 1;
	if (typeof a === 'number' && typeof b === 'number') return sign * (a - b);
	if (typeof a === 'boolean' && typeof b === 'boolean') return sign * (Number(a) - Number(b));
	const text = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v));
	return sign * text(a).localeCompare(text(b), undefined, { numeric: true, sensitivity: 'base' });
}
