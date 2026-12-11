import assert from 'node:assert/strict';
import { Then } from '@cucumber/cucumber';
import type { BarkWorld } from '../support/world';

// Feature 020: Settings pages and their menu

Then('{string} is marked as the current settings page', async function (this: BarkWorld, name: string) {
	const current = this.page!.locator('[data-settings-menu] [aria-current="page"]');
	assert.equal((await current.innerText()).trim(), name);
});

Then('the address is {string}', function (this: BarkWorld, path: string) {
	assert.equal(new URL(this.page!.url()).pathname, new URL(this.baseUrl + path).pathname);
});
