import assert from 'node:assert/strict';
import { Given, Then, When, type DataTable } from '@cucumber/cucumber';
import type { FieldType } from '../../src/lib/server/cms/index';
import type { BarkWorld } from '../support/world';

/** Same as site/bark.config.yml: with comments and blank lines, to test FR-110. */
const SITE_CONFIG = `# Bark configuration — see specs/001-content-collections/contracts/bark-config.md
collections:
  - name: posts
    label: Blog posts
    folder: posts
    fields:
      - { name: title, label: Title, type: string, required: true }
      - { name: date, label: Date, type: date, required: true }
      - { name: summary, label: Summary, type: text }
      - { name: draft, label: Draft, type: boolean }
      - { name: body, label: Body, type: markdown }

  - name: pages
    label: Pages
    folder: pages
    fields:
      - { name: title, label: Title, type: string, required: true }
      - { name: body, label: Body, type: markdown }
`;

function editor(world: BarkWorld) {
	return world.schema();
}

/** Options every settings action sends: the version the page was loaded with. */
function opts(world: BarkWorld, confirmed = false) {
	return { version: world.settingsVersion, confirmed };
}

// --- Given -----------------------------------------------------------------

Given('the example site configuration', function (this: BarkWorld) {
	this.writeFile('bark.config.yml', SITE_CONFIG);
});

Given(
	'the file {string} contains {string}',
	function (this: BarkWorld, relative: string, text: string) {
		this.writeFile(relative, text);
	}
);

Given('the editor has the settings open', async function (this: BarkWorld) {
	this.settingsVersion = await editor(this).version();
});

Given('someone edits the configuration file by hand', function (this: BarkWorld) {
	this.writeFile('bark.config.yml', this.readText('bark.config.yml') + '# edited by hand\n');
});

// --- When ------------------------------------------------------------------

When('the editor adds a collection labelled {string}', async function (this: BarkWorld, label: string) {
	this.schemaResult = await editor(this).addCollection({ label }, opts(this));
});

When(
	'the editor changes the label of {string} to {string}',
	async function (this: BarkWorld, name: string, label: string) {
		this.schemaResult = await editor(this).updateCollection(name, { label }, opts(this));
	}
);

When(
	'the editor changes the folder of {string} to {string}',
	async function (this: BarkWorld, name: string, folder: string) {
		this.schemaResult = await editor(this).updateCollection(name, { folder }, opts(this));
	}
);

When(
	'the editor removes the collection {string} and confirms',
	async function (this: BarkWorld, name: string) {
		this.schemaResult = await editor(this).removeCollection(name, opts(this, true));
	}
);

When(
	'the editor adds a {string} field labelled {string} to {string}',
	async function (this: BarkWorld, type: string, label: string, collection: string) {
		this.schemaResult = await editor(this).addField(
			collection,
			{ label, type: type as FieldType },
			opts(this)
		);
	}
);

When(
	/^the editor moves the field "([^"]+)" of "([^"]+)" (up|down)$/,
	async function (this: BarkWorld, field: string, collection: string, direction: 'up' | 'down') {
		this.schemaResult = await editor(this).moveField(collection, field, direction, opts(this));
	}
);

When(
	/^the editor removes the field "([^"]+)" from "([^"]+)" (and confirms|without confirming)$/,
	async function (this: BarkWorld, field: string, collection: string, how: string) {
		this.schemaResult = await editor(this).removeField(
			collection,
			field,
			opts(this, how === 'and confirms')
		);
	}
);

When(
	'the editor renames the field {string} of {string} to {string}',
	async function (this: BarkWorld, field: string, collection: string, name: string) {
		this.schemaResult = await editor(this).updateField(collection, field, { name }, opts(this));
	}
);

When('the editor saves the configuration text:', async function (this: BarkWorld, text: string) {
	this.schemaResult = await editor(this).saveRaw(text, opts(this));
});

// --- Then ------------------------------------------------------------------

// Regex with single quotes: the messages contain double quotes and apostrophes.
Then(/^the settings form shows the error '(.*)'$/, function (this: BarkWorld, message: string) {
	assert.ok(this.schemaResult && !this.schemaResult.ok, 'the change should have been refused');
	assert.equal(this.schemaResult.error, message);
});

Then(
	'the configuration has a collection {string} with folder {string}',
	async function (this: BarkWorld, name: string, folder: string) {
		assert.equal((await this.store.collection(name))?.folder, folder);
	}
);

Then(
	'the {string} collection has the fields:',
	async function (this: BarkWorld, name: string, table: DataTable) {
		const fields = (await this.store.collection(name))!.fields;
		assert.deepEqual(
			fields.map((f) => ({ name: f.name, type: f.type, required: f.required ? 'yes' : 'no' })),
			table.hashes()
		);
	}
);

Then(
	'the {string} collection has a field {string} of type {string}',
	async function (this: BarkWorld, name: string, field: string, type: string) {
		const found = (await this.store.collection(name))!.fields.find((f) => f.name === field);
		assert.ok(found, `field ${field} should exist`);
		assert.equal(found.type, type);
	}
);

Then(
	'the fields of {string} are in this order:',
	async function (this: BarkWorld, name: string, table: DataTable) {
		assert.deepEqual(
			(await this.store.collection(name))!.fields.map((f) => f.name),
			table.raw().flat()
		);
	}
);

Then(
	'the {string} form no longer shows {string}',
	async function (this: BarkWorld, name: string, label: string) {
		const labels = (await this.store.collection(name))!.fields.map((f) => f.label);
		assert.ok(!labels.includes(label), `${label} is still in ${labels.join(', ')}`);
	}
);

Then(
	'the file {string} has no {string}',
	function (this: BarkWorld, relative: string, key: string) {
		assert.ok(!(key in this.readEntryFile(relative).data));
	}
);

Then(
	'the configuration file still contains {string}',
	function (this: BarkWorld, text: string) {
		assert.ok(this.readText('bark.config.yml')!.includes(text));
	}
);

Then('the configuration file starts with:', function (this: BarkWorld, start: string) {
	const text = this.readText('bark.config.yml')!;
	assert.ok(text.startsWith(start), `the file starts:\n${text.slice(0, start.length + 40)}`);
});
