import assert from 'node:assert/strict';
import { Then, When } from '@cucumber/cucumber';
import { formToUploads, formToValues } from '../../src/lib/server/cms/index';
import type { BarkWorld } from '../support/world';

// Feature 038: a private bucket.

When(
	'the editor saves {string} of {string} with the file {string} in {string}',
	async function (this: BarkWorld, slug: string, name: string, file: string, field: string) {
		const collection = (await this.store.collection(name))!;
		const form = await this.formFor(name, { [field]: '' }, slug);
		form.set(`${field}__upload`, new File([Buffer.from('PK\x03\x04 fake zip')], file, { type: 'application/zip' }));
		const entry = (await this.store.get(name, slug))!;
		this.lastSave = await this.store.update(name, slug, formToValues(collection, form), entry.sha, formToUploads(collection, form));
	}
);

When('they attach the zip {string} to {string}', async function (this: BarkWorld, name: string, label: string) {
	await this.page!.getByLabel(label, { exact: true }).setInputFiles({ name, mimeType: 'application/zip', buffer: Buffer.from('PK\x03\x04 fake zip') });
});

Then('the page shows no images or media from {string}', async function (this: BarkWorld, origin: string) {
	const res = await this.page!.request.get(this.page!.url());
	const csp = res.headers()['content-security-policy'] ?? '';
	for (const directive of ['img-src', 'media-src']) {
		const value = csp.split(';').find((d) => d.trim().startsWith(directive)) ?? '';
		assert.ok(!value.includes(origin), `${directive} allows ${origin}: ${csp}`);
	}
	assert.equal(await this.page!.locator('main audio, main [data-media-name] img').count(), 0);
});
