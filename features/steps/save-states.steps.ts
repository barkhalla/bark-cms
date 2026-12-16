import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { Page } from 'playwright-core';
import type { BarkWorld } from '../support/world';
import { shownName } from '../support/world';

// Feature 016: the in-between states. Slow or broken answers are made in the
// browser (Playwright routes), so the server under test stays the real one.

declare module '../support/world' {
	interface BarkWorld {
		titleWidth?: number;
	}
}

const isSave = (url: URL) => url.search.startsWith('?/save');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function until(check: () => Promise<boolean>, what: () => Promise<string>, ms = 5000) {
	for (let waited = 0; waited < ms; waited += 50) {
		if (await check()) return;
		await sleep(50);
	}
	assert.fail(await what());
}

Given(/^the server answers saves after (\d+) seconds?$/, async function (this: BarkWorld, seconds: string) {
	await this.page!.route(isSave, async (route) => {
		if (route.request().method() === 'POST') await sleep(Number(seconds) * 1000);
		await route.continue();
	});
});

Given("saves can't reach the server", async function (this: BarkWorld) {
	await this.page!.route(isSave, (route) =>
		route.request().method() === 'POST' ? route.abort('internetdisconnected') : route.continue()
	);
});

Given(/^the server answers page data after (\d+) seconds?$/, async function (this: BarkWorld, seconds: string) {
	await this.page!.route('**/__data.json*', async (route) => {
		await sleep(Number(seconds) * 1000);
		await route.continue();
	});
});

const status = (p: Page) => p.locator('[data-save-status]');
const saveButton = (p: Page) => p.locator('[data-save-button]');

When('they press {string} without waiting', async function (this: BarkWorld, name: string) {
	this.titleWidth = (await this.page!.getByLabel('Title').first().boundingBox())?.width;
	await this.page!.getByRole('button', { name, exact: true }).click();
});

When('they choose {string} in the sidebar without waiting', async function (this: BarkWorld, name: string) {
	await this.page!.locator('[data-sidebar]').getByRole('link', { name, exact: true }).click({ noWaitAfter: true });
});

async function statusSays(w: BarkWorld, text: string, ms = 5000) {
	await until(
		async () => (await status(w.page!).innerText()).trim() === text,
		async () => `status says "${(await status(w.page!).innerText()).trim()}", not "${text}"`,
		ms
	);
}

Then('the save status says {string}', async function (this: BarkWorld, text: string) {
	await statusSays(this, text);
});

Then('within {int} seconds the save status says {string}', async function (this: BarkWorld, s: number, text: string) {
	await statusSays(this, text, s * 1000);
});

Then(/^the "([^"]+)" button is switched (on|off)$/, async function (this: BarkWorld, name: string, state: string) {
	const button = this.page!.getByRole('button', { name, exact: true });
	await until(
		async () => (await button.isDisabled()) === (state === 'off'),
		async () => `"${name}" is ${(await button.isDisabled()) ? 'off' : 'on'}`
	);
});

Then('the save button says {string} and is switched off', async function (this: BarkWorld, text: string) {
	await until(
		async () => (await saveButton(this.page!).innerText()).trim() === text && (await saveButton(this.page!).isDisabled()),
		async () => `save button: "${await saveButton(this.page!).innerText()}", disabled: ${await saveButton(this.page!).isDisabled()}`
	);
});

Then('the save button says {string}', async function (this: BarkWorld, text: string) {
	await until(
		async () => (await saveButton(this.page!).innerText()).trim() === text,
		async () => `save button says "${await saveButton(this.page!).innerText()}"`
	);
});

Then('the title field kept its width', async function (this: BarkWorld) {
	const now = (await this.page!.getByLabel('Title').first().boundingBox())?.width;
	assert.equal(now, this.titleWidth);
});

Then('there is a {string} button', async function (this: BarkWorld, name: string) {
	await this.page!.getByRole('button', { name: shownName(name) }).first().waitFor({ timeout: 5000 });
});

Then('the {string} field still says {string}', async function (this: BarkWorld, label: string, value: string) {
	assert.equal(await this.page!.getByLabel(label).first().inputValue(), value);
});

Then('the page shows the loading line and placeholder rows', async function (this: BarkWorld) {
	await this.page!.locator('[data-loading-line]').waitFor({ state: 'visible', timeout: 3000 });
	await this.page!.locator('[data-placeholder-rows]').waitFor({ state: 'visible', timeout: 3000 });
});

Then('then the page shows {string}', async function (this: BarkWorld, text: string) {
	await this.page!.locator('main').getByText(text).first().waitFor({ timeout: 5000 });
});
