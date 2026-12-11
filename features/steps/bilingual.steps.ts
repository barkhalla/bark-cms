import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { Given, Then, When, type DataTable } from '@cucumber/cucumber';
import { ContentStore, formToUploads, formToValues, structureOp, type FieldValues } from '../../src/lib/server/cms/index';
import { localizedFields, missing, valueAt } from '../../src/lib/i18n';
import type { Change } from '../../src/lib/server/cms/files';
import { fakeGitHub } from '../support/fake-github';
import type { BarkWorld } from '../support/world';

// Feature 024: pages in several languages.

const formOf = (table: DataTable) => {
	const form = new FormData();
	for (const [name, value] of table.raw()) form.append(name, value);
	return form;
};

async function formFields(w: BarkWorld, collection: string, page: string) {
	const found = await w.store.page(collection, page);
	const { i18n } = await w.store.config();
	assert.ok(found && i18n, `no translated page ${page} in ${collection}`);
	return { page: found.page, i18n, fields: localizedFields(found.page.fields, i18n) };
}

let shown: FieldValues = {};
let committed: string[] = [];

When('the editor opens the translated page {string} of {string}', async function (this: BarkWorld, page: string, collection: string) {
	const t = await this.store.getTranslatedPage(collection, page);
	assert.ok(t);
	shown = ContentStore.translatedValues(t);
});

Then('the field {string} shows {string}', function (this: BarkWorld, path: string, value: string) {
	assert.equal(valueAt(shown, path), value);
});

Then('the missing texts are {string}', async function (this: BarkWorld, list: string) {
	const { page, i18n } = await formFields(this, 'texts', 'site');
	assert.deepEqual(missing(page.fields, shown, i18n), list.split(',').map((s) => s.trim()));
});

When(
	'the editor saves the translated page {string} of {string} with:',
	async function (this: BarkWorld, page: string, collection: string, table: DataTable) {
		const { fields } = await formFields(this, collection, page);
		const form = formOf(table);
		const store = this.store;
		const commit = store.files.commit.bind(store.files);
		committed = [];
		store.files.commit = async (changes: Change[], ...rest) => {
			committed = changes.map((c) => c.path);
			return commit(changes, ...rest);
		};
		this.lastSave = await store.savePage(collection, page, formToValues({ fields }, form), undefined, formToUploads({ fields }, form));
		assert.ok(this.lastSave.ok, JSON.stringify(this.lastSave));
	}
);

Then('the last commit changed only {string}', function (this: BarkWorld, path: string) {
	assert.deepEqual(committed, [path]);
});

let opened: { values: FieldValues } | null = null;

When(
	'the editor presses {string} in the translated page {string} of {string} with:',
	async function (this: BarkWorld, op: string, page: string, collection: string, table: DataTable) {
		const { fields } = await formFields(this, collection, page);
		const form = formOf(table);
		form.set('__op', op);
		opened = structureOp(fields, form);
		assert.ok(opened, 'the button was not taken as a structure button');
	}
);

Then("the form's {string} is {string}", function (this: BarkWorld, path: string, value: string) {
	assert.equal(valueAt(opened!.values, path), value);
});


Given('there is no file {string}', function (this: BarkWorld, relative: string) {
	if (this.backend === 'github') fakeGitHub.removeFile(relative);
	else rmSync(join(this.root, relative), { force: true });
});

Then('the file {string} still has no {string}', function (this: BarkWorld, relative: string, key: string) {
	assert.ok(!(key in JSON.parse(this.readText(relative) ?? '{}')), 'nothing should have been saved');
});

// --- browser --------------------------------------------------------------

Then('the sidebar link {string} says {string}', async function (this: BarkWorld, name: string, text: string) {
	const link = this.page!.locator('[data-collections] a', { hasText: name });
	assert.ok((await link.innerText()).includes(text), await link.innerText());
});

Then('the {string} field is shown', async function (this: BarkWorld, label: string) {
	assert.ok(await this.page!.getByLabel(label, { exact: true }).isVisible());
});

When('they switch on {string}', async function (this: BarkWorld, name: string) {
	await this.page!.getByRole('switch', { name }).click();
	await this.page!.waitForLoadState();
});

Then('the file {string} says {string} for {string}', async function (this: BarkWorld, relative: string, value: string, key: string) {
	const read = () => JSON.parse(this.readText(relative) ?? '{}')[key];
	for (let i = 0; i < 30 && read() !== value; i++) await new Promise((r) => setTimeout(r, 100));
	assert.equal(read(), value);
});
