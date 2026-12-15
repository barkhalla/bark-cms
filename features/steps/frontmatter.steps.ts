import assert from 'node:assert/strict';
import { Then } from '@cucumber/cucumber';
import type { BarkWorld } from '../support/world';

// Feature 052: the whole file, every byte (a doc string has no final line break)
Then('the file {string} is byte for byte:', function (this: BarkWorld, relative: string, text: string) {
	assert.ok(this.lastSave?.ok ?? true, `save failed: ${JSON.stringify(this.lastSave)}`);
	assert.equal(this.readText(relative), `${text}\n`);
});
