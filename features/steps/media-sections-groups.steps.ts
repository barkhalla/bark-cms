import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { BarkWorld } from '../support/world.ts';

// Feature 035

/** Not real sound: enough for a file the browser can't play, which the row must handle too. */
const mp3 = () => Buffer.concat([Buffer.from('ID3'), Buffer.alloc(2048)]);

/** Feature 058: the file button is named by what it shows, then the field: "Replace… Cover" */
const menuName = (label: string) => new RegExp(`… ${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);

/** the field's box, found by its label */
const field = (world: BarkWorld, label: string) =>
	world.page!.locator('.field', { has: world.page!.getByText(label, { exact: true }) }).locator('[data-media-field]').first();

Given('the media folder has the audio {string}', function (this: BarkWorld, name: string) {
	this.writeFile(`public/media/${name}`, mp3());
});

Then('the field {string} shows the file {string} with {string}', async function (this: BarkWorld, label: string, name: string, action: string) {
	const line = field(this, label).locator('[data-media-line]');
	await line.getByText(name, { exact: true }).waitFor();
	assert.equal((await line.getByRole('button', { name: menuName(label) }).innerText()).trim(), action);
	assert.equal(await field(this, label).locator('audio[controls]').isVisible(), false, "the browser's own player should be hidden");
});

Then('the field {string} says {string} with {string}', async function (this: BarkWorld, label: string, text: string, action: string) {
	const line = field(this, label).locator('[data-media-line]');
	await line.getByText(text, { exact: true }).waitFor();
	assert.equal((await line.getByRole('button', { name: menuName(label) }).innerText()).trim(), action);
});

When('they choose {string} in the menu of {string}', async function (this: BarkWorld, item: string, label: string) {
	await this.page!.getByRole('button', { name: menuName(label) }).click();
	await this.page!.getByRole('menuitem', { name: item, exact: true }).click();
});

When('they search Media for {string}', async function (this: BarkWorld, text: string) {
	await this.page!.getByRole('searchbox', { name: 'Search Media' }).fill(text);
});

Then('the Media list shows only {string}', async function (this: BarkWorld, name: string) {
	// Feature 058: the files are buttons (aria-pressed), not options
	const files = this.page!.locator('[data-media-picker] button[aria-pressed]');
	await this.page!.waitForFunction((n) => document.querySelectorAll('[data-media-picker] button[aria-pressed]').length === n, 1);
	assert.equal((await files.locator('.file').innerText()).trim(), name);
});

When('they pick {string} and press {string}', async function (this: BarkWorld, name: string, button: string) {
	await this.page!.locator('[data-media-picker] button[aria-pressed]').filter({ hasText: name }).first().click();
	await this.page!.getByRole('button', { name: button, exact: true }).click();
	await this.page!.locator('[data-media-picker]').waitFor({ state: 'detached' });
});

When('they attach the audio {string} to {string}', async function (this: BarkWorld, name: string, label: string) {
	await field(this, label).getByLabel('Upload a file', { exact: true }).setInputFiles({ name, mimeType: 'audio/mpeg', buffer: mp3() });
});

When('they drop the audio {string} on {string}', async function (this: BarkWorld, name: string, label: string) {
	const box = field(this, label);
	const data = await this.page!.evaluateHandle((n) => {
		const dt = new DataTransfer();
		dt.items.add(new File([new Uint8Array(64)], n, { type: 'audio/mpeg' }));
		return dt;
	}, name);
	await box.dispatchEvent('dragover', { dataTransfer: data });
	await box.dispatchEvent('drop', { dataTransfer: data });
});

Then('the field {string} shows {string} to upload when saving', async function (this: BarkWorld, label: string, name: string) {
	const chosen = field(this, label).locator('[data-media-chosen]');
	await chosen.getByText(name, { exact: true }).waitFor();
	assert.match(await chosen.innerText(), /uploads when you save/);
});

Then('the file {string} has no line starting with {string}', async function (this: BarkWorld, relative: string, start: string) {
	const lines = () => (this.readText(relative) ?? '').split('\n');
	for (let i = 0; i < 50 && lines().some((l) => l.startsWith(start)); i++) await new Promise((r) => setTimeout(r, 100));
	assert.ok(!lines().some((l) => l.startsWith(start)), this.readText(relative));
});

Then('the field {string} is a text box with {string}', async function (this: BarkWorld, label: string, value: string) {
	// with the media folder's files to suggest, it is a combobox
	const box = this.page!.getByLabel(label, { exact: true });
	assert.equal(await box.getAttribute('type'), 'text');
	assert.ok(await box.isVisible());
	assert.equal(await box.inputValue(), value);
});

Then('there is an {string} file input', async function (this: BarkWorld, label: string) {
	const input = this.page!.getByLabel(label, { exact: true }).first();
	assert.equal(await input.getAttribute('type'), 'file');
	assert.ok(await input.isVisible());
});

Then('the sections are drawn as {string}', async function (this: BarkWorld, list: string) {
	const looks = await this.page!.locator('[data-look]').evaluateAll((els) => els.map((e) => e.getAttribute('data-look')));
	assert.deepEqual(looks, list.split(', '));
});

Then('the details column has the group {string}', async function (this: BarkWorld, label: string) {
	const details = this.page!.locator('.editor-details');
	assert.ok(await details.locator('[data-search-group]').getByText(label, { exact: true }).isVisible());
});

Then('the search preview shows {string}', async function (this: BarkWorld, text: string) {
	const preview = this.page!.locator('[data-search-preview]');
	await this.page!.waitForFunction((t) => document.querySelector('[data-search-preview]')?.textContent?.includes(t), text, { timeout: 3000 }).catch(() => {});
	assert.ok((await preview.textContent())!.includes(text), await preview.textContent());
});

Then('the group {string} is folded', async function (this: BarkWorld, label: string) {
	const group = this.page!.locator('[data-search-group]', { hasText: label });
	await this.page!.waitForFunction(() => !document.querySelector('[data-search-group]')?.hasAttribute('open'));
	assert.equal(await group.getAttribute('open'), null);
});
