import assert from 'node:assert/strict';
import { Then } from '@cucumber/cucumber';
import { structureOp } from '../../src/lib/server/cms/index';
import { KEY, type Item } from '../../src/lib/structures';
import type { BarkWorld } from '../support/world';

// Feature 026: labelled choices, colors, lists of plain values.

Then(
	'the field {string} of {string} in {string} shows {string} as {string}',
	async function (this: BarkWorld, field: string, list: string, collection: string, value: string, label: string) {
		const found = (await this.store.collection(collection))!.pages![0];
		const f = found.fields.find((x) => x.name === list)!.fields!.find((x) => x.name === field)!;
		assert.ok(f.options?.includes(value), `options: ${f.options}`);
		assert.equal(f.labels?.[value], label);
	}
);

Then('the new item in {string} has the colors {string}', async function (this: BarkWorld, path: string, colors: string) {
	const form = new FormData();
	form.set('__op', `add|${path}`);
	const page = (await this.store.page('music', 'songs'))!.page;
	const opened = structureOp(page.fields, form)!;
	const item = (opened.values[path] as Item[]).find((i) => i[KEY] === opened.open[path])!;
	assert.deepEqual((item.color as Item[]).map((c) => c.color), colors.split(',').map((c) => c.trim()));
});


Then('the file {string} has the tags {string}', async function (this: BarkWorld, relative: string, list: string) {
	const tags = () => (JSON.parse(this.readText(relative) ?? '{}').tags ?? []).join(', ');
	for (let i = 0; i < 30 && tags() !== list; i++) await new Promise((r) => setTimeout(r, 100));
	assert.equal(tags(), list);
});
