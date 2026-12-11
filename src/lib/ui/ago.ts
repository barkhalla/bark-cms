import { translate, type Lang } from './index.ts';

/** "2 minutes ago", "vor 2 Minuten" (feature 029: in the interface language). Server and browser alike. */
export function ago(date: string | number, lang: Lang, now = Date.now()) {
	const s = Math.max(0, Math.round((now - (typeof date === 'number' ? date : Date.parse(date))) / 1000));
	if (Number.isNaN(s)) return '';
	if (s < 60) return translate(lang, 'time.justNow');
	const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'always' });
	if (s < 3600) return rtf.format(-Math.floor(s / 60), 'minute');
	if (s < 86400) return rtf.format(-Math.floor(s / 3600), 'hour');
	return rtf.format(-Math.floor(s / 86400), 'day');
}
