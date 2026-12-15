// Feature 051: labels in more than one language.
import assert from 'node:assert/strict';
import { Given, Then, When, type DataTable } from '@cucumber/cucumber';
import type { Config, Field } from '../../src/lib/server/cms/index';
import type { Lang } from '../../src/lib/ui/index.ts';
import type { BarkWorld } from '../support/world';

Given('the editor reads Bark in {string}', function (this: BarkWorld, lang: string) {
	this.lang = lang as Lang;
});

/** "field posts/tracks/name": a field, the ones inside a list too */
function fieldAt(config: Config, path: string): Field {
	const [collection, ...names] = path.split('/');
	let fields = config.collections.find((c) => c.name === collection)!.fields;
	let field: Field | undefined;
	for (const name of names) {
		field = fields.find((f) => f.name === name);
		assert.ok(field, `no field ${path}`);
		fields = field.fields ?? [];
	}
	return field!;
}

function textAt(config: Config, where: string): string | undefined {
	const [, kind, path] = /^(collection|page|field|hint|singular|option|list option|type|badge yes|badge no) (.+)$/.exec(where) ?? [];
	const parts = path.split('/');
	switch (kind) {
		case 'collection':
			return config.collections.find((c) => c.name === path)?.label;
		case 'page':
			return config.collections.find((c) => c.name === parts[0])?.pages?.find((p) => p.name === parts[1])?.label;
		case 'field':
			return fieldAt(config, path).label;
		case 'hint':
			return fieldAt(config, path).hint;
		case 'singular':
			return fieldAt(config, path).labelSingular;
		case 'option':
			return fieldAt(config, parts.slice(0, -1).join('/')).labels?.[parts.at(-1)!] ?? parts.at(-1);
		case 'list option':
			return config.listLabels?.[parts[0]]?.[parts[1]];
		case 'type':
			return fieldAt(config, parts.slice(0, -1).join('/')).types?.find((t) => t.name === parts.at(-1))?.label;
		case 'badge yes':
			return fieldAt(config, path).badge?.yes;
		case 'badge no':
			return fieldAt(config, path).badge?.no;
	}
	throw new Error(`unknown place "${where}"`);
}

Then('the configuration says:', async function (this: BarkWorld, table: DataTable) {
	const config = await this.store.config();
	for (const { where, text } of table.hashes()) assert.equal(textAt(config, where), text, where);
});

const opts = (w: BarkWorld) => ({ version: w.settingsVersion });

When(
	'the editor saves the field {string} of {string} as Settings sends it, with {string} ticked',
	async function (this: BarkWorld, name: string, collection: string, box: string) {
		const field = fieldAt(await this.store.config(), `${collection}/${name}`);
		// what the field's form sends: no label, since it is read-only (FR-5104)
		this.schemaResult = await this.schema().updateField(
			collection,
			name,
			{
				name,
				type: field.type,
				required: box === 'Required' || field.required,
				options: field.list ?? field.options ?? [],
				multiple: !!field.multiple,
				collection: field.collection ?? '',
				preview: !!field.preview,
				badge: box === 'Badge' || !!field.badge
			},
			opts(this)
		);
		assert.ok(this.schemaResult.ok, JSON.stringify(this.schemaResult));
	}
);

When(
	'the editor changes the label of the field {string} of {string} to {string}',
	async function (this: BarkWorld, name: string, collection: string, label: string) {
		this.schemaResult = await this.schema().updateField(collection, name, { label }, opts(this));
	}
);

When(
	'the editor sets the options of {string} in {string} to {string}',
	async function (this: BarkWorld, name: string, collection: string, list: string) {
		const options = list.split(',').map((s) => s.trim());
		this.schemaResult = await this.schema().updateField(collection, name, { options }, opts(this));
		assert.ok(this.schemaResult.ok, JSON.stringify(this.schemaResult));
	}
);

// --- @ui ---------------------------------------------------------------------

Then('the form has a field labelled {string}', async function (this: BarkWorld, label: string) {
	assert.ok(await this.page!.locator('main').getByLabel(label, { exact: true }).first().isVisible(), `no field "${label}"`);
});

async function readOnlyWithNote(w: BarkWorld, scope: import('playwright-core').Locator) {
	const input = scope.getByLabel('Label', { exact: true });
	assert.ok(await input.isVisible(), 'no Label input');
	assert.equal(await input.getAttribute('readonly'), '', 'the label can be typed in');
	assert.equal(await input.getAttribute('name'), null, 'the label is sent with the form');
	const text = await scope.innerText();
	assert.ok(text.includes('Written in several languages'), text);
	assert.ok(await scope.getByRole('link', { name: 'edit bark.config.yml' }).isVisible(), 'no link to edit as text');
}

Then("the collection's label is read-only and says it is written in several languages", async function (this: BarkWorld) {
	await readOnlyWithNote(this, this.page!.locator('form[action="?/updateCollection"]'));
});

Then(
	'the label in the {string} editor is read-only and says it is written in several languages',
	async function (this: BarkWorld, label: string) {
		const editor = this.page!.locator('details[data-field]')
			.filter({ has: this.page!.locator('summary [data-cell="label"]', { hasText: new RegExp(`^${label}$`) }) })
			.locator('[data-editor]');
		await readOnlyWithNote(this, editor);
	}
);
