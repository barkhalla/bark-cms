import assert from 'node:assert/strict';
import { Then, When } from '@cucumber/cucumber';
import type { BarkWorld } from '../support/world';

// Feature 019: reference fields.

const items = (list: string) => list.split(',').map((s) => s.trim()).filter(Boolean);

Then(
	'the {string} field {string} offers the entries {string}',
	async function (this: BarkWorld, collection: string, name: string, titles: string) {
		const resolved = await this.store.withChoices((await this.store.collection(collection))!);
		const field = resolved.fields.find((f) => f.name === name)!;
		assert.deepEqual(field.options!.map((slug) => field.labels![slug]), items(titles));
	}
);

When(
	'the editor adds a reference field labelled {string} to {string} pointing to {string}',
	async function (this: BarkWorld, label: string, collection: string, target: string) {
		this.schemaResult = await this.schema().addField(
			collection,
			{ label, type: 'reference', collection: target },
			{ version: this.settingsVersion }
		);
		assert.ok(this.schemaResult.ok, JSON.stringify(this.schemaResult));
	}
);

Then('the {string} dropdown offers {string}', async function (this: BarkWorld, label: string, list: string) {
	const texts = await this.page!.getByLabel(label, { exact: true }).locator('option').allInnerTexts();
	assert.deepEqual(texts.map((t) => t.trim()), items(list));
});

When('they choose {string} in the {string} dropdown', async function (this: BarkWorld, option: string, label: string) {
	await this.page!.getByLabel(label, { exact: true }).selectOption({ label: option });
});

Then('the {string} dropdown says {string}', async function (this: BarkWorld, label: string, option: string) {
	const select = this.page!.locator('details[open]').getByLabel(label, { exact: true });
	assert.equal(await select.evaluate((s: HTMLSelectElement) => s.selectedOptions[0]?.textContent?.trim()), option);
});
