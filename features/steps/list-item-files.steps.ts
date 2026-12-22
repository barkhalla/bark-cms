import assert from 'node:assert/strict';
import { Then, When } from '@cucumber/cucumber';
import { formToUploads, formToValues, structureOp, type FieldValues } from '../../src/lib/server/cms/index';
import type { Field } from '../../src/lib/server/cms/config';
import { KEY, toValues, type Item, type Values } from '../../src/lib/structures';
import { png } from '../support/images';
import type { BarkWorld } from '../support/world';

// Feature 068: files and buttons in every item of a list, not only the first.

/** The form the browser sends for these values: each item's key, then its fields. */
function formOf(fields: Field[], values: Values, form = new FormData(), prefix = '') {
	for (const f of fields) {
		const name = prefix + f.name;
		if (f.type === 'list') {
			for (const item of (values[f.name] as Item[]) ?? []) {
				form.append(name, item[KEY]);
				formOf(f.fields ?? [], item, form, `${name}.${item[KEY]}.`);
			}
		} else if (typeof values[f.name] === 'string') form.append(name, values[f.name] as string);
	}
	return form;
}

async function opened(w: BarkWorld, collection: string, page: string) {
	const entry = (await w.store.getPage(collection, page))!;
	const fields = entry.page.fields;
	return { fields, form: formOf(fields, toValues(fields, entry.data, entry.body)) };
}

const photos = (w: BarkWorld, file: string) =>
	(JSON.parse(w.readText(file)!).questions as { photo: string }[]).map((q) => q.photo).join(', ');

When(
	'the editor saves {string} of {string} with the picture {string} in question {int}',
	async function (this: BarkWorld, page: string, collection: string, name: string, n: number) {
		const { fields, form } = await opened(this, collection, page);
		form.set(`questions.${n - 1}.photo__upload`, new File([png()], name, { type: 'image/png' }));
		this.lastSave = await this.store.savePage(collection, page, formToValues({ fields }, form), undefined, formToUploads({ fields }, form));
		assert.ok(this.lastSave.ok, JSON.stringify(this.lastSave));
	}
);

Then("the questions' photos are {string}", function (this: BarkWorld, list: string) {
	assert.equal(photos(this, 'chapters/july.json'), list);
});

let after: { values: FieldValues } | null = null;

When(
	'the editor presses {string} in question {int} of {string} of {string}',
	async function (this: BarkWorld, op: string, _n: number, page: string, collection: string) {
		const { fields, form } = await opened(this, collection, page);
		form.set('__op', op);
		after = structureOp(fields, form);
		assert.ok(after, 'the button was not taken as a structure button');
	}
);

Then('question {int} has {int} wrong answer(s)', function (this: BarkWorld, n: number, count: number) {
	const question = (after!.values.questions as Item[])[n - 1];
	assert.equal((question.wrong_answers as Item[]).length, count);
});

// --- browser -----------------------------------------------------------------

When('they upload the picture {string} into question {int}', async function (this: BarkWorld, name: string, n: number) {
	await this.page!.locator(`input[name="questions.${n - 1}.photo__upload"]`).setInputFiles({ name, mimeType: 'image/png', buffer: png(n) });
});

Then('the photo of question {int} shows {string}', async function (this: BarkWorld, n: number, name: string) {
	const box = this.page!.locator(`[data-media-field]:has(input[name="questions.${n - 1}.photo"])`);
	const shown = () => box.evaluate((el) => (el.querySelector('[data-media-chosen] .name, [data-media-name]')?.textContent ?? '').trim());
	for (let i = 0; i < 50 && (await shown()) !== name; i++) await this.page!.waitForTimeout(100);
	assert.equal(await shown(), name);
	assert.equal(await box.locator('[data-media-chosen]').count(), 0, 'it still shows the file picked before saving');
});

Then('the file {string} has the photos {string}', function (this: BarkWorld, file: string, list: string) {
	assert.equal(photos(this, file), list);
});
