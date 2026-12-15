import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { dirOf } from '../../src/lib/direction.ts';
import { contentLanguageOf, writingFor } from '../../src/lib/server/cms/config.ts';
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

// Feature 047: the content language in Settings
let refused = '';

Then('the content language is {string}', async function (this: BarkWorld, code: string) {
	assert.equal(contentLanguageOf((await this.store.config()).site), code);
});

Then('writing patterns check {string} with only the measured patterns', async function (this: BarkWorld, file: string) {
	assert.equal(writingFor(await this.store.config(), file)?.config.language, null);
});

When('they save the content language {string}', async function (this: BarkWorld, code: string) {
	const result = await this.schema().setContentLanguage(code, { version: this.settingsVersion });
	refused = result.ok ? '' : JSON.stringify(result);
	this.settingsVersion = undefined;
});

Then('the save is refused because {string} is not a language code', function (code: string) {
	const message = `site.content_language: "${code}" is not a language code like ar, he or pt-BR`;
	assert.ok(refused.includes(JSON.stringify(message).slice(1, -1)), refused || 'the save went through');
});

const picker = (w: BarkWorld) => w.page!.locator('[data-content-language-setting]');

Then('the content language shows {string}', async function (this: BarkWorld, label: string) {
	const select = picker(this).locator('select');
	assert.equal((await select.locator('option:checked').textContent())?.replace(/[\u2068\u2069]/g, ''), label);
});

When('they choose {string} as the content language, type {string} and save it', async function (this: BarkWorld, label: string, code: string) {
	await picker(this).locator('select').selectOption({ label });
	await picker(this).getByLabel('Language code').fill(code);
	await picker(this).getByRole('button', { name: 'Save content language' }).click();
	await this.page!.waitForLoadState();
});

Then('the content language shows {string} with {string}', async function (this: BarkWorld, label: string, code: string) {
	assert.equal(await picker(this).locator('select option:checked').textContent(), label);
	assert.equal(await picker(this).getByLabel('Language code').inputValue(), code);
	assert.ok(await picker(this).getByLabel('Language code').isVisible());
});
