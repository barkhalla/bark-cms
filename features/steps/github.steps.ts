import assert from 'node:assert/strict';
import { Given, Then } from '@cucumber/cucumber';
import { serializeMarkdown } from '../../src/lib/server/cms/index';
import { fakeGitHub, type FakeUser } from '../support/fake-github';
import type { HuginWorld } from '../support/world';

Given(
	'the GitHub user {string} named {string} has the {string} role',
	function (this: HuginWorld, login: string, name: string, role: FakeUser['role']) {
		fakeGitHub.addUser({ login, name, role });
	}
);

Given('{string} is the signed-in person', function (this: HuginWorld, login: string) {
	this.actor = login;
});

Given(
	'the editor opened {string} in {string}',
	async function (this: HuginWorld, slug: string, collection: string) {
		const entry = await this.store.get(collection, slug);
		this.loadedSha[`${collection}/${slug}`] = entry!.sha;
	}
);

Given(
	'someone else changes the title of {string} to {string}',
	function (this: HuginWorld, path: string, title: string) {
		const relative = `${path}.md`;
		const { data, body } = this.readEntryFile(relative);
		this.writeFile(relative, serializeMarkdown({ ...data, title }, body));
	}
);

// Regex: the commit messages contain double quotes.
Then(
	/^the latest change to "([^"]+)" is ['"](.*)['"] by "([^"]+)"$/,
	function (this: HuginWorld, path: string, message: string, author: string) {
		const [latest] = fakeGitHub.history(path);
		assert.ok(latest, `no commits for ${path}`);
		assert.equal(latest.message, message);
		assert.equal(latest.author, author);
	}
);

Then(
	'the {string} folder has {int} file(s)',
	function (this: HuginWorld, folder: string, count: number) {
		assert.equal(this.listDir(folder).length, count);
	}
);

Then('the configuration has no collection {string}', async function (this: HuginWorld, name: string) {
	assert.equal(await this.store.collection(name), undefined);
});
