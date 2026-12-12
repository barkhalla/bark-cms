import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { Bucket } from '../../src/lib/server/cms/bucket';
import { SealedBucketBackend, type Editor } from '../../src/lib/server/presence';
import { FAKE_S3_KEY, fakeS3 } from '../support/fake-s3';
import type { BarkWorld } from '../support/world';

// Feature 037: presence records in the bucket. Each "instance" is a fresh
// backend, as a fresh serverless function would have.

type HostsWorld = BarkWorld & { secret?: string };

const bucket = () =>
	new Bucket(
		{ endpoint: fakeS3.endpoint, bucket: 'media', region: 'auto', publicUrl: 'https://m.example.com', prefix: '', maxSize: 1e9 },
		{ accessKeyId: FAKE_S3_KEY, secretAccessKey: 'test-secret' }
	);
const instance = (secret: string) => new SealedBucketBackend(bucket(), secret);
const editor = (login: string, at = Date.now()): Editor => ({ login, name: login, avatar: null, at });
const fresh = (editors: Editor[]) => editors.filter((e) => Date.now() - e.at < 2 * 60_000);

Given('a media bucket on the fake S3 with the session secret {string}', function (this: HostsWorld, secret: string) {
	this.secret = secret;
});

When(/^"([^"]+)" opens "([^"]+)" on one instance$/, async function (this: HostsWorld, login: string, key: string) {
	await instance(this.secret!).set(key, [editor(login)]);
});

Given('{string} opened {string} {int} minutes ago', async function (this: HostsWorld, login: string, key: string, min: number) {
	await instance(this.secret!).set(key, [editor(login, Date.now() - min * 60_000)]);
});

When('{string} closes {string} on another instance', async function (this: HostsWorld, login: string, key: string) {
	const b = instance(this.secret!);
	await b.set(key, (await b.get(key)).filter((e) => e.login !== login));
});

Then('another instance sees {string} editing {string}', async function (this: HostsWorld, login: string, key: string) {
	assert.deepEqual(fresh(await instance(this.secret!).get(key)).map((e) => e.login), [login]);
});

Then('another instance lists {string} editing in {string}', async function (this: HostsWorld, login: string, collection: string) {
	const b = instance(this.secret!);
	const keys = await b.keys(`${collection}/`);
	assert.equal(keys.length, 1);
	assert.deepEqual((await b.get(keys[0])).map((e) => e.login), [login]);
});

Then('another instance lists nobody editing in {string}', async function (this: HostsWorld, collection: string) {
	assert.deepEqual(await instance(this.secret!).keys(`${collection}/`), []);
});

Then('an instance with the session secret {string} sees nobody editing {string}', async function (secret: string, key: string) {
	assert.deepEqual(await instance(secret).get(key), []);
});

Then('the bucket holds {int} record(s) under {string}', function (n: number, prefix: string) {
	assert.equal([...fakeS3.objects.keys()].filter((k) => k.startsWith(prefix)).length, n);
});

Then('no record in the bucket mentions {string}, {string} or {string}', function (a: string, b: string, c: string) {
	const words = [a, b, c];
	for (const [key, { body }] of fakeS3.objects) {
		const seen = `${key}\n${body.toString('utf8')}\n${Buffer.from(body.toString('utf8'), 'base64').toString('latin1')}`;
		for (const w of words) assert.ok(!seen.includes(w), `${key} mentions ${w}`);
	}
});
