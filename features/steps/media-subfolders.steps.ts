import assert from 'node:assert/strict';
import { Then } from '@cucumber/cucumber';
import type { BarkWorld } from '../support/world';

// Feature 027: files in subfolders of the media folder.

Then("the media file {string} can't be read", async function (this: BarkWorld, name: string) {
	assert.equal(await (await this.store.media()).read(name), null);
});

Then('the check has {int} problem(s)', function (this: BarkWorld, n: number) {
	assert.equal(this.checkErrors?.length, n, JSON.stringify(this.checkErrors));
});
