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
	if (on('punchline')) punchlines(paragraphs, marks);
	if (on('even-paragraphs')) evenParagraphs(paragraphs, marks);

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
 * Lists of three built the same way, marked from two in a text (Feature 062):
 * items that start alike ("every rope, every sail and every bolt"; articles count
 * as alike), a question word each ("what…, where… or which…"), or single words
 * ("cold, wet and wonderful"). Left alone, because they're facts, not rhythm:
 * lists of examples ("such as…"), single-word lists with a short or function word,
 * and lists whose words the text keeps using ("iron, zinc and selenium" in a text
 * about iron and zinc).
 */
function triads(blocks: Block[], lang: WritingLang, marks: Mark[], words: number) {
	const piece = `[^,.;:!?()\\n]{1,60}?`;
	const re = new RegExp(`(${piece}), (${piece}),? ${AND[lang]} (${piece})(?=\\s*(?:[.,;:!?)…»"”—–]|$))`, 'gu');
	const all = blocks.map((b) => norm(b.text).toLowerCase()).join('\n');
	const uses = (w: string) => all.match(new RegExp(`(?<![${L}])${w}(?![${L}])`, 'gu'))?.length ?? 0;
	const wordsOf = (t: string) => t.trim().split(/\s+/).filter(Boolean);
	const found: Mark[] = [];
	blocks.forEach((b, i) => {
		const text = norm(b.text);
		for (const m of text.matchAll(re)) {
			const second = wordsOf(m[2]);
			const third = wordsOf(m[3]);
			if (second.length > 8 || third.length > 8) continue;
			const before = wordsOf(m[1]);
			const at = m.index! + m[0].indexOf(m[1]);
			// the first item starts where its head word does, else it's the last word before the comma
			const head = kind(lang, second[0]);
			const k = head && kind(lang, third[0]) === head ? before.map((w) => kind(lang, w)).lastIndexOf(head) : -1;
			let from: number;
			if (k >= 0 && before.length - k <= 8) {
				const skip = before.slice(0, k).join(' ');
				from = at + (skip ? m[1].indexOf(before[k], m[1].indexOf(skip) + skip.length) : m[1].indexOf(before[k]));
			} else {
				const items = [before.at(-1) ?? '', second.join(' '), third.join(' ')];
				if (second.length > 1 || third.length > 1 || before.length === 0) continue;
				if (items.some((w) => !/^\p{Ll}/u.test(w) || [...w].length < 3 || STOP[lang].includes(w) || SHORT[lang].includes(w) || VERB[lang]?.test(w))) continue;
				if (items.filter((w) => uses(w.toLowerCase()) > 1).length >= 2) continue;
				from = at + m[1].lastIndexOf(items[0]);
			}
			if (new RegExp(`(?:${EXAMPLES[lang]})\\s*$`, 'iu').test(text.slice(0, from))) continue;
			found.push({ block: i, from, to: m.index! + m[0].length, rule: 'triad' });
		}
	});
	if (found.length >= TRIAD_MIN && words > 0) marks.push(...found);
}
/** How a list item starts, when that makes items alike: an article, a question word, or its first four letters */
function kind(lang: WritingLang, word: string | undefined): string | null {
	if (!word) return null;
	const w = word.toLowerCase().replace(/^[¿¡"“„«(]+/, '');
	if (ARTICLES[lang].includes(w)) return 'article';
	if (QUESTION[lang].includes(w)) return 'question';
	if (!/^\p{L}/u.test(w)) return null;
	return [...w].slice(0, 4).join('');
}
const ARTICLES: Record<WritingLang, string[]> = {
	es: 'el la los las un una unos unas'.split(' '),
	en: 'a an the'.split(' '),
	de: 'der die das den dem des ein eine einen einem einer'.split(' ')
};
const QUESTION: Record<WritingLang, string[]> = {
	es: 'qué que dónde cuál cuáles cómo cuándo quién quiénes por'.split(' '),
	en: 'what where which who when why how'.split(' '),
	de: 'was wo welche welcher welches wie wann wer warum'.split(' ')
};
export let TRIAD_MIN = 2;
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

/**
 * Feature 062: most paragraphs end on a short line ("We know."). Marked from three
 * such paragraphs that are at least half of those with two or more sentences.
 * Web addresses split into "sentences" and lines repeated word for word don't count.
 */
function punchlines(paragraphs: Para[], marks: Mark[]) {
	const endings = paragraphs.map((p) => ({ p, list: sentences(p.text) })).filter((e) => e.list.length >= 2);
	const short = endings.filter(({ list }) => {
		const last = list[list.length - 1];
		return last.words >= 2 && last.words <= 6 && !/[/@]/.test(last.text);
	});
	const lines = short.map(({ list }) => list[list.length - 1].text);
	if (new Set(lines).size < 3 || short.length * 2 < endings.length) return;
	for (const { p, list } of short) {
		const last = list[list.length - 1];
		if (lines.filter((l) => l === last.text).length > 1) continue;
		marks.push({ block: p.i, from: last.from, to: last.to, rule: 'punchline' });
	}
}

/** Feature 062: six or more paragraphs, all of two to four sentences and of about the same length */
function evenParagraphs(paragraphs: Para[], marks: Mark[]) {
	if (paragraphs.length < 6) return;
	const shapes = paragraphs.map((p) => ({ n: sentences(p.text).length, words: countWords(p.text) }));
	if (shapes.some((s) => s.n < 2 || s.n > 4)) return;
	const mean = shapes.reduce((a, s) => a + s.words, 0) / shapes.length;
	const sd = Math.sqrt(shapes.reduce((a, s) => a + (s.words - mean) ** 2, 0) / shapes.length);
	if (sd / mean >= EVEN_CV) return;
	const first = sentences(paragraphs[0].text)[0];
	marks.push({ block: paragraphs[0].i, from: first.from, to: first.to, rule: 'even-paragraphs' });
}
export let EVEN_CV = 0.45;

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
	if (t.triadRate !== undefined) TRIAD_MIN = t.triadRate;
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
