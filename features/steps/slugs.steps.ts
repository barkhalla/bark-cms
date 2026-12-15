import assert from 'node:assert/strict';
import { Then } from '@cucumber/cucumber';
import type { BarkWorld } from '../support/world';

// Feature 042: file names from titles in any alphabet

Then('the entry {string} in {string} opens', async function (this: BarkWorld, slug: string, name: string) {
	const entry = await this.store.get(name, slug);
	assert.ok(entry, `${name}/${slug} should open`);
});

Then('the browser goes to {string}', async function (this: BarkWorld, end: string) {
	await this.page!.waitForURL((url) => url.href.endsWith(end), { timeout: 5000 });
});
