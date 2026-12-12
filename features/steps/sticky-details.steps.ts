import { Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import type { Locator } from 'playwright';
import type { BarkWorld } from '../support/world.ts';

When('they scroll to the end of the page', async function (this: BarkWorld) {
	await this.page!.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
	await this.page!.waitForTimeout(150);
});

/** whole and not under the top bar */
const inView = (target: Locator) =>
	target.evaluate((el) => {
		const r = el.getBoundingClientRect();
		const bar = document.querySelector('[data-bar]')?.getBoundingClientRect().bottom ?? 0;
		return r.top >= bar && r.bottom <= window.innerHeight;
	});

const field = (w: BarkWorld, label: string) => w.page!.getByLabel(label, { exact: true });
const button = (w: BarkWorld, name: string) => w.page!.getByRole('button', { name, exact: true });

Then(/^the "([^"]+)" field is (not )?in view$/, async function (this: BarkWorld, label: string, not?: string) {
	assert.equal(await inView(field(this, label)), !not, `"${label}" is ${not ? '' : 'not '}in view`);
});

Then(/^the "([^"]+)" button is (not )?in view$/, async function (this: BarkWorld, name: string, not?: string) {
	assert.equal(await inView(button(this, name)), !not, `"${name}" is ${not ? '' : 'not '}in view`);
});

Then(/^the details column (does not )?stays?$/, async function (this: BarkWorld, not?: string) {
	const side = this.page!.locator('[data-side]');
	await side.waitFor();
	await this.page!.waitForTimeout(100);
	const position = await side.evaluate((el) => getComputedStyle(el).position);
	assert.equal(position === 'sticky', !not, `the column's position is ${position}`);
});
