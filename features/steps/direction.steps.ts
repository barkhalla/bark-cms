import assert from 'node:assert/strict';
import { Given, Then } from '@cucumber/cucumber';
import { dirOf } from '../../src/lib/direction.ts';
import { writingFor } from '../../src/lib/server/cms/config.ts';
import type { BarkWorld } from '../support/world';

// Feature 046: content written right to left

Then('the language {string} is written {string}', function (code: string, dir: string) {
	assert.equal(dirOf(code), dir);
});

Then('writing patterns check {string} in {string}', async function (this: BarkWorld, file: string, lang: string) {
	assert.equal(writingFor(await this.store.config(), file)?.config.language, lang);
});

Given('the content is written in {string}', function (this: BarkWorld, code: string) {
	this.writeFile('bark.config.yml', `${this.readText('bark.config.yml')}\nsite:\n  content_language: ${code}\n`);
});

// by the start of the label: a required field's label goes on with "· required"
const field = (w: BarkWorld, label: string) => w.page!.getByLabel(new RegExp(`^${label.replace(/[()]/g, '\\$&')}`)).first();

Then('the {string} field is written {string} in {string}', async function (this: BarkWorld, label: string, dir: string, lang: string) {
	const f = field(this, label);
	assert.equal(await f.getAttribute('dir'), dir);
	assert.equal(await f.getAttribute('lang'), lang);
});

Then('the {string} field finds its own direction', async function (this: BarkWorld, label: string) {
	const f = field(this, label);
	assert.equal(await f.getAttribute('dir'), 'auto');
	assert.equal(await f.getAttribute('lang'), null);
});

Then('the formatted text is written {string} in {string}', async function (this: BarkWorld, dir: string, lang: string) {
	const prose = this.page!.locator('.bark-prose').first();
	await prose.waitFor();
	assert.equal(await prose.getAttribute('dir'), dir);
	assert.equal(await prose.getAttribute('lang'), lang);
});

Then('the entry list shows {string} in its own direction', async function (this: BarkWorld, title: string) {
	const span = this.page!.locator('[data-slug] .title span', { hasText: title }).first();
	assert.equal(await span.getAttribute('dir'), 'auto');
});
