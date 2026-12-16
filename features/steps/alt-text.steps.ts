import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { checkContent, formToUploads, formToValues } from '../../src/lib/server/cms/index';
import type { BarkWorld } from '../support/world';

// Feature 057: alternative text for images, and accessibility notes in bark check

const opts = (w: BarkWorld) => ({ version: w.settingsVersion });
const png = () =>
	Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

Given('the configuration file also has:', function (this: BarkWorld, yaml: string) {
	this.writeFile('bark.config.yml', `${this.readText('bark.config.yml')}\n${yaml}\n`);
});

When(
	'the editor creates a {string} entry {string} uploading {string} as {string} described as {string}',
	async function (this: BarkWorld, name: string, title: string, file: string, field: string, alt: string) {
		const collection = (await this.store.collection(name))!;
		const form = await this.formFor(name, { title });
		form.set(field, '');
		form.set(`${field}__alt`, alt);
		form.set(`${field}__upload`, new File([png()], file, { type: 'image/png' }));
		this.lastSave = await this.store.create(name, formToValues(collection, form), formToUploads(collection, form));
		assert.ok(this.lastSave.ok, JSON.stringify(this.lastSave));
		this.lastFile = `${collection.folder}/${this.lastSave.slug}.md`;
	}
);

When(
	/^the editor sets "Alternative text" to "(no|ask|required)" for "([^"]+)" in "([^"]+)"$/,
	async function (this: BarkWorld, how: string, field: string, collection: string) {
		const alt = how === 'no' ? false : how === 'ask' ? true : 'required';
		this.schemaResult = await this.schema().updateField(collection, field, { alt }, opts(this));
		assert.ok(this.schemaResult.ok, JSON.stringify(this.schemaResult));
	}
);

When('the content is checked strictly', async function (this: BarkWorld) {
	this.checkErrors = (await checkContent(this.files(), { strict: true })).errors;
});

Then('the file {string} has {string} set to the object:', function (this: BarkWorld, file: string, key: string, json: string) {
	assert.deepEqual(this.readEntryFile(file).data[key], JSON.parse(json));
});

Then('the check notes don\'t include {string}', async function (this: BarkWorld, text: string) {
	const { notes } = await checkContent(this.files());
	assert.ok(!notes.some((n) => n.includes(text)), JSON.stringify(notes));
});

Then(
	'the entry list of {string} shows the picture {string} for {string}',
	async function (this: BarkWorld, collection: string, src: string, slug: string) {
		const row = (await this.store.list(collection)).find((e) => e.slug === slug);
		assert.equal(row?.thumbnail, src);
	}
);

// --- in the browser ------------------------------------------------------------------

import type { Page } from 'playwright-core';

/** the image field's id, from its label ("Picture" or "Picture · required") */
async function idOf(page: Page, label: string) {
	const tag = page.locator('label[for]').filter({ hasText: new RegExp(`^\\s*${label}(\\s|·|$)`) }).first();
	return (await tag.getAttribute('for'))!;
}
const altBox = async (page: Page, label: string) => page.locator(`[id="${await idOf(page, label)}-alt"]`);

Then('the alternative text of {string} says {string}', async function (this: BarkWorld, label: string, text: string) {
	assert.equal(await (await altBox(this.page!, label)).inputValue(), text);
});

Then('the alternative text of {string} has the hint {string}', async function (this: BarkWorld, label: string, hint: string) {
	const box = await altBox(this.page!, label);
	const ids = ((await box.getAttribute('aria-describedby')) ?? '').split(' ').filter(Boolean);
	const said = await Promise.all(ids.map((id) => this.page!.locator(`[id="${id}"]`).innerText()));
	assert.ok(said.some((s) => s.trim() === hint), JSON.stringify(said));
});

Then('the miniature of {string} is described as {string}', async function (this: BarkWorld, label: string, alt: string) {
	const id = await idOf(this.page!, label);
	assert.equal(await this.page!.locator(`[data-media-field="${id}"] img.miniature`).getAttribute('alt'), alt);
});

When('they tick {string} for {string}', async function (this: BarkWorld, what: string, label: string) {
	const id = await idOf(this.page!, label);
	await this.page!.locator(`[id="${id}-decorative"]`).check();
	assert.equal(what, 'Decorative');
});

Then('the alternative text of {string} is switched off', async function (this: BarkWorld, label: string) {
	assert.ok(await (await altBox(this.page!, label)).isDisabled());
});

When('they fill in the alternative text of {string} with {string}', async function (this: BarkWorld, label: string, text: string) {
	await (await altBox(this.page!, label)).fill(text);
});
