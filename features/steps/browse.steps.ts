import assert from 'node:assert/strict';
import { Then, When, type DataTable } from '@cucumber/cucumber';
import { ConfigError } from '../../src/lib/server/cms/index';
import type { HuginWorld } from '../support/world';

When('the editor opens the CMS', async function (this: HuginWorld) {
	try {
		this.collections = (await this.store.config()).collections.map((c) => c.label);
	} catch (e) {
		if (!(e instanceof ConfigError)) throw e;
		this.configError = e.message;
	}
});

When('the editor opens the {string} collection', async function (this: HuginWorld, name: string) {
	this.entries = await this.store.list(name);
});

Then('they see the collections:', function (this: HuginWorld, table: DataTable) {
	assert.deepEqual(this.collections, table.raw().flat());
});

Then('they see the entries in this order:', function (this: HuginWorld, table: DataTable) {
	assert.deepEqual(
		this.entries.map((e) => e.title),
		table.raw().flat()
	);
});

Then('they see no entries', function (this: HuginWorld) {
	assert.equal(this.entries.length, 0);
});

Then('they are invited to create the first entry', function (this: HuginWorld) {
	// The list page renders its empty state when entries.length === 0.
	// The @ui suite checks the actual wording; here we only check the condition.
	assert.equal(this.entries.length, 0);
});

Then('they see {int} entries', function (this: HuginWorld, count: number) {
	assert.equal(this.entries.length, count);
});

Then('the entry {string} is marked as unreadable', function (this: HuginWorld, slug: string) {
	const entry = this.entries.find((e) => e.slug === slug);
	assert.ok(entry, `entry ${slug} should be listed`);
	assert.ok(entry.error, `entry ${slug} should carry an error`);
});

// Regex instead of {string}: the messages themselves contain double quotes.
Then(/^they see the configuration error "(.*)"$/, function (this: HuginWorld, message: string) {
	assert.equal(this.configError, message);
});

Then(
	'opening the {string} collection shows only {string}',
	async function (this: HuginWorld, name: string, title: string) {
		assert.deepEqual(
			(await this.store.list(name)).map((e) => e.title),
			[title]
		);
	}
);
