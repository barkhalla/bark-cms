// Feature 029: Bark's own interface in English, German and Spanish. Shared by the
// server and the browser. The site's content is never translated by this: only
// Bark's buttons, menus and messages.
import { en, type Key } from './en.ts';
import { de } from './de.ts';
import { es } from './es.ts';

export const LANGS = ['en', 'de', 'es'] as const;
export type Lang = (typeof LANGS)[number];
export type { Key };
export type Params = Record<string, string | number>;
/** A message: text with {placeholders}, or a function for plurals and the like. */
export type Message = string | ((p: Params) => string);
export type Messages = Record<Key, Message>;

/** Each language by its own name, as the switcher shows it. */
export const LANG_NAMES: Record<Lang, string> = { en: 'English', de: 'Deutsch', es: 'Español' };

const ALL: Record<Lang, Messages> = { en, de, es };

export const isLang = (v: unknown): v is Lang => typeof v === 'string' && (LANGS as readonly string[]).includes(v);

/** The text for a key, in a language; English if a language lacks it. */
export function translate(lang: Lang, key: Key, params: Params = {}): string {
	const m = ALL[lang]?.[key] ?? en[key];
	if (typeof m === 'function') return m(params);
	return m.replace(/\{(\w+)\}/g, (all, name) => (name in params ? String(params[name]) : all));
}

export type T = (key: Key, params?: Params) => string;
export const translator = (lang: Lang): T => (key, params) => translate(lang, key, params);

/** The best of our languages in an Accept-Language header ("de-AT,de;q=0.9,en;q=0.8"), or null. */
export function fromBrowser(header: string | null | undefined): Lang | null {
	if (!header) return null;
	const wanted = header
		.split(',')
		.map((part, i) => {
			const [tag, ...rest] = part.trim().split(';');
			const q = Number(rest.find((r) => r.trim().startsWith('q='))?.split('=')[1] ?? 1);
			return { base: tag.trim().toLowerCase().split('-')[0], q: Number.isFinite(q) ? q : 0, i };
		})
		.filter((w) => w.q > 0)
		.sort((a, b) => b.q - a.q || a.i - b.i);
	return wanted.map((w) => w.base).find(isLang) ?? null;
}

/** The cookie that keeps a person's own choice, on their device. */
export const LANG_COOKIE = 'bark-lang';
