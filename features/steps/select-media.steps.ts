import assert from 'node:assert/strict';
import { Given, Then, When, type DataTable } from '@cucumber/cucumber';
import { checkContent, formToUploads, formToValues, type FieldType } from '../../src/lib/server/cms/index';
import { fakeGitHub } from '../support/fake-github';
import { fileFor, isPng, png } from '../support/images';
import type { BarkWorld } from '../support/world';

// Features 008 (select fields, shared lists) and 009 (media).

const items = (list: string) => list.split(',').map((s) => s.trim()).filter(Boolean);
const opts = (w: BarkWorld, confirmed = false) => ({ version: w.settingsVersion, confirmed });

async function field(w: BarkWorld, collection: string, name: string) {
	const found = (await w.store.collection(collection))?.fields.find((f) => f.name === name);
	assert.ok(found, `no field ${name} in ${collection}`);
	return found;
}

async function mediaFolder(w: BarkWorld) {
	return (await w.store.config()).media!.folder;
}

/** Create an entry the way the form does, with one file in an image field. */
async function createWithUpload(w: BarkWorld, name: string, title: string, fieldName: string, file: File) {
	const collection = (await w.store.collection(name))!;
	const form = await w.formFor(name, { title });
	form.set(fieldName, '');
	form.set(`${fieldName}__upload`, file);
	w.lastSave = await w.store.create(name, formToValues(collection, form), formToUploads(collection, form));
	if (w.lastSave.ok) w.lastFile = `${collection.folder}/${w.lastSave.slug}.md`;
}

// --- 008: Given / When -------------------------------------------------------------

Given(
	'the entry {string} also has {string} set to the list {string}',
	async function (this: BarkWorld, path: string, key: string, list: string) {
		const [collection, slug] = path.split('/');
		const entry = (await this.store.get(collection, slug))!;
		const folder = (await this.store.collection(collection))!.folder;
		this.writeEntry(folder, slug, { ...entry.data, [key]: items(list) }, entry.body);
	}
);

Given('the field {string} of {string} is required', async function (this: BarkWorld, name: string, collection: string) {
	const result = await this.schema().updateField(collection, name, { required: true }, opts(this));
	assert.ok(result.ok, JSON.stringify(result));
});

When('the editor sets the list {string} to {string}', async function (this: BarkWorld, name: string, list: string) {
	this.schemaResult = await this.schema().setList(name, items(list), opts(this));
	assert.ok(this.schemaResult.ok, JSON.stringify(this.schemaResult));
});

When('the editor removes the list {string}', async function (this: BarkWorld, name: string) {
	this.schemaResult = await this.schema().removeList(name, opts(this, true));
});

When(
	'the editor adds a choice field labelled {string} to {string} with options {string}',
	async function (this: BarkWorld, label: string, collection: string, list: string) {
		this.schemaResult = await this.schema().addField(
			collection,
			{ label, type: 'select', options: items(list) },
			opts(this)
		);
	}
);

When(
	'the editor changes the options of {string} in {string} to the list {string} with several values',
	async function (this: BarkWorld, name: string, collection: string, list: string) {
		this.schemaResult = await this.schema().updateField(
			collection,
			name,
			{ options: list, multiple: true },
			opts(this)
		);
		assert.ok(this.schemaResult.ok, JSON.stringify(this.schemaResult));
	}
);

When(
	'the editor changes the type of {string} in {string} to {string}',
	async function (this: BarkWorld, name: string, collection: string, type: string) {
		this.schemaResult = await this.schema().updateField(collection, name, { type: type as FieldType }, opts(this));
		assert.ok(this.schemaResult.ok, JSON.stringify(this.schemaResult));
	}
);

When('the content is checked', async function (this: BarkWorld) {
	this.checkErrors = (await checkContent(this.files())).errors;
});

// --- 008: Then -----------------------------------------------------------------------

Then(
	'its frontmatter has {string} set to the list {string}',
	function (this: BarkWorld, key: string, list: string) {
		assert.deepEqual(this.readEntryFile(this.lastFile!).data[key], items(list));
	}
);

Then(
	'the {string} field {string} offers {string}',
	async function (this: BarkWorld, collection: string, name: string, list: string) {
		assert.deepEqual((await field(this, collection, name)).options, items(list));
	}
);

Then(
	'the {string} field {string} allows several values',
	async function (this: BarkWorld, collection: string, name: string) {
		assert.equal((await field(this, collection, name)).multiple, true);
	}
);

Then('the configuration file does not contain {string}', function (this: BarkWorld, text: string) {
	const config = this.readText('bark.config.yml')!;
	assert.ok(!config.includes(text), `"${text}" is still in:\n${config}`);
});

Then(/^the check reports '(.*)'$/, function (this: BarkWorld, message: string) {
	assert.ok(this.checkErrors?.includes(message), JSON.stringify(this.checkErrors));
});

// --- 009: Given / When ---------------------------------------------------------------

Given('the media folder has the image {string}', async function (this: BarkWorld, name: string) {
	this.writeFile(`${await mediaFolder(this)}/${name}`, png());
});

When(
	'the editor creates a {string} entry {string} uploading {string} as {string}',
	async function (this: BarkWorld, name: string, title: string, file: string, fieldName: string) {
		await createWithUpload(this, name, title, fieldName, fileFor(file));
	}
);

When(
	'the editor creates a {string} entry {string} uploading another image {string} as {string}',
	async function (this: BarkWorld, name: string, title: string, file: string, fieldName: string) {
		await createWithUpload(this, name, title, fieldName, fileFor(file, 99));
	}
);

When(
	'the editor creates a {string} entry {string} uploading a {int} MB image as {string}',
	async function (this: BarkWorld, name: string, title: string, mb: number, fieldName: string) {
		const bytes = Buffer.concat([png(), Buffer.alloc(mb * 1024 * 1024)]);
		await createWithUpload(this, name, title, fieldName, new File([bytes], 'big.png', { type: 'image/png' }));
	}
);

When(
	/^the editor sets "Preview in the entry list" (on|off) for "([^"]+)" in "([^"]+)"$/,
	async function (this: BarkWorld, how: string, name: string, collection: string) {
		this.schemaResult = await this.schema().updateField(collection, name, { preview: how === 'on' }, opts(this));
		assert.ok(this.schemaResult.ok, JSON.stringify(this.schemaResult));
	}
);

When('the editor lists the media', async function (this: BarkWorld) {
	this.mediaList = await (await this.store.media()).list();
});

When('the editor uploads {string} on the Media page', async function (this: BarkWorld, name: string) {
	const result = await (await this.store.media()).upload(fileFor(name));
	assert.ok(result.ok, JSON.stringify(result));
});

When(
	/^the admin removes the media file "([^"]+)" (and confirms|without confirming)$/,
	async function (this: BarkWorld, name: string, how: string) {
		this.mediaResult = await (await this.store.media()).remove(name, how === 'and confirms');
	}
);

When(
	'the editor sets the media folder to {string} and the URL to {string}',
	async function (this: BarkWorld, folder: string, url: string) {
		this.schemaResult = await this.schema().setMedia({ folder, url }, opts(this));
	}
);

// --- 009: Then -----------------------------------------------------------------------

Then('the file {string} is a PNG image', async function (this: BarkWorld, relative: string) {
	// In @ui scenarios the server writes after a redirect; wait briefly.
	for (let i = 0; i < 20 && !this.readBytes(relative); i++) await new Promise((r) => setTimeout(r, 100));
	assert.ok(isPng(this.readBytes(relative)), `${relative} is not a PNG`);
});

Then('the image and the entry were saved in one commit', function (this: BarkWorld) {
	if (this.backend !== 'github') return; // on disk there are no commits
	const paths = [...fakeGitHub.latest().files.keys()];
	const [entry] = fakeGitHub.history(this.lastFile!);
	const image = paths.find((p) => p.endsWith('.png'))!;
	assert.equal(fakeGitHub.history(image)[0].sha, entry.sha);
});

Then('the media folder has {int} file(s)', async function (this: BarkWorld, count: number) {
	assert.equal(this.listDir(await mediaFolder(this)).length, count);
});

Then(
	'the entry {string} shows the miniature {string}',
	function (this: BarkWorld, slug: string, url: string) {
		assert.equal(this.entries.find((e) => e.slug === slug)?.thumbnail, url);
	}
);

Then('the entry {string} shows no miniature', function (this: BarkWorld, slug: string) {
	const entry = this.entries.find((e) => e.slug === slug);
	assert.ok(entry, `no entry ${slug}`);
	assert.equal(entry.thumbnail, undefined);
});

Then('the media list is:', function (this: BarkWorld, table: DataTable) {
	assert.deepEqual(
		this.mediaList!.map((m) => ({ file: m.name, url: m.url, 'used by': m.usedBy.join(', ') })),
		table.hashes()
	);
});

Then('the media removal is refused with {string}', function (this: BarkWorld, message: string) {
	assert.ok(this.mediaResult && !this.mediaResult.ok, 'the removal should have been refused');
	assert.equal(this.mediaResult.error, message);
});

// --- @ui ---------------------------------------------------------------------------

When('they choose {string} in {string}', async function (this: BarkWorld, option: string, label: string) {
	await this.page!.getByLabel(label, { exact: true }).selectOption(option);
});

When('they tick {string}', async function (this: BarkWorld, label: string) {
	await this.page!.getByLabel(label, { exact: true }).check();
});

When(
	'they untick {string} in the {string} editor',
	async function (this: BarkWorld, label: string, row: string) {
		await editorOf(this, row).getByLabel(label, { exact: true }).uncheck();
	}
);

When(
	'they attach the image {string} to {string}',
	async function (this: BarkWorld, name: string, label: string) {
		await this.page!.getByLabel(label, { exact: true }).setInputFiles({
			name,
			mimeType: 'image/png',
			buffer: png()
		});
	}
);

When(
	'they set the options to {string} in the {string} editor',
	async function (this: BarkWorld, list: string, row: string) {
		await editorOf(this, row).getByLabel('Options', { exact: true }).fill(items(list).join('\n'));
	}
);

When(
	'they set the items to {string} in the {string} list',
	async function (this: BarkWorld, list: string, name: string) {
		await this.page!.getByLabel(`Items of ${name}`, { exact: true }).fill(items(list).join('\n'));
	}
);

Then('the page shows the image {string}', async function (this: BarkWorld, alt: string) {
	const img = this.page!.locator('main').getByRole('img', { name: alt, exact: true }).first();
	await img.waitFor({ timeout: 3000 });
	const src = await img.getAttribute('src');
	const response = await this.page!.request.get(new URL(src!, this.page!.url()).href);
	assert.equal(response.status(), 200, `${src} answered ${response.status()}`);
	assert.match(response.headers()['content-type'] ?? '', /^image\//);
});

Then('the entry {string} has a miniature', async function (this: BarkWorld, title: string) {
	const img = this.page!.getByRole('link', { name: title }).locator('img').first();
	const src = await img.getAttribute('src');
	assert.ok(src, `no miniature for ${title}`);
	const response = await this.page!.request.get(new URL(src, this.page!.url()).href);
	assert.equal(response.status(), 200, `${src} answered ${response.status()}`);
	assert.match(response.headers()['content-type'] ?? '', /^image\//);
});

function editorOf(w: BarkWorld, label: string) {
	return w.page!.locator('details[data-field]')
		.filter({ has: w.page!.locator('summary [data-cell="label"]', { hasText: new RegExp(`^${label}$`) }) })
		.locator('[data-editor]');
}
