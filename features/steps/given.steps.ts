import { Given, type DataTable } from '@cucumber/cucumber';
import type { BarkWorld } from '../support/world';

export const DEFAULT_CONFIG = `collections:
  - name: posts
    label: Blog posts
    folder: posts
    fields:
      - { name: title, label: Title, type: string, required: true }
      - { name: date, label: Date, type: date, required: true }
      - { name: draft, label: Draft, type: boolean }
      - { name: body, label: Body, type: markdown }
  - name: pages
    label: Pages
    folder: pages
    fields:
      - { name: title, label: Title, type: string, required: true }
      - { name: body, label: Body, type: markdown }
`;

Given('the default blog configuration', function (this: BarkWorld) {
	this.writeFile('bark.config.yml', DEFAULT_CONFIG);
});

Given('the configuration file contains:', function (this: BarkWorld, yaml: string) {
	this.writeFile('bark.config.yml', yaml);
});

Given(
	'the {string} collection contains:',
	async function (this: BarkWorld, collection: string, table: DataTable) {
		const folder = (await this.store.collection(collection))!.folder;
		for (const { slug, ...data } of table.hashes()) {
			this.writeEntry(folder, slug, data, 'Some text.\n');
		}
	}
);

Given(
	'the file {string} contains malformed frontmatter',
	function (this: BarkWorld, relative: string) {
		this.writeFile(relative, '---\ntitle: [unclosed\n---\nbody\n');
	}
);

Given(
	'the entry {string} also has {string} set to {string}',
	async function (this: BarkWorld, path: string, key: string, value: string) {
		const [collection, slug] = path.split('/');
		const entry = (await this.store.get(collection, slug))!;
		const folder = (await this.store.collection(collection))!.folder;
		this.writeEntry(folder, slug, { ...entry.data, [key]: value }, entry.body);
	}
);
