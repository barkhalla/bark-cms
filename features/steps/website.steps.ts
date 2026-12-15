import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Given, Then, When } from '@cucumber/cucumber';
import { formatReleaseDate, latestRelease, newerOf, type Release } from '../../website/src/lib/release';
import type { BarkWorld } from '../support/world';

// Feature 048: Bark's website. The archive scenario packs the working tree the
// way GitHub's tarballs do (git archive honours export-ignore); the release
// scenarios run the website's own release code against a stand-in fetch.

type WebsiteWorld = BarkWorld & { archive?: string[]; inTree?: string[]; answer?: () => Promise<Response>; release?: Release; label?: string; built?: string };

When('the repository is packed the way GitHub serves it to installs', function (this: WebsiteWorld) {
	// A commit of the working tree, so uncommitted .gitattributes changes count too.
	const index = join(tmpdir(), `bark-archive-${process.pid}.index`);
	const env = { ...process.env, GIT_INDEX_FILE: index };
	try {
		execFileSync('git', ['read-tree', 'HEAD'], { env });
		execFileSync('git', ['add', '-A', '--', '.'], { env });
		const tree = execFileSync('git', ['write-tree'], { env, encoding: 'utf8' }).trim();
		this.inTree = execFileSync('git', ['ls-tree', '--name-only', tree], { encoding: 'utf8' }).split('\n');
		// No --worktree-attributes: like GitHub, only the committed .gitattributes counts.
		const out = execFileSync('git', ['archive', tree], { maxBuffer: 1 << 30 });
		this.archive = execFileSync('tar', ['-t'], { input: out, maxBuffer: 1 << 30, encoding: 'utf8' }).split('\n').filter(Boolean);
	} finally {
		rmSync(index, { force: true });
	}
});

Then('the archive has no {string} folder', function (this: WebsiteWorld, folder: string) {
	assert.ok(this.archive!.length > 0, 'the archive is empty');
	assert.ok(this.inTree!.includes(folder.replace(/\/$/, '')), `the repository has no ${folder} to leave out`);
	const inside = this.archive!.filter((p) => p.startsWith(folder));
	assert.deepEqual(inside.slice(0, 5), [], `${inside.length} paths under ${folder}`);
});

Then('the archive has everything package.json lists in {string}', function (this: WebsiteWorld, key: string) {
	const files: string[] = JSON.parse(readFileSync('package.json', 'utf8'))[key];
	for (const f of files) assert.ok(this.archive!.some((p) => p === f || p.startsWith(f.replace(/\/?$/, '/'))), `${f} is missing from the archive`);
});

const json = (status: number, body: unknown) => async () => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

Given("GitHub's latest release is {string}, published {string}", function (this: WebsiteWorld, tag: string, at: string) {
	this.answer = json(200, { tag_name: tag, published_at: at, html_url: `https://github.com/barkhalla/bark-cms/releases/tag/${tag}` });
});

Given(/^GitHub answers the latest release with (an error 403|no connection|a missing tag|the tag "draft")$/, function (this: WebsiteWorld, answer: string) {
	this.answer = {
		'an error 403': json(403, { message: 'API rate limit exceeded' }),
		'no connection': async () => {
			throw new TypeError('fetch failed');
		},
		'a missing tag': json(200, { published_at: '2026-12-15T18:02:11Z' }),
		'the tag "draft"': json(200, { tag_name: 'draft', published_at: '2026-12-15T18:02:11Z' })
	}[answer];
});

When('the website reads the latest release, with {string} in package.json', async function (this: WebsiteWorld, version: string) {
	const answer = this.answer!;
	this.release = await latestRelease((() => answer()) as unknown as typeof fetch, version);
	this.label = this.release.version;
});

Then('the label is {string}', function (this: WebsiteWorld, label: string) {
	assert.equal(this.label, label);
});

Then('the release date is {string}', function (this: WebsiteWorld, date: string) {
	assert.equal(formatReleaseDate(this.release!.date), date);
});

Then('the release link ends with {string}', function (this: WebsiteWorld, end: string) {
	assert.ok(this.release!.url.endsWith(end), this.release!.url);
});

Then('there is no release date', function (this: WebsiteWorld) {
	assert.equal(this.release!.date, null);
	assert.equal(formatReleaseDate(this.release!.date), '');
});

Given('the page was built with {string}', function (this: WebsiteWorld, tag: string) {
	this.built = tag;
});

When('the browser hears that the latest release is {string}', function (this: WebsiteWorld, tag: string) {
	this.label = newerOf(this.built!, tag);
});
