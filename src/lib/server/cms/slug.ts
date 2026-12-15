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
