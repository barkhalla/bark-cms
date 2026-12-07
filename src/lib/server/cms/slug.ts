const GERMAN: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' };

/** "Über Hamburg!" → "ueber-hamburg" (FR-005). Returns "untitled" if nothing is left. */
export function slugify(title: string): string {
	const slug = title
		.toLowerCase()
		.replace(/[äöüß]/g, (c) => GERMAN[c])
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
	return slug || 'untitled';
}

const SAFE_SLUG = /^[a-z0-9][a-z0-9-]*$/;

/** Whitelist check: a slug can never contain "/", "\" or ".." (FR-011). */
export function isSafeSlug(slug: string): boolean {
	return SAFE_SLUG.test(slug);
}
