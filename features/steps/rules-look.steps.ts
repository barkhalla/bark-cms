import assert from 'node:assert/strict';
import { Then, When, type DataTable } from '@cucumber/cucumber';
import { rulesView } from '../../src/lib/rules';
import { toValues, type Item } from '../../src/lib/structures';
import type { BarkWorld } from '../support/world';

// Feature 061: a list shown as rules. The view is built from the stored entry,
// the way the entry page builds it.

async function open(w: BarkWorld, path: string, fieldName: string) {
	const [collection, slug] = path.split('/');
	const fields = (await w.store.collection(collection))!.fields;
	const entry = (await w.store.get(collection, slug))!;
	const field = fields.find((f) => f.name === fieldName)!;
	const values = toValues(fields, entry.data);
	return { collection, slug, entry, fields, field, values, view: rulesView(field, values[fieldName] as Item[]) };
}

Then('the rules of {string} in {string} read:', async function (this: BarkWorld, field: string, path: string, table: DataTable) {
	const { view } = await open(this, path, field);
	const rows = view.rows.map((r) => [String(r.n), r.conditions.flatMap((c) => c.values.map((v) => v.label)).join(', ') || 'always', r.summary]);
	assert.deepEqual(rows, table.raw());
});

Then('what applies when in {string} of {string} is:', async function (this: BarkWorld, field: string, path: string, table: DataTable) {
	const { view } = await open(this, path, field);
	assert.ok(view.table, 'there is no table');
	const shown = [
		['', ...view.table.columns.map((c) => c.label)],
		...view.table.rows.map((row) => [row.label, ...row.cells.map((cell) => cell.rules.join(' → ') || '—')])
	];
	assert.deepEqual(shown, table.raw());
});

Then('rule {int} of {string} in {string} never applies', async function (this: BarkWorld, n: number, field: string, path: string) {
	const { view } = await open(this, path, field);
	assert.ok(view.rows[n - 1].never, JSON.stringify(view.rows.map((r) => r.never)));
});

Then('rule {int} of {string} in {string} has no warning', async function (this: BarkWorld, n: number, field: string, path: string) {
	const { view } = await open(this, path, field);
	assert.equal(view.rows[n - 1].never, false);
});

Then('no rule of {string} in {string} never applies', async function (this: BarkWorld, field: string, path: string) {
	const { view } = await open(this, path, field);
	assert.deepEqual(view.rows.filter((r) => r.never).map((r) => r.n), []);
});

When('the editor moves rule {int} of {string} in {string} up and saves', async function (this: BarkWorld, n: number, field: string, path: string) {
	const { collection, slug, entry, values } = await open(this, path, field);
	const items = values[field] as Item[];
	[items[n - 2], items[n - 1]] = [items[n - 1], items[n - 2]];
	this.lastSave = await this.store.update(collection, slug, values, entry.sha);
});
