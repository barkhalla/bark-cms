// The example site's whole "framework": read Markdown, write HTML.
// Note what's NOT here: no import from Bark. The site only knows the files.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

const CONTENT = 'src/content';

/** Every .md in a collection folder → { slug, ...frontmatter, body } */
function read(folder) {
	const dir = join(CONTENT, folder);
	return readdirSync(dir)
		.filter((f) => f.endsWith('.md'))
		.map((file) => {
			const text = readFileSync(join(dir, file), 'utf8');
			const [, yaml = '', body = text] = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/) ?? [];
			return { slug: file.slice(0, -3), ...parse(yaml), body };
		});
}

const posts = read('posts')
	.filter((p) => !p.draft)
	.sort((a, b) => String(b.date).localeCompare(String(a.date)));
const characters = read('characters');

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const html = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Barkhalla (example)</title>
<body style="font-family: Georgia, serif; max-width: 36rem; margin: 3rem auto">
<h1>Barkhalla Studios</h1>
<h2>News</h2>
<ul>${posts.map((p) => `<li>${esc(p.date)} — ${esc(p.title)}</li>`).join('')}</ul>
<h2>Characters</h2>
<ul>${characters.map((c) => `<li><strong>${esc(c.title)}</strong> — ${esc(c.role)}</li>`).join('')}</ul>
<p><a href="/admin">Edit in Bark</a></p>
<script src="/admin/live-reload.js" defer></script>
</body>
</html>
`;

mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html);
console.log(`[site] ${posts.length} posts, ${characters.length} characters → dist/index.html`);
