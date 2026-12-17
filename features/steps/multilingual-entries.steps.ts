import assert from 'node:assert/strict';
import { Then, When, type DataTable } from '@cucumber/cucumber';
import { ContentStore, formToUploads, formToValues, type FieldValues } from '../../src/lib/server/cms/index';
import { localizedFields, missing, valueAt } from '../../src/lib/i18n';
import type { Change } from '../../src/lib/server/cms/files';
import type { BarkWorld } from '../support/world';

// Feature 059: entries in several languages.

let shown: FieldValues = {};
let committed: string[] = [];

async function i18nOf(w: BarkWorld) {
	const { i18n } = await w.store.config();
	assert.ok(i18n, 'the site has no languages');
	return i18n;
}

When('the editor opens the translated entry {string} of {string}', async function (this: BarkWorld, slug: string, collection: string) {
	const t = await this.store.getTranslatedEntry(collection, slug);
	assert.ok(t, `no entry ${slug} in ${collection}`);
	shown = ContentStore.translatedEntryValues(t);
});

Then('the entry field {string} shows {string}', function (this: BarkWorld, path: string, value: string) {
	assert.equal(valueAt(shown, path), value);
});

Then("the entry's missing texts are {string}", async function (this: BarkWorld, list: string) {
	const collection = (await this.store.collection('posts'))!;
	assert.deepEqual(missing(collection.fields, shown, await i18nOf(this)), list.split(',').map((s) => s.trim()));
});

When('the editor saves the translated entry {string} of {string} with:', async function (this: BarkWorld, slug: string, name: string, table: DataTable) {
	const collection = (await this.store.collection(name))!;
	const fields = localizedFields(collection.fields, await i18nOf(this));
	// as the browser sends it: what the entry holds, then what was typed
	const t = (await this.store.getTranslatedEntry(name, slug))!;
	const opened = ContentStore.translatedEntryValues(t);
	const form = new FormData();
	for (const [lang, values] of Object.entries(opened)) {
		for (const [key, value] of Object.entries(values as FieldValues)) if (typeof value === 'string') form.set(`${lang}.${key}`, value);
	}
	for (const [key, value] of table.raw()) form.set(key, value);
	const store = this.store;
	const commit = store.files.commit.bind(store.files);
	committed = [];
	store.files.commit = async (changes: Change[], ...rest) => {
		committed = changes.map((c) => c.path);
		return commit(changes, ...rest);
	};
	this.lastSave = await store.update(name, slug, formToValues({ fields }, form), undefined, formToUploads({ fields }, form));
	assert.ok(this.lastSave.ok, JSON.stringify(this.lastSave));
});

Then('the commit changed only {string}', function (this: BarkWorld, path: string) {
	assert.deepEqual(committed, [path]);
});

When('the editor deletes only {string} of {string} from {string}', async function (this: BarkWorld, locale: string, slug: string, name: string) {
	assert.ok(await this.store.remove(name, slug, locale));
});
