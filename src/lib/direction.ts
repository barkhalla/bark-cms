// Feature 046: which way a language is written. Shared by the server and the browser,
// with no dependence on Intl.Locale's textInfo (Firefox doesn't have it).

export type Dir = 'ltr' | 'rtl' | 'auto';

/** Languages written right to left by default */
const RTL_LANGS = new Set(['ar', 'arc', 'ckb', 'dv', 'fa', 'he', 'iw', 'ks', 'mzn', 'nqo', 'ps', 'sd', 'syr', 'ug', 'ur', 'yi']);
/** Scripts written right to left, for codes like `az-Arab` or `pa-Arab` */
const RTL_SCRIPTS = new Set(['adlm', 'arab', 'hebr', 'nkoo', 'rohg', 'syrc', 'thaa']);

/** The content's `lang` and `dir`: the language when it's known, `dir="auto"` when it isn't */
export interface ContentLang {
	lang?: string;
	dir: Dir;
}

/** `ar` → rtl, `en` → ltr, `ku-Arab` → rtl, `ar-Latn` → ltr; no code → auto */
export function dirOf(code: string | null | undefined): Dir {
	if (!code) return 'auto';
	const [lang, ...rest] = code.toLowerCase().split(/[-_]/);
	const script = rest.find((part) => part.length === 4);
	if (script) return RTL_SCRIPTS.has(script) ? 'rtl' : 'ltr';
	return RTL_LANGS.has(lang) ? 'rtl' : 'ltr';
}

export function contentLang(code: string | null | undefined): ContentLang {
	return code ? { lang: code, dir: dirOf(code) } : { dir: 'auto' };
}

/** Feature 047: the languages Settings offers for the content; any other code goes in "Another language" */
export const CONTENT_LANGS = ['en', 'es', 'de', 'fr', 'it', 'pt', 'nl', 'pl', 'tr', 'ru', 'uk', 'ar', 'he', 'fa', 'ur', 'ja', 'zh', 'ko'] as const;

/** A language's name in that language: `ar` → العربية; the code itself when the browser doesn't know it */
export function nativeName(code: string): string {
	try {
		const name = new Intl.DisplayNames([code], { type: 'language' }).of(code);
		return name ? name.charAt(0).toLocaleUpperCase(code) + name.slice(1) : code;
	} catch {
		return code;
	}
}
