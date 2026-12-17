import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Given, Then, When } from '@cucumber/cucumber';
import { BASE_PATH } from '../support/browser';
import { fakeGitHub } from '../support/fake-github';
import type { BarkWorld } from '../support/world';
import { shownName } from '../support/world';

// These steps talk to the page like a person would: by visible text and labels,
// never by CSS selectors. That keeps them as readable as the feature file.

Given(
	'the editor is on the {string} page in the browser',
	async function (this: BarkWorld, label: string) {
		await this.page!.goto(this.baseUrl);
		await this.page!.getByRole('link', { name: label }).first().click();
	}
);

When('they click {string}', async function (this: BarkWorld, text: string) {
	// The same link can be in the nav and in the list; any of them will do.
	await this.page!.getByRole('link', { name: text }).first().click();
});

When(
	'they fill in {string} with {string}',
	async function (this: BarkWorld, label: string, value: string) {
		await this.page!.getByLabel(label, { exact: false }).first().fill(value);
	}
);

When('they press {string}', async function (this: BarkWorld, text: string) {
	await this.page!.getByRole('button', { name: shownName(text) }).click();
	await this.page!.waitForLoadState();
});

Then('the page shows {string}', async function (this: BarkWorld, text: string) {
	const body = await this.page!.locator('main').innerText();
	assert.ok(body.includes(text), `"${text}" not found in:\n${body}`);
});

Given('the editor opens {string} in the browser', async function (this: BarkWorld, path: string) {
	await this.page!.goto(this.baseUrl + path);
});

When(
	'they fill in {string} with {string} in the {string} form',
	async function (this: BarkWorld, label: string, value: string, heading: string) {
		const form = this.page!.locator('form').filter({
			has: this.page!.getByRole('heading', { name: heading })
		});
		await form.getByLabel(label, { exact: false }).first().fill(value);
	}
);

Then('the page lists the field {string}', async function (this: BarkWorld, label: string) {
	// Feature 007: fields are rows of the field table
	const labels = await this.page!.locator('details[data-field] [data-cell="label"]').allInnerTexts();
	assert.ok(labels.map((l) => l.trim()).includes(label), `"${label}" not in ${labels.join(', ')}`);
});

Given(
	'{string} signs in with GitHub',
	async function (this: BarkWorld, login: string) {
		fakeGitHub.browserUser = login;
		await this.page!.goto(this.baseUrl + '/');
		await this.page!.getByRole('link', { name: 'Sign in with GitHub' }).click();
		await this.page!.waitForLoadState();
	}
);

When('they sign out', async function (this: BarkWorld) {
	await this.page!.getByRole('button', { name: 'Sign out' }).click();
	await this.page!.waitForLoadState();
});

Then('they are on the sign-in page', async function (this: BarkWorld) {
	assert.ok(this.page!.url().startsWith(this.baseUrl + '/auth/signin'), this.page!.url());
	assert.ok(await this.page!.getByRole('link', { name: 'Sign in with GitHub' }).isVisible());
});

Then('the page does not show {string}', async function (this: BarkWorld, text: string) {
	const body = await this.page!.locator('body').innerText();
	assert.ok(!body.includes(text), `"${text}" should not be on the page`);
});

Then('there is no {string} link', async function (this: BarkWorld, name: string) {
	assert.equal(await this.page!.getByRole('link', { name, exact: true }).count(), 0);
});

When(
	'they send an {string} request to {string} without the UI',
	async function (this: BarkWorld, action: string, path: string) {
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

Then('the request is refused with {int}', function (this: BarkWorld, status: number) {
	assert.equal(this.lastStatus, status);
});

Then('the response says {string}', function (this: BarkWorld, text: string) {
	assert.ok(this.lastBody?.includes(text), this.lastBody);
});

// --- feature 004 ---------------------------------------------------------------

Then('every link and form on the page stays inside the CMS', async function (this: BarkWorld) {
	// rel="external" marks a deliberate link to another site (feature 028's release notes);
	// it is still caught if it points at this site outside the CMS path.
	const targets = await this.page!.evaluate(() => [
		...[...document.querySelectorAll('a[href]')]
			.filter((a) => !(a as HTMLAnchorElement).relList.contains('external') || (a as HTMLAnchorElement).origin === location.origin)
			.map((a) => (a as HTMLAnchorElement).href),
		...[...document.querySelectorAll('form')].map((f) => (f as HTMLFormElement).action)
	]);
	assert.ok(targets.length > 0, 'no links found');
	const outside = targets.filter((t) => !t.startsWith(this.baseUrl + '/') && t !== this.baseUrl);
	assert.deepEqual(outside, [], `links leaving ${this.baseUrl}`);
});

Then('the CMS does not answer {string}', async function (this: BarkWorld, path: string) {
	if (!BASE_PATH) return 'skipped'; // at the root every path is the CMS
	const response = await this.page!.request.get(this.origin + path, { maxRedirects: 0 });
	assert.equal(response.status(), 404);
});

const accountMenu = (w: BarkWorld) => w.page!.locator('[data-account-menu]');

When('they open the account menu', async function (this: BarkWorld) {
	await this.page!.locator('[data-rail]').getByRole('button', { name: /^Account/ }).click();
	await accountMenu(this).waitFor({ state: 'visible', timeout: 3000 });
});

Then(
	'the account menu shows {string}, {string} and {string}',
	async function (this: BarkWorld, name: string, login: string, role: string) {
		const text = await accountMenu(this).innerText();
		for (const part of [name, login, role]) assert.ok(text.includes(part), `"${part}" is not in: ${text}`);
	}
);

Then('the account menu is closed', async function (this: BarkWorld) {
	await accountMenu(this).waitFor({ state: 'hidden', timeout: 3000 });
});

// Feature 028: the version of Bark, from its own package.json
const barkVersion = (JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as { version: string }).version;

Then("the page shows Bark's version with a link to its release notes", async function (this: BarkWorld) {
	const line = this.page!.locator('[data-bark-version]').first();
	assert.equal((await line.innerText()).replace(/\s+/g, ' ').trim(), `Bark ${barkVersion} · What’s new`);
	assert.equal(
		await line.getByRole('link', { name: 'What’s new' }).getAttribute('href'),
		`https://github.com/barkhalla/bark-cms/releases/tag/v${barkVersion}`
	);
	assert.ok(await line.isVisible(), 'the version line should be visible');
});

Then("the account menu shows Bark's version", async function (this: BarkWorld) {
	const line = this.page!.locator('[data-account-menu] [data-bark-version]');
	assert.ok(await line.isVisible(), 'the account menu should show the version');
	assert.match(await line.innerText(), new RegExp(`Bark ${barkVersion.replace(/\./g, '\\.')}`));
});

Given('Bark {string} is out', function (this: BarkWorld, version: string) {
	fakeGitHub.latestBark = `v${version}`;
});

Given("Bark's own version is the latest", function (this: BarkWorld) {
	fakeGitHub.latestBark = `v${barkVersion}`;
});

Then('the update notice says {string} and {string}', async function (this: BarkWorld, title: string, tag: string) {
	const notice = this.page!.locator('[data-bark-update]:visible');
	assert.equal(await notice.count(), 1, 'one update notice should be visible');
	const text = (await notice.innerText()).replace(/\s+/g, ' ');
	assert.ok(text.includes(title) && text.includes(tag), text);
	const link = notice.getByRole('link');
	assert.match((await link.getAttribute('href')) ?? '', /^https:\/\/github\.com\/barkhalla\/bark-cms\/releases\/tag\/v/);
});

Then('there is no update notice', async function (this: BarkWorld) {
	assert.equal(await this.page!.locator('[data-bark-update-button], [data-bark-update], [data-update-dot]').count(), 0);
});

Then('the account button says a Bark update is out', async function (this: BarkWorld) {
	const button = this.page!.getByRole('button', { name: /Account, .*, a Bark update is out/ });
	assert.ok(await button.isVisible(), 'the avatar should announce the update');
	assert.equal(await this.page!.locator('[data-update-dot]').count(), 1);
});

// Feature 060
Then('the page links to installing the app {string}', async function (this: BarkWorld, slug: string) {
	const href = await this.page!.getByRole('link', { name: 'Install the app on GitHub' }).getAttribute('href');
	assert.equal(href, `${fakeGitHub.url}/apps/${slug}/installations/new`);
});
