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
/** Feature 055: a field whose hard limit isn't met */
export interface Problem {
	id: string;
	field: string;
	short: boolean;
	/** characters to remove, or to add */
	n: number;
	max?: number;
	min?: number;
}

/** every field in the form whose hard limit isn't met, in the form's order */
export function problemsIn(form: HTMLFormElement): Problem[] {
	const num = (v: string | undefined) => (v ? Number(v) : undefined);
	const found: Problem[] = [];
	for (const el of form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-hard-limit]')) {
		const max = num(el.dataset.max);
		const min = num(el.dataset.min);
		const m = measure({ maxLength: max, minLength: min }, el.value);
		if (!m.broken) continue;
		found.push({ id: el.id, field: el.dataset.label ?? el.name, short: !m.over, n: m.over || m.missing, max, min });
	}
	return found;
}

/** a link to a field: put the cursor in it, not only scroll to it */
export function goTo(e: MouseEvent, id: string) {
	const el = document.getElementById(id);
	if (!el) return;
	e.preventDefault();
	el.focus({ preventScroll: true });
	el.scrollIntoView({ block: 'center' });
}
