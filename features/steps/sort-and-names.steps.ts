import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { parseDocument, type YAMLMap } from 'yaml';
import type { BarkWorld } from '../support/world';

// Feature 043: a collection's list order and the names of new files

function changeCollection(world: BarkWorld, name: string, change: (node: YAMLMap) => void) {
	const doc = parseDocument(world.readText('bark.config.yml')!);
	const node = (doc.get('collections') as { items: YAMLMap[] }).items.find((c) => c.get('name') === name)!;
	change(node);
	world.writeFile('bark.config.yml', doc.toString());
}

Given(
	/^the configuration says the "([^"]+)" list is sorted by "([^"]+)"(?: "([^"]+)")?$/,
	function (this: BarkWorld, name: string, field: string, order?: string) {
		changeCollection(this, name, (node) => node.set('sort', order ? { field, order } : field));
	}
);

Given(
	/^the configuration says the "([^"]+)" list is sorted Sveltia's way by "([^"]+)" "([^"]+)"$/,
	function (this: BarkWorld, name: string, field: string, direction: string) {
		changeCollection(this, name, (node) => {
			node.delete('sort');
			node.set('sortable_fields', { fields: [field], default: { field, direction } });
		});
	}
);

Given(
	/^the configuration says new "([^"]+)" files are named "([^"]+)"$/,
	function (this: BarkWorld, name: string, pattern: string) {
		changeCollection(this, name, (node) => node.set('slug', pattern));
	}
);

When(
	'the editor sets the {string} list order to {string} and new names to {string}',
	async function (this: BarkWorld, name: string, sort: string, slug: string) {
		const [field, order = 'asc'] = sort.split(':');
		this.schemaResult = await this.schema().updateCollection(name, { sort: field ? { field, order } : null, slug }, {});
		assert.ok(this.schemaResult.ok, JSON.stringify(this.schemaResult));
	}
);

Then('the configuration file has no {string}', function (this: BarkWorld, text: string) {
	const config = this.readText('bark.config.yml')!;
	assert.ok(!config.includes(text), config);
});
