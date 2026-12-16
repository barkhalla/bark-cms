import assert from 'node:assert/strict';
import { Given, Then, type DataTable } from '@cucumber/cucumber';
import { fromHost, repoSettings, type HostRepo } from '../../src/lib/host.ts';

// Feature 053: what the build wrote into the CMS, and what the CMS runs with
const state = new WeakMap<object, { built: HostRepo | null; run: Record<string, string> }>();
const vars = (table: DataTable) => Object.fromEntries(table.hashes().map(({ variable, value }) => [variable, value]));

Given('the build runs with:', function (table: DataTable) {
	state.set(this, { built: fromHost(vars(table)), run: {} });
});

Given('the CMS runs with:', function (table: DataTable) {
	state.get(this)!.run = vars(table);
});

Then('the CMS edits {string} on {string} in {string}', function (repo: string, branch: string, dir: string) {
	const { built, run } = state.get(this)!;
	assert.deepEqual(repoSettings(run, built), { repo, branch, dir });
});

Then('the CMS has no repository', function () {
	const { built, run } = state.get(this)!;
	assert.equal(repoSettings(run, built), null);
});
