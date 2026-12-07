import assert from 'node:assert/strict';
import { readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { Then, When, type DataTable } from '@cucumber/cucumber';
import { formToValues, isDeleteConfirmed } from '../../src/lib/server/cms/index';
import type { HuginWorld } from '../support/world';

// --- When ------------------------------------------------------------------

When(
	'the editor creates a {string} entry with:',
	function (this: HuginWorld, name: string, table: DataTable) {
		const collection = this.store.collection(name)!;
		const form = this.formFor(name, table.rowsHash());
		this.lastSave = this.store.create(name, formToValues(collection, form));
		if (this.lastSave.ok) this.lastFile = `${collection.folder}/${this.lastSave.slug}.md`;
	}
);

When(
	'the editor changes {string} in {string} to:',
	function (this: HuginWorld, slug: string, name: string, table: DataTable) {
		const collection = this.store.collection(name)!;
		const form = this.formFor(name, table.rowsHash(), slug);
		this.lastSave = this.store.update(name, slug, formToValues(collection, form));
	}
);

When(
	/^the editor deletes "([^"]+)" from "([^"]+)" (and confirms|without confirming)$/,
	function (this: HuginWorld, slug: string, name: string, how: string) {
		const form = new FormData();
		if (how === 'and confirms') form.set('confirm', 'yes');
		if (isDeleteConfirmed(form)) this.store.remove(name, slug);
	}
);

When(
	'the editor opens the entry {string} in {string}',
	function (this: HuginWorld, slug: string, name: string) {
		this.notFound = this.store.get(name, slug) === null;
	}
);

// --- Then ------------------------------------------------------------------

Then('the file {string} exists', async function (this: HuginWorld, relative: string) {
	// In @ui scenarios the server writes the file after a redirect; wait briefly.
	for (let i = 0; i < 20 && !this.fileExists(relative); i++) {
		await new Promise((r) => setTimeout(r, 50));
	}
	assert.ok(this.fileExists(relative), `${relative} should exist`);
	this.lastFile = relative;
});

Then('the file {string} does not exist', function (this: HuginWorld, relative: string) {
	assert.ok(!this.fileExists(relative), `${relative} should not exist`);
});

Then(
	'its frontmatter has {string} set to {string}',
	function (this: HuginWorld, key: string, value: string) {
		assert.equal(this.readEntryFile(this.lastFile!).data[key], value);
	}
);

Then(
	'the file {string} still has {string} set to {string}',
	function (this: HuginWorld, relative: string, key: string, value: string) {
		assert.equal(this.readEntryFile(relative).data[key], value);
	}
);

Then('its body is {string}', function (this: HuginWorld, body: string) {
	assert.equal(this.readEntryFile(this.lastFile!).body.trim(), body);
});

Then('the entry is saved as {string}', function (this: HuginWorld, slug: string) {
	assert.ok(this.lastSave?.ok, `save failed: ${JSON.stringify(this.lastSave)}`);
	assert.equal(this.lastSave.slug, slug);
});

Then('the form shows the error {string}', function (this: HuginWorld, message: string) {
	assert.ok(this.lastSave && !this.lastSave.ok, 'save should have failed');
	assert.ok(
		Object.values(this.lastSave.errors).includes(message),
		`errors were: ${JSON.stringify(this.lastSave.errors)}`
	);
});

Then('the {string} folder is empty', function (this: HuginWorld, folder: string) {
	const dir = join(this.root, folder);
	assert.equal(existsSync(dir) ? readdirSync(dir).length : 0, 0);
});

Then('the request is refused as not found', function (this: HuginWorld) {
	assert.ok(this.notFound);
});
