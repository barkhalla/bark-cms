import assert from 'node:assert/strict';
import { Then, When } from '@cucumber/cucumber';
import { checkContent } from '../../src/lib/server/cms/index';
import type { BarkWorld } from '../support/world';

// Feature 055: character limits

const opts = (w: BarkWorld) => ({ version: w.settingsVersion });

When(
	/^the editor sets the length of "([^"]*)" in "([^"]*)" to at least "([^"]*)" and at most "([^"]*)" (with|without) a hard limit$/,
	async function (this: BarkWorld, field: string, collection: string, min: string, max: string, hard: string) {
		// As the Settings form sends it: empty boxes mean no limit
		this.schemaResult = await this.schema().updateField(
			collection,
			field,
			{ minLength: min ? Number(min) : null, maxLength: max ? Number(max) : null, hardLimit: hard === 'with' },
			opts(this)
		);
	}
);

Then('the check notes include {string}', async function (this: BarkWorld, note: string) {
	const result = await checkContent(this.files());
	assert.ok(result.notes.includes(note), JSON.stringify(result.notes));
});
