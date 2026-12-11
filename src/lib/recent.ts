// Feature 030: the pages this browser opened last, for the home page's "Continue".
// Kept in the browser, not the repository: they are one person's, and need no request.

export interface Recent {
	href: string;
	label: string;
	collection: string;
	/** ms since epoch */
	at: number;
}

const KEY = 'bark:recent';
const KEEP = 5;

export function recents(): Recent[] {
	try {
		const list = JSON.parse(localStorage.getItem(KEY) ?? '[]');
		return Array.isArray(list) ? list.filter((r) => typeof r?.href === 'string' && typeof r?.label === 'string') : [];
	} catch {
		return []; // storage off or full: the home page just offers to start
	}
}

export function remember(page: Omit<Recent, 'at'>) {
	try {
		const list = [{ ...page, at: Date.now() }, ...recents().filter((r) => r.href !== page.href)].slice(0, KEEP);
		localStorage.setItem(KEY, JSON.stringify(list));
	} catch {
		// nothing to do: remembering is a convenience
	}
}
