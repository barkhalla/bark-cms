import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { BASE_URL } from '../support/browser';
import type { HuginWorld } from '../support/world';

// These steps talk to the page like a person would: by visible text and labels,
// never by CSS selectors. That keeps them as readable as the feature file.

Given(
	'the editor is on the {string} page in the browser',
	async function (this: HuginWorld, label: string) {
		await this.page!.goto(BASE_URL);
		await this.page!.getByRole('link', { name: label }).first().click();
	}
);

When('they click {string}', async function (this: HuginWorld, text: string) {
	await this.page!.getByRole('link', { name: text }).click();
});

When(
	'they fill in {string} with {string}',
	async function (this: HuginWorld, label: string, value: string) {
		await this.page!.getByLabel(label, { exact: false }).first().fill(value);
	}
);

When('they press {string}', async function (this: HuginWorld, text: string) {
	await this.page!.getByRole('button', { name: text, exact: true }).click();
	await this.page!.waitForLoadState();
});

Then('the page shows {string}', async function (this: HuginWorld, text: string) {
	const body = await this.page!.locator('main').innerText();
	assert.ok(body.includes(text), `"${text}" not found in:\n${body}`);
});

Given('the editor opens {string} in the browser', async function (this: HuginWorld, path: string) {
	await this.page!.goto(BASE_URL + path);
});

When(
	'they fill in {string} with {string} in the {string} form',
	async function (this: HuginWorld, label: string, value: string, heading: string) {
		const form = this.page!.locator('form').filter({
			has: this.page!.getByRole('heading', { name: heading })
		});
		await form.getByLabel(label, { exact: false }).first().fill(value);
	}
);

Then('the page lists the field {string}', async function (this: HuginWorld, label: string) {
	// Field labels are editable, so they live in input values, not in the page text.
	const inputs = this.page!.getByRole('listitem').getByLabel('Label', { exact: true });
	const values = await inputs.evaluateAll((els) => els.map((el) => (el as HTMLInputElement).value));
	assert.ok(values.includes(label), `"${label}" not in ${values.join(', ')}`);
});
