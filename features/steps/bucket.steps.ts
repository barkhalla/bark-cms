import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { Given, Then, When, type DataTable } from '@cucumber/cucumber';
import { formToUploads, formToValues } from '../../src/lib/server/cms/index';
import { fakeS3 } from '../support/fake-s3';
import type { BarkWorld } from '../support/world';

// Feature 025: big files in an S3-compatible bucket.

async function saveWith(w: BarkWorld, page: string, collection: string, table: DataTable, path: string, file: File) {
	const fields = (await w.store.page(collection, page))!.page.fields;
	const form = new FormData();
	for (const [name, value] of table.raw()) form.append(name, value);
	form.set(path, '');
	form.set(`${path}__upload`, file);
	w.lastSave = await w.store.savePage(collection, page, formToValues({ fields }, form), undefined, formToUploads({ fields }, form));
}

When(
	'the editor saves the page {string} of {string} with a {int} MB file {string} in {string}:',
	async function (this: BarkWorld, page: string, collection: string, size: number, name: string, path: string, table: DataTable) {
		await saveWith(this, page, collection, table, path, new File([Buffer.alloc(size * 1024 * 1024)], name, { type: 'audio/wav' }));
	}
);

Given('the bucket has a file {string}', function (key: string) {
	fakeS3.objects.set(key, { body: Buffer.from('x'), type: 'audio/mpeg' });
});

Given('the bucket refuses uploads', function () {
	fakeS3.refuse = 403;
});

Then('the bucket has {string}', function (key: string) {
	assert.ok(fakeS3.objects.has(key), `the bucket has: ${[...fakeS3.objects.keys()].join(', ')}`);
});

Then('nothing was added to {string}', function (this: BarkWorld, folder: string) {
	const dir = join(this.root, folder);
	assert.ok(!existsSync(dir) || readdirSync(dir).length === 0);
});

Then('the save fails with an error starting {string}', function (this: BarkWorld, start: string) {
	assert.ok(this.lastSave && !this.lastSave.ok, 'the save should have failed');
	assert.ok(Object.values(this.lastSave.errors).some((e) => e.startsWith(start)), JSON.stringify(this.lastSave.errors));
});

let link: { url: string; headers: Record<string, string>; value: string };

When('the editor asks for an upload link for {string}', async function (this: BarkWorld, name: string) {
	const bucket = await this.store.bucket();
	const key = await bucket.freeKey(name);
	link = { ...bucket.presignPut(key, 'audio/wav'), value: bucket.valueOf(key) };
});

When('the browser uploads the file to that link', async function () {
	const res = await fetch(link.url, { method: 'PUT', headers: link.headers, body: 'RIFF fake wav' });
	assert.equal(res.status, 200);
});

Then("the link's public address is {string}", function (url: string) {
	assert.equal(link.value, url);
});

// Feature 038: what the field stores after the upload (a key, for a private bucket)
Then('the field gets {string}', function (value: string) {
	assert.equal(link.value, value);
});

// --- browser --------------------------------------------------------------

When('they attach the song {string} to {string}', async function (this: BarkWorld, name: string, label: string) {
	await this.page!.getByLabel(label, { exact: true }).setInputFiles({ name, mimeType: 'audio/mpeg', buffer: Buffer.from('ID3\x03\x00 fake audio') });
});

Then('the page may upload to {string}', async function (this: BarkWorld, origin: string) {
	const res = await this.page!.request.get(this.page!.url());
	const csp = res.headers()['content-security-policy'] ?? '';
	assert.match(csp, new RegExp(`connect-src [^;]*${origin.replace(/[.:/]/g, '\\$&')}`), csp);
});

Then('soon the page shows {string}', async function (this: BarkWorld, text: string) {
	await this.page!.locator('main').getByText(text, { exact: false }).first().waitFor({ timeout: 5000 });
});
