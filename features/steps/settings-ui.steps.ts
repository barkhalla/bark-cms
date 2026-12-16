import assert from 'node:assert/strict';
import { Then, When, type DataTable } from '@cucumber/cucumber';
import type { BarkWorld } from '../support/world';

const row = (w: BarkWorld, label: string) =>
	w.page!.locator('details[data-field]').filter({
		has: w.page!.locator('summary [data-cell="label"]', { hasText: new RegExp(`^${label}$`) })
	});
const editor = (w: BarkWorld, label: string) => row(w, label).locator('[data-editor]');
const dialog = (w: BarkWorld) => w.page!.getByRole('dialog');

async function tableRows(w: BarkWorld) {
	return w.page!.locator('details[data-field] > summary').evaluateAll((rows) =>
		rows.map((r) =>
			['label', 'key', 'type'].map((c) => {
				// what is shown: feature 058's column names for screen readers left out
				const cell = r.querySelector(`[data-cell="${c}"]`)!.cloneNode(true) as HTMLElement;
				cell.querySelectorAll('.visually-hidden').forEach((h) => h.remove());
				return cell.textContent!.trim();
			})
		)
	);
}

Then('they see the sections {string}', async function (this: BarkWorld, list: string) {
	const titles = await this.page!.locator('main section > header h2').allInnerTexts();
	assert.deepEqual(titles.map((t) => t.trim()), list.split(', '));
});

Then('the field table lists:', async function (this: BarkWorld, table: DataTable) {
	assert.deepEqual(await tableRows(this), table.raw());
});

Then(
	'the field table lists {string} with key {string}',
	async function (this: BarkWorld, label: string, key: string) {
		const rows = await tableRows(this);
		assert.ok(rows.some(([l, k]) => l === label && k === key), JSON.stringify(rows));
	}
);

Then('the field table has {string}', async function (this: BarkWorld, label: string) {
	assert.ok((await tableRows(this)).some(([l]) => l === label));
});

Then('the field table has no {string}', async function (this: BarkWorld, label: string) {
	assert.ok(!(await tableRows(this)).some(([l]) => l === label));
});

When('they open the field {string}', async function (this: BarkWorld, label: string) {
	await row(this, label).locator('summary').click();
});

When(
	'they fill in {string} with {string} in the {string} editor',
	async function (this: BarkWorld, field: string, value: string, label: string) {
		await editor(this, label).getByLabel(field, { exact: true }).fill(value);
	}
);

When(
	'they press {string} in the {string} editor',
	async function (this: BarkWorld, button: string, label: string) {
		// Feature 058: the name is what the button shows, then the field: "Save (Date)"
		const shown = button.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
		await editor(this, label).getByRole('button', { name: new RegExp(`^${shown}( \\(.*\\))?$`) }).click();
		await this.page!.waitForLoadState();
	}
);

When(
	'they choose {string} in the {string} editor',
	async function (this: BarkWorld, link: string, label: string) {
		await editor(this, label).getByRole('link', { name: link }).click();
		await this.page!.waitForLoadState();
	}
);

When('they choose {string} in the danger zone', async function (this: BarkWorld, link: string) {
	await this.page!.locator('section[data-danger]').getByRole('link', { name: link }).click();
	await this.page!.waitForLoadState();
});

Then('a dialog asks {string}', async function (this: BarkWorld, question: string) {
	await dialog(this).waitFor({ timeout: 3000 });
	assert.equal((await dialog(this).getByRole('heading').innerText()).trim(), question);
});

Then('the dialog says {string}', async function (this: BarkWorld, text: string) {
	assert.ok((await dialog(this).innerText()).includes(text));
});

When('they choose {string} in the dialog', async function (this: BarkWorld, name: string) {
	const target = dialog(this).getByRole('button', { name, exact: true }).or(
		dialog(this).getByRole('link', { name, exact: true })
	);
	await target.click();
	await this.page!.waitForLoadState();
});

Then('there is no dialog', async function (this: BarkWorld) {
	await this.page!.waitForTimeout(150);
	assert.equal(await dialog(this).count(), 0);
});
