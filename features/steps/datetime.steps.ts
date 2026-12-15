import assert from 'node:assert/strict';
import { Then } from '@cucumber/cucumber';
import type { BarkWorld } from '../support/world';

// Feature 044: a date and time field

Then('the {string} picker shows {string}', async function (this: BarkWorld, label: string, value: string) {
	const input = this.page!.getByLabel(label, { exact: false }).first();
	assert.equal(await input.getAttribute('type'), 'datetime-local');
	assert.equal(await input.inputValue(), value);
});
