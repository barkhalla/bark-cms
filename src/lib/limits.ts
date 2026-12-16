/**
 * Feature 055: how long a text is, the same in the browser and on the server.
 * Characters as a reader sees them (an emoji or an accented letter is one),
 * in the text as it will be saved: without the spaces around it.
 */
const graphemes = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;

export function charCount(text: string): number {
	const s = text.trim();
	if (!graphemes) return [...s].length;
	let n = 0;
	for (const _ of graphemes.segment(s)) n++;
	return n;
}

export interface Limits {
	minLength?: number;
	maxLength?: number;
	/** saving waits until the text fits; otherwise it's a warning */
	hardLimit?: boolean;
}

export const hasLimit = (f: Limits) => f.maxLength !== undefined || f.minLength !== undefined;

/** Where a text stands against its limits: `over` characters too many, or `missing` to reach the minimum. An empty text breaks no minimum. */
export function measure(f: Limits, text: string) {
	const n = charCount(text);
	const over = f.maxLength !== undefined ? Math.max(0, n - f.maxLength) : 0;
	const missing = n > 0 && f.minLength !== undefined ? Math.max(0, f.minLength - n) : 0;
	return { n, over, missing, broken: over > 0 || missing > 0 };
}

/** The first field of a form whose hard limit isn't met: Save waits for it (FR-5504). Browser only. */
export function heldBy(form: HTMLFormElement): { id: string; field: string; short: boolean } | null {
	const num = (v: string | undefined) => (v ? Number(v) : undefined);
	for (const el of form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-hard-limit]')) {
		const m = measure({ maxLength: num(el.dataset.max), minLength: num(el.dataset.min) }, el.value);
		if (m.broken) return { id: el.id, field: el.dataset.label ?? el.name, short: !m.over };
	}
	return null;
}
