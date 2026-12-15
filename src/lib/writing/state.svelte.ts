// Feature 045: what the entry page knows about writing patterns. The entry form makes
// one and shares it; each markdown field reports its marks here, and the Writing
// patterns box reads them. The writer's own choices stay in their browser.
import { getContext, setContext } from 'svelte';
import type { PlacedMark } from '../richtext/writing.ts';
import { WRITING_LANGS, type WritingLang } from './rules.ts';

export interface WritingConfig {
	language: WritingLang | null;
	off: string[];
	phrases: { text: string; tip?: string }[];
}

export interface FieldMarks {
	label: string;
	lang: WritingLang | null;
	marks: PlacedMark[];
	words: number;
	open: (index: number) => void;
	refresh: () => void;
}

const HIDDEN = 'bark:writing-off';
const IGNORED = 'bark:writing-ignored';
const KEY = Symbol('bark-writing');

export class WritingState {
	config: WritingConfig;
	/** this page's file: ignored marks are kept per file */
	file: string;
	/** Feature 024: the page's languages, when its fields come per language */
	locales: string[];
	hidden = $state(false);
	/** false until the first editor has reported */
	ready = $state(false);
	fields = $state<Record<string, FieldMarks>>({});
	#ignored = new Set<string>();

	constructor(config: WritingConfig, file: string, locales: string[] = []) {
		this.config = config;
		this.file = file;
		this.locales = locales;
		if (typeof localStorage !== 'undefined') {
			this.hidden = localStorage.getItem(HIDDEN) === '1';
			try {
				for (const key of JSON.parse(localStorage.getItem(IGNORED) ?? '[]')) this.#ignored.add(key);
			} catch {
				/* a broken list is no list */
			}
		}
	}

	/** The content's language of a field: its locale on a page in several languages */
	langOf(name: string): WritingLang | null {
		const locale = this.locales.find((l) => name.startsWith(`${l}.`));
		if (locale) {
			const short = locale.slice(0, 2).toLowerCase();
			return (WRITING_LANGS as readonly string[]).includes(short) ? (short as WritingLang) : null;
		}
		return this.config.language;
	}

	isIgnored = (key: string) => this.#ignored.has(`${this.file}\u0000${key}`);

	ignore(key: string) {
		this.#ignored.add(`${this.file}\u0000${key}`);
		// the newest 500 are enough
		localStorage.setItem(IGNORED, JSON.stringify([...this.#ignored].slice(-500)));
		for (const f of Object.values(this.fields)) f.refresh();
	}

	setHidden(hidden: boolean) {
		this.hidden = hidden;
		localStorage.setItem(HIDDEN, hidden ? '1' : '0');
		for (const f of Object.values(this.fields)) f.refresh();
	}

	report(id: string, field: FieldMarks) {
		this.fields[id] = field;
		this.ready = true;
	}

	forget(id: string) {
		delete this.fields[id];
	}

	get total() {
		return Object.values(this.fields).reduce((n, f) => n + f.marks.length, 0);
	}

	get words() {
		return Object.values(this.fields).reduce((n, f) => n + f.words, 0);
	}
}

export const setWriting = (state: WritingState | null) => setContext(KEY, state);
export const getWriting = () => getContext<WritingState | null>(KEY) ?? null;
