// Feature 045: the writing check. Plain functions with no editor or server code,
// shared by the editor plugin, `bark check` and the tests. The input is the text
// of each block (paragraph, heading, list item); marks point into those blocks.

import { AND, ANSWER, CONNECTORS, MONTHS, PHRASES, STOP, TEXTS, type RuleId, type WritingLang } from './rules.ts';

export { RULE_IDS, TEXTS, WRITING_LANGS, type RuleId, type WritingLang } from './rules.ts';

export interface Block {
	text: string;
	/** headings and list items take part in phrase rules only */
	kind?: 'paragraph' | 'heading' | 'item';
}

export interface Mark {
	block: number;
	from: number;
	to: number;
	rule: RuleId;
	/** for the site's own phrases: their tip */
	tip?: string;
}

export interface OwnPhrase {
	text: string;
	tip?: string;
}

export interface Options {
	off?: string[];
	phrases?: OwnPhrase[];
}

export interface Analysis {
	marks: Mark[];
	words: number;
}

const L = '\\p{L}\\p{N}';
const word = (source: string) => new RegExp(`(?<![${L}])(?:${source})(?![${L}])`, 'giu');
/** Feature 049: openers and closers count only at the start of a sentence or a line */
const OPENING: RuleId[] = ['stock-opener', 'closer'];
const atStart = (source: string) => new RegExp(`(?<=(?:^|[.!?…:\\n])[\\s"'«»“”„‘’‚()\\[\\]¿¡]*)(?:${source})(?![${L}])`, 'giu');
const cache = new Map<string, RegExp[]>();
function compiled(lang: WritingLang, rule: RuleId): RegExp[] {
	const key = `${lang}:${rule}`;
	if (!cache.has(key)) cache.set(key, (PHRASES[lang][rule] ?? []).map(OPENING.includes(rule) ? atStart : word));
	return cache.get(key)!;
}

/** Typographic apostrophes count as straight ones */
const norm = (text: string) => text.replace(/[’‘]/g, "'");

export interface Sentence {
	from: number;
	to: number;
	text: string;
	words: number;
}

/** Sentences of a block, with positions; abbreviations aren't special, which is fine for counting */
export function sentences(text: string): Sentence[] {
	const out: Sentence[] = [];
	const re = /[^.!?…]+(?:[.!?…]+["»”')\]]*|$)/g;
	for (const m of text.matchAll(re)) {
		const lead = m[0].length - m[0].trimStart().length;
		const body = m[0].trim();
		if (!body) continue;
		const from = m.index! + lead;
		out.push({
			from,
			to: from + body.length,
			text: body,
			words: countWords(body)
		});
	}
	return out;
}

export const countWords = (text: string) => (text.match(new RegExp(`[${L}][${L}'’-]*`, 'gu')) ?? []).length;

export function analyze(blocks: Block[], lang: WritingLang | null, options: Options = {}): Analysis {
	const off = new Set(options.off ?? []);
	const on = (rule: RuleId) => !off.has(rule);
	const marks: Mark[] = [];
	const words = blocks.reduce((n, b) => n + countWords(b.text), 0);
	const paragraphs = blocks.map((b, i) => ({ ...b, i })).filter((b) => (b.kind ?? 'paragraph') === 'paragraph' && b.text.trim());

	blocks.forEach((block, i) => {
		const text = norm(block.text);
		if (lang) {
			for (const rule of ['not-x-but-y', 'stock-opener', 'signpost', 'inflated', 'closer'] as const) {
				if (!on(rule)) continue;
				for (const re of compiled(lang, rule))
					for (const m of text.matchAll(re))
						if (!quoted(text, m.index!))
							marks.push({
								block: i,
								from: m.index!,
								to: m.index! + m[0].length,
								rule
							});
			}
		}
		if (on('own')) {
			for (const phrase of options.phrases ?? []) {
				const escaped = phrase.text
					.trim()
					.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
					.replace(/\s+/g, '\\s+');
				if (!escaped) continue;
				for (const m of text.matchAll(word(escaped)))
					if (!quoted(text, m.index!))
						marks.push({
							block: i,
							from: m.index!,
							to: m.index! + m[0].length,
							rule: 'own',
							...(phrase.tip ? { tip: phrase.tip } : {})
						});
			}
		}
	});

	if (lang) {
		if (on('connectors')) connectors(paragraphs, lang, marks);
		if (on('triad')) triads(blocks, lang, marks, words);
		if (on('question-answer')) questions(paragraphs, lang, marks);
		if (on('nothing-concrete')) concrete(paragraphs, lang, marks);
		if (on('ending-repeats')) ending(paragraphs, lang, marks);
	}
	if (on('same-length')) sameLength(paragraphs, marks);

	return { marks: dedupe(marks), words };
}

type Para = Block & { i: number };

/** Quoting a phrase isn't using it: is `at` inside quotation marks? */
export function quoted(text: string, at: number): boolean {
	const before = text.slice(0, at);
	if ((before.match(/"/g) ?? []).length % 2 === 1) return true;
	for (const [open, close] of [
		['“', '”'],
		['«', '»'],
		['„', '“'],
		['‘', '’'],
		['‚', '‘']
	]) {
		const o = before.lastIndexOf(open);
		if (o >= 0 && before.lastIndexOf(close) <= o && (open !== '„' || before.indexOf('“', o + 1) < 0)) return true;
	}
	return false;
}

/** A connector opening two sentences in a row, or three in one paragraph */
function connectors(paragraphs: Para[], lang: WritingLang, marks: Mark[]) {
	const re = new RegExp(`^(?:${CONNECTORS[lang].join('|')})(?![${L}])`, 'iu');
	for (const p of paragraphs) {
		const opening = sentences(norm(p.text)).map((s) => ({
			s,
			m: re.exec(s.text)
		}));
		const hits = opening.filter((o) => o.m);
		const inARow = opening.some((o, k) => o.m && opening[k + 1]?.m);
		if (hits.length >= 3 || inARow)
			for (const { s, m } of hits)
				marks.push({
					block: p.i,
					from: s.from,
					to: s.from + m![0].length,
					rule: 'connectors'
				});
	}
}

/**
 * Lists of three single words ("única, auténtica y memorable."), marked only when
 * they keep coming back: three or more, and at least 3 per 1,000 words. Left alone,
 * because they're facts, not rhythm: lists of examples ("such as…"), lists that run
 * on into a longer phrase ("insects and small mammals"), lists with a short or
 * function word, and lists whose words the text keeps using ("iron, zinc and
 * selenium" in a text about iron and zinc).
 */
function triads(blocks: Block[], lang: WritingLang, marks: Mark[], words: number) {
	const item = `(\\p{Ll}[${L}'-]*)`;
	const re = new RegExp(`(?<![${L}])(?<!(?:${EXAMPLES[lang]}) )${item}, ${item},? ${AND[lang]} ${item}(?=\\s*(?:[.,;:!?)…»"”—–]|$))`, 'gu');
	const all = blocks.map((b) => norm(b.text).toLowerCase()).join('\n');
	const uses = (w: string) => all.match(new RegExp(`(?<![${L}])${w}(?![${L}])`, 'gu'))?.length ?? 0;
	const found: Mark[] = [];
	blocks.forEach((b, i) => {
		for (const m of norm(b.text).matchAll(re)) {
			const items = [m[1], m[2], m[3]];
			if (items.some((w) => [...w].length < 3 || STOP[lang].includes(w) || SHORT[lang].includes(w) || VERB[lang]?.test(w))) continue;
			if (items.filter((w) => uses(w) > 1).length >= 2) continue;
			found.push({
				block: i,
				from: m.index!,
				to: m.index! + m[0].length,
				rule: 'triad'
			});
		}
	});
	if (found.length >= 3 && (found.length * 1000) / Math.max(1, words) >= TRIAD_RATE) marks.push(...found);
}
/** Words too small to make a list of three, besides the `STOP` words */
const SHORT: Record<WritingLang, string[]> = {
	es: 'sí no más menos otro otra otros otras algo nada mucho poco bien mal'.split(' '),
	en: 'the for and not yes even other another more less much well also whether'.split(' '),
	de: 'ja nein mehr weniger viel wenig gut auch'.split(' ')
};
/** Spanish imperatives with a pronoun ("ábrelo", "ponlo"): instructions, not rhythm */
const VERB: Partial<Record<WritingLang, RegExp>> = {
	es: /^(?:\p{L}*[áéíó]\p{L}*(?:lo|la|los|las|le|les|me|te|se|nos)|(?:pon|haz|di|ten|sal|ven|ve)(?:lo|la|los|las|le|les|me|te|se|nos))$/u
};
export let TRIAD_RATE = 3;
const EXAMPLES: Record<WritingLang, string> = {
	es: 'como|incluidos?|entre ellos',
	en: 'such as|like|including|e\\.g\\.',
	de: 'wie|etwa|z\\. ?B\\.|darunter'
};

/** A question answered by the next sentence */
function questions(paragraphs: Para[], lang: WritingLang, marks: Mark[]) {
	const answer = new RegExp(`^${ANSWER[lang]}(?![${L}])`, 'iu');
	for (const p of paragraphs) {
		const list = sentences(norm(p.text));
		list.forEach((s, k) => {
			const next = list[k + 1];
			if (s.text.endsWith('?') && s.words <= 15 && next && answer.test(next.text)) {
				marks.push({
					block: p.i,
					from: s.from,
					to: next.from + answer.exec(next.text)![0].length,
					rule: 'question-answer'
				});
			}
		});
	}
}

/** Four or more sentences whose lengths hardly vary: marks the first one */
function sameLength(paragraphs: Para[], marks: Mark[]) {
	for (const p of paragraphs) {
		const list = sentences(p.text).filter((s) => s.words >= 4);
		if (list.length < 4) continue;
		const counts = list.map((s) => s.words);
		const mean = counts.reduce((a, b) => a + b, 0) / counts.length;
		const sd = Math.sqrt(counts.reduce((a, b) => a + (b - mean) ** 2, 0) / counts.length);
		if (mean >= 8 && sd / mean < SAME_LENGTH_CV)
			marks.push({
				block: p.i,
				from: list[0].from,
				to: list[0].to,
				rule: 'same-length'
			});
	}
}
export let SAME_LENGTH_CV = 0.25;

/** A long paragraph without a number, a name, a date, a quotation or a link */
function concrete(paragraphs: Para[], lang: WritingLang, marks: Mark[]) {
	const months = new RegExp(`(?<![${L}])(?:${MONTHS[lang]})(?![${L}])`, 'iu');
	for (const p of paragraphs) {
		if (countWords(p.text) < CONCRETE_WORDS) continue;
		if (/\d|https?:|["“”«»„]|\[/.test(p.text) || months.test(p.text)) continue;
		// a capitalised word inside a sentence is a name; German capitalises every noun
		if (lang !== 'de' && sentences(p.text).some((s) => /\s\p{Lu}\p{Ll}/u.test(s.text.slice(1)))) continue;
		const first = sentences(p.text)[0];
		if (first)
			marks.push({
				block: p.i,
				from: first.from,
				to: first.to,
				rule: 'nothing-concrete'
			});
	}
}
export let CONCRETE_WORDS = 80;

/** The last paragraph mostly repeats the words of the first two */
function ending(paragraphs: Para[], lang: WritingLang, marks: Mark[]) {
	if (paragraphs.length < 4) return;
	const last = paragraphs[paragraphs.length - 1];
	const stop = new Set(STOP[lang]);
	const content = (text: string) =>
		(
			norm(text)
				.toLowerCase()
				.match(new RegExp(`[${L}]{5,}`, 'gu')) ?? []
		).filter((w) => !stop.has(w));
	const end = [...new Set(content(last.text))];
	if (end.length < 8) return;
	const opening = new Set(content(paragraphs[0].text + ' ' + paragraphs[1].text));
	const shared = end.filter((w) => opening.has(w)).length / end.length;
	if (shared >= ENDING_SHARE) {
		const first = sentences(last.text)[0];
		marks.push({
			block: last.i,
			from: first.from,
			to: first.to,
			rule: 'ending-repeats'
		});
	}
}
export let ENDING_SHARE = 0.6;

/** Tuning, for the calibration script only */
export function tune(t: { sameLengthCv?: number; concreteWords?: number; endingShare?: number; triadRate?: number }) {
	if (t.triadRate !== undefined) TRIAD_RATE = t.triadRate;
	if (t.sameLengthCv !== undefined) SAME_LENGTH_CV = t.sameLengthCv;
	if (t.concreteWords !== undefined) CONCRETE_WORDS = t.concreteWords;
	if (t.endingShare !== undefined) ENDING_SHARE = t.endingShare;
}

/** One mark per place: the longer one wins when two overlap in the same rule */
function dedupe(marks: Mark[]): Mark[] {
	const sorted = [...marks].sort((a, b) => a.block - b.block || a.from - b.from || b.to - a.to);
	const out: Mark[] = [];
	for (const m of sorted) {
		const prev = out[out.length - 1];
		if (prev && prev.block === m.block && prev.rule === m.rule && m.from < prev.to) continue;
		out.push(m);
	}
	return out;
}

/** Name and tip of a mark, in the content's language (English when unknown) */
export function textOf(mark: Mark, lang: WritingLang | null) {
	const t = TEXTS[lang ?? 'en'][mark.rule];
	return { name: t.name, tip: mark.tip ?? t.tip };
}

/** Markdown → blocks, for `bark check` and the tests: headings, items and paragraphs */
export function blocksOf(markdown: string): Block[] {
	const blocks: Block[] = [];
	let fence = false;
	for (const chunk of markdown.replace(/\r\n/g, '\n').split(/\n{2,}/)) {
		const lines = chunk.split('\n');
		if (lines.some((l) => /^\s*(```|~~~)/.test(l))) {
			fence = lines.filter((l) => /^\s*(```|~~~)/.test(l)).length % 2 === 1 ? !fence : fence;
			continue;
		}
		if (fence) continue;
		const text = chunk.trim();
		if (!text || /^(<|!\[|\||---)/.test(text)) continue;
		if (/^#{1,6}\s/.test(text)) blocks.push({ text: plain(text.replace(/^#+\s*/, '')), kind: 'heading' });
		else if (/^([-*+]|\d+\.)\s/.test(text))
			for (const item of text.split(/\n(?=\s*(?:[-*+]|\d+\.)\s)/))
				blocks.push({
					text: plain(item.replace(/^\s*(?:[-*+]|\d+\.)\s+/, '')),
					kind: 'item'
				});
		else
			blocks.push({
				text: plain(text.replace(/^>\s?/gm, '')),
				kind: 'paragraph'
			});
	}
	return blocks;
}

const plain = (md: string) =>
	md
		.replace(/!\[[^\]]*\]\([^)]*\)/g, '')
		.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
		.replace(/[*_`]+/g, '')
		.replace(/\s*\n\s*/g, ' ')
		.trim();

/** One phrase a line; a line starting with "=" is the tip for the phrase above it */
export function parsePhrases(text: string) {
	const phrases: { text: string; tip?: string }[] = [];
	for (const raw of text.split(/\r?\n/)) {
		const line = raw.trim();
		if (!line) continue;
		if (line.startsWith('=')) {
			const last = phrases[phrases.length - 1];
			if (last && line.slice(1).trim()) last.tip = line.slice(1).trim();
			continue;
		}
		phrases.push({ text: line });
	}
	return phrases;
}
