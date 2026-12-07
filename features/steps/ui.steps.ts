import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { BASE_PATH } from '../support/browser';
import { fakeGitHub } from '../support/fake-github';
import type { HuginWorld } from '../support/world';

// These steps talk to the page like a person would: by visible text and labels,
// never by CSS selectors. That keeps them as readable as the feature file.

Given(
	'the editor is on the {string} page in the browser',
	async function (this: HuginWorld, label: string) {
		await this.page!.goto(this.baseUrl);
		await this.page!.getByRole('link', { name: label }).first().click();
	}
);

When('they click {string}', async function (this: HuginWorld, text: string) {
	// The same link can be in the nav and in the list; any of them will do.
	await this.page!.getByRole('link', { name: text }).first().click();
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
	await this.page!.goto(this.baseUrl + path);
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

Given(
	'{string} signs in with GitHub',
	async function (this: HuginWorld, login: string) {
		fakeGitHub.browserUser = login;
		await this.page!.goto(this.baseUrl + '/');
		await this.page!.getByRole('link', { name: 'Sign in with GitHub' }).click();
		await this.page!.waitForLoadState();
	}
);

When('they sign out', async function (this: HuginWorld) {
	await this.page!.getByRole('button', { name: 'Sign out' }).click();
	await this.page!.waitForLoadState();
});

Then('they are on the sign-in page', async function (this: HuginWorld) {
	assert.ok(this.page!.url().startsWith(this.baseUrl + '/auth/signin'), this.page!.url());
	assert.ok(await this.page!.getByRole('link', { name: 'Sign in with GitHub' }).isVisible());
});

Then('the page does not show {string}', async function (this: HuginWorld, text: string) {
	const body = await this.page!.locator('body').innerText();
	assert.ok(!body.includes(text), `"${text}" should not be on the page`);
});

Then('there is no {string} link', async function (this: HuginWorld, name: string) {
	assert.equal(await this.page!.getByRole('link', { name, exact: true }).count(), 0);
});

When(
	'they send an {string} request to {string} without the UI',
	async function (this: HuginWorld, action: string, path: string) {
		// Reuse the browser's cookies, but post directly like a script would.
		const response = await this.page!.request.post(this.baseUrl + path + '?/' + action, {
			form: { label: 'Hacked', version: '' },
			headers: { Origin: this.origin, Accept: 'text/html' }, // like a plain HTML form
			maxRedirects: 0
		});
		this.lastStatus = response.status();
		this.lastBody = await response.text();
	}
);

Then('the request is refused with {int}', function (this: HuginWorld, status: number) {
	assert.equal(this.lastStatus, status);
});

Then('the response says {string}', function (this: HuginWorld, text: string) {
	assert.ok(this.lastBody?.includes(text), this.lastBody);
});

// --- feature 004 ---------------------------------------------------------------

Then('every link and form on the page stays inside the CMS', async function (this: HuginWorld) {
	const targets = await this.page!.evaluate(() => [
		...[...document.querySelectorAll('a[href]')].map((a) => (a as HTMLAnchorElement).href),
		...[...document.querySelectorAll('form')].map((f) => (f as HTMLFormElement).action)
	]);
	assert.ok(targets.length > 0, 'no links found');
	const outside = targets.filter((t) => !t.startsWith(this.baseUrl + '/') && t !== this.baseUrl);
	assert.deepEqual(outside, [], `links leaving ${this.baseUrl}`);
});

Then('the CMS does not answer {string}', async function (this: HuginWorld, path: string) {
	if (!BASE_PATH) return 'skipped'; // at the root every path is the CMS
	const response = await this.page!.request.get(this.origin + path, { maxRedirects: 0 });
	assert.equal(response.status(), 404);
});
