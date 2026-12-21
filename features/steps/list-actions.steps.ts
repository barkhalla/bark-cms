import assert from 'node:assert/strict';
import { Then, When } from '@cucumber/cucumber';
import type { BarkWorld } from '../support/world';

// Feature 065: duplicate and delete from the list

const menu = (w: BarkWorld, title: string) => w.page!.locator('details.row-actions', { has: w.page!.getByLabel(`Actions for “${title}”`) });

When('they open the actions for {string}', async function (this: BarkWorld, title: string) {
	await this.page!.getByLabel(`Actions for “${title}”`).click();
	await menu(this, title).locator('[role="menu"], .menu').first().waitFor();
});

Then('the actions for {string} are closed', async function (this: BarkWorld, title: string) {
	await this.page!.waitForFunction(() => !document.querySelector('details.row-actions[open]'));
	assert.equal(await menu(this, title).evaluate((d) => (d as HTMLDetailsElement).open), false);
});

Then('there are no row actions', async function (this: BarkWorld) {
	assert.equal(await this.page!.locator('details.row-actions').count(), 0);
});

Then('the {string} box is ticked', async function (this: BarkWorld, label: string) {
	assert.equal(await this.page!.getByLabel(label, { exact: true }).isChecked(), true);
});
