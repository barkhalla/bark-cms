import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Then, When } from '@cucumber/cucumber';
import { analyze, blocksOf, parsePhrases, RULE_IDS, type Analysis, type Block, type WritingLang } from '../../src/lib/writing/index.ts';
import type { BarkWorld } from '../support/world';

// Feature 045
const TEXTS = join(import.meta.dirname, '../fixtures/writing');
let blocks: Block[] = [];
let result: Analysis = { marks: [], words: 0 };

const check = (text: string, lang: WritingLang | null, options = {}) => {
	blocks = [{ text }];
	result = analyze(blocks, lang, options);
};
const marked = () =>
	result.marks.map((m) => ({
		rule: m.rule,
		text: blocks[m.block].text.slice(m.from, m.to),
		tip: m.tip
	}));

When('the text {string} is checked in {string}', (text: string, lang: string) => check(text, lang as WritingLang));
// Feature 062: several paragraphs
When('this text is checked in {string}:', (lang: string, text: string) => {
	blocks = blocksOf(text);
	result = analyze(blocks, lang as WritingLang);
});
When('the text {string} is checked without a language', (text: string) => check(text, null));
When('the text {string} is checked in {string} with the phrase {string} and the tip {string} and {string} off', (text: string, lang: string, phrase: string, tip: string, off: string) =>
	check(text, lang as WritingLang, {
		phrases: [{ text: phrase, tip }],
		off: [off]
	})
);

Then('{string} is marked as {string}', (text: string, rule: string) => {
	assert.ok(
		marked().some((m) => m.text === text && m.rule === rule),
		`marks: ${JSON.stringify(marked())}`
	);
});
Then('{string} is marked as {string} with the tip {string}', (text: string, rule: string, tip: string) => {
	assert.ok(
		marked().some((m) => m.text === text && m.rule === rule && m.tip === tip),
		`marks: ${JSON.stringify(marked())}`
	);
});
Then('nothing is marked', () => assert.deepEqual(marked(), []));
Then('nothing is marked as {string}', (rule: string) =>
	assert.deepEqual(
		marked().filter((m) => m.rule === rule),
		[]
	)
);

Then('the test texts in {string} average at most {int} marks per 1,000 words', (set: string, most: number) => {
	const dir = join(TEXTS, set);
	assert.ok(existsSync(dir), `no folder ${dir}`);
	let marks = 0;
	let words = 0;
	for (const f of readdirSync(dir)) {
		const a = analyze(blocksOf(readFileSync(join(dir, f), 'utf8')), set.slice(0, 2) as WritingLang);
		marks += a.marks.length;
		words += a.words;
	}
	const rate = (marks * 1000) / words;
	assert.ok(rate <= most, `${rate.toFixed(1)} marks per 1,000 words`);
});

When('they save writing patterns on, in {string}, without {string}, with the phrases:', async function (this: BarkWorld, language: string, off: string, phrases: string) {
	assert.ok((RULE_IDS as readonly string[]).includes(off));
	const result = await this.schema().setWriting(
		{
			check: true,
			language: language as WritingLang,
			off: [off],
			phrases: parsePhrases(phrases)
		},
		{ version: this.settingsVersion }
	);
	assert.ok(result.ok, JSON.stringify(result));
});
