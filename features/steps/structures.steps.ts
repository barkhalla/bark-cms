import assert from 'node:assert/strict';
import { Given, Then, When, type DataTable } from '@cucumber/cucumber';
import { formToUploads, formToValues, structureOp, type FieldValues } from '../../src/lib/server/cms/index';
import { KEY, toValues, type Item, type Values } from '../../src/lib/structures';
import type { BarkWorld } from '../support/world';

// Feature 022: single pages, groups, repeating items, sections, numbers, files.

/** The form a browser sends: input name → value, in table order (names may repeat). */
function formOf(table: DataTable) {
	const form = new FormData();
	for (const [name, value] of table.raw()) form.append(name, value);
	return form;
}

async function pageFields(w: BarkWorld, collection: string, page: string) {
	const found = await w.store.page(collection, page);
	assert.ok(found, `no page ${page} in ${collection}`);
	return found.page.fields;
}

async function savePage(w: BarkWorld, collection: string, page: string, form: FormData) {
	const fields = await pageFields(w, collection, page);
	w.lastSave = await w.store.savePage(collection, page, formToValues({ fields }, form), undefined, formToUploads({ fields }, form));
}

const json = (w: BarkWorld, file: string) => JSON.parse(w.readText(file) ?? 'null');

let opened: { values: FieldValues; open: Record<string, string> } | null = null;

Given('the file {string} contains:', function (this: BarkWorld, relative: string, text: string) {
	this.writeFile(relative, `${text}\n`);
});

When(
	'the editor saves the page {string} of {string} with:',
	async function (this: BarkWorld, page: string, collection: string, table: DataTable) {
		await savePage(this, collection, page, formOf(table));
	}
);

When(
	'the editor saves the page {string} of {string} with the file {string} in {string}:',
	async function (this: BarkWorld, page: string, collection: string, name: string, path: string, table: DataTable) {
		const form = formOf(table);
		form.set(path, '');
		form.set(`${path}__upload`, new File([Buffer.from('ID3\x03\x00 fake audio')], name));
		await savePage(this, collection, page, form);
	}
);

When(
	'the editor presses {string} in the page {string} of {string} with:',
	async function (this: BarkWorld, op: string, page: string, collection: string, table: DataTable) {
		const form = formOf(table);
		form.set('__op', op);
		opened = structureOp(await pageFields(this, collection, page), form);
		assert.ok(opened, 'the button was not taken as a structure button');
	}
);

let shown: Values = {};

When('the editor opens the page {string} of {string}', async function (this: BarkWorld, page: string, collection: string) {
	const entry = (await this.store.getPage(collection, page))!;
	shown = toValues(entry.page.fields, entry.data, entry.body);
});

Then('its field {string} shows {string}', function (this: BarkWorld, name: string, value: string) {
	assert.equal(shown[name], value);
});

When(
	'the admin turns photo resizing on with quality {string} and longest side {string}',
	async function (this: BarkWorld, quality: string, maxSize: string) {
		this.schemaResult = await this.schema().setTransform({ on: true, quality, maxSize });
		assert.ok(this.schemaResult.ok, JSON.stringify(this.schemaResult));
	}
);

Then('the file {string} holds:', function (this: BarkWorld, relative: string, text: string) {
	assert.ok(this.lastSave?.ok ?? true, `save failed: ${JSON.stringify(this.lastSave)}`);
	assert.equal(this.readText(relative)?.trim(), text.trim());
});

Then(
	'the file {string} has {string} set to the number {int}',
	function (this: BarkWorld, relative: string, key: string, n: number) {
		assert.ok(this.lastSave?.ok, `save failed: ${JSON.stringify(this.lastSave)}`);
		assert.equal(json(this, relative)[key], n);
	}
);

Then('the file {string} has {string} set to:', function (this: BarkWorld, relative: string, key: string, text: string) {
	assert.ok(this.lastSave?.ok, `save failed: ${JSON.stringify(this.lastSave)}`);
	assert.deepEqual(json(this, relative)[key], JSON.parse(text));
});

Then('the form has {int} item(s) in {string}', function (this: BarkWorld, count: number, path: string) {
	assert.equal((opened!.values[path] as Item[]).length, count);
	assert.ok(opened!.open[path], 'the new item should be open');
});

Then(
	'the new item in {string} has {string} set to {string}',
	function (this: BarkWorld, path: string, key: string, value: string) {
		const item = (opened!.values[path] as Item[]).find((i) => i[KEY] === opened!.open[path]);
		assert.equal(item?.[key], value);
	}
);

Then('the configuration has the text {string}', function (this: BarkWorld, text: string) {
	const config = this.readText('bark.config.yml')!;
	assert.ok(config.includes(text), config);
});

// --- browser (feature 022) --------------------------------------------------

Then('the items of {string} are {string}', async function (this: BarkWorld, label: string, list: string) {
	const group = this.page!.getByRole('group', { name: new RegExp(`^${label}`) });
	const items = await group.locator(':scope > ol > li > details > summary .line').allInnerTexts();
	assert.deepEqual(items.map((i) => i.trim()), list.split(',').map((s) => s.trim()));
});

When('they fill in {string} with {string} in the new item', async function (this: BarkWorld, label: string, value: string) {
	await this.page!.locator('details[open] .item-body').last().getByLabel(label).first().fill(value);
});

Then('the file {string} has the songs {string}', async function (this: BarkWorld, relative: string, list: string) {
	const titles = () => (JSON.parse(this.readText(relative) ?? '{}').songs ?? []).map((s: { title: string }) => s.title).join(', ');
	for (let i = 0; i < 30 && titles() !== list; i++) await new Promise((r) => setTimeout(r, 100));
	assert.equal(titles(), list);
});
