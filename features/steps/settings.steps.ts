import assert from 'node:assert/strict';
import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Given, Then, When, type DataTable } from '@cucumber/cucumber';
import { SchemaEditor, type FieldType } from '../../src/lib/server/cms/index';
import type { HuginWorld } from '../support/world';

/** Same as site/hugin.config.yml: with comments and blank lines, to test FR-110. */
const SITE_CONFIG = `# Hugin configuration — see specs/001-content-collections/contracts/hugin-config.md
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

function editor(world: HuginWorld) {
	return new SchemaEditor(world.root);
}

/** Options every settings action sends: the version the page was loaded with. */
function opts(world: HuginWorld, confirmed = false) {
	return { version: world.settingsVersion, confirmed };
}

// --- Given -----------------------------------------------------------------

Given('the example site configuration', function (this: HuginWorld) {
	this.writeFile('hugin.config.yml', SITE_CONFIG);
});

Given(
	'the file {string} contains {string}',
	function (this: HuginWorld, relative: string, text: string) {
		this.writeFile(relative, text);
	}
);

Given('the editor has the settings open', function (this: HuginWorld) {
	this.settingsVersion = editor(this).version();
});

Given('someone edits the configuration file by hand', function (this: HuginWorld) {
	appendFileSync(join(this.root, 'hugin.config.yml'), '# edited by hand\n');
});

// --- When ------------------------------------------------------------------

When('the editor adds a collection labelled {string}', function (this: HuginWorld, label: string) {
	this.schemaResult = editor(this).addCollection({ label }, opts(this));
});

When(
	'the editor changes the label of {string} to {string}',
	function (this: HuginWorld, name: string, label: string) {
		this.schemaResult = editor(this).updateCollection(name, { label }, opts(this));
	}
);

When(
	'the editor changes the folder of {string} to {string}',
	function (this: HuginWorld, name: string, folder: string) {
		this.schemaResult = editor(this).updateCollection(name, { folder }, opts(this));
	}
);

When(
	'the editor removes the collection {string} and confirms',
	function (this: HuginWorld, name: string) {
		this.schemaResult = editor(this).removeCollection(name, opts(this, true));
	}
);

When(
	'the editor adds a {string} field labelled {string} to {string}',
	function (this: HuginWorld, type: string, label: string, collection: string) {
		this.schemaResult = editor(this).addField(
			collection,
			{ label, type: type as FieldType },
			opts(this)
		);
	}
);

When(
	/^the editor moves the field "([^"]+)" of "([^"]+)" (up|down)$/,
	function (this: HuginWorld, field: string, collection: string, direction: 'up' | 'down') {
		this.schemaResult = editor(this).moveField(collection, field, direction, opts(this));
	}
);

When(
	/^the editor removes the field "([^"]+)" from "([^"]+)" (and confirms|without confirming)$/,
	function (this: HuginWorld, field: string, collection: string, how: string) {
		this.schemaResult = editor(this).removeField(
			collection,
			field,
			opts(this, how === 'and confirms')
		);
	}
);

When(
	'the editor renames the field {string} of {string} to {string}',
	function (this: HuginWorld, field: string, collection: string, name: string) {
		this.schemaResult = editor(this).updateField(collection, field, { name }, opts(this));
	}
);

When('the editor saves the configuration text:', function (this: HuginWorld, text: string) {
	this.schemaResult = editor(this).saveRaw(text, opts(this));
});

// --- Then ------------------------------------------------------------------

// Regex with single quotes: the messages contain double quotes and apostrophes.
Then(/^the settings form shows the error '(.*)'$/, function (this: HuginWorld, message: string) {
	assert.ok(this.schemaResult && !this.schemaResult.ok, 'the change should have been refused');
	assert.equal(this.schemaResult.error, message);
});

Then(
	'the configuration has a collection {string} with folder {string}',
	function (this: HuginWorld, name: string, folder: string) {
		assert.equal(this.store.collection(name)?.folder, folder);
	}
);

Then(
	'the {string} collection has the fields:',
	function (this: HuginWorld, name: string, table: DataTable) {
		const fields = this.store.collection(name)!.fields;
		assert.deepEqual(
			fields.map((f) => ({ name: f.name, type: f.type, required: f.required ? 'yes' : 'no' })),
			table.hashes()
		);
	}
);

Then(
	'the {string} collection has a field {string} of type {string}',
	function (this: HuginWorld, name: string, field: string, type: string) {
		const found = this.store.collection(name)!.fields.find((f) => f.name === field);
		assert.ok(found, `field ${field} should exist`);
		assert.equal(found.type, type);
	}
);

Then(
	'the fields of {string} are in this order:',
	function (this: HuginWorld, name: string, table: DataTable) {
		assert.deepEqual(
			this.store.collection(name)!.fields.map((f) => f.name),
			table.raw().flat()
		);
	}
);

Then(
	'the {string} form no longer shows {string}',
	function (this: HuginWorld, name: string, label: string) {
		const labels = this.store.collection(name)!.fields.map((f) => f.label);
		assert.ok(!labels.includes(label), `${label} is still in ${labels.join(', ')}`);
	}
);

Then(
	'the file {string} has no {string}',
	function (this: HuginWorld, relative: string, key: string) {
		assert.ok(!(key in this.readEntryFile(relative).data));
	}
);

Then(
	'the configuration file still contains {string}',
	function (this: HuginWorld, text: string) {
		assert.ok(readFileSync(join(this.root, 'hugin.config.yml'), 'utf8').includes(text));
	}
);
