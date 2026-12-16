/**
 * Feature 057 (#76): what makes a published text harder to use, found for sure
 * in its Markdown. Nothing here judges whether a text describes a picture well.
 * Lines count from the start of the text; code blocks are skipped.
 */

/** Link texts that say nothing about where they go, in the languages Bark speaks */
const VAGUE = new Set([
	// English
	'here', 'click here', 'click', 'this', 'this link', 'link', 'more', 'read more', 'learn more', 'more info', 'go', 'see here',
	// Spanish
	'aquí', 'aqui', 'haz clic aquí', 'haz click aquí', 'pincha aquí', 'clic aquí', 'click aquí', 'este enlace', 'enlace', 'más', 'leer más', 'ver más', 'más información',
	// German
	'hier', 'klicken sie hier', 'klick hier', 'hier klicken', 'dieser link', 'mehr', 'weiterlesen', 'mehr erfahren', 'mehr infos'
]);

const ADDRESS = /^(https?:\/\/|www\.)\S+$/i;

export function markdownNotes(text: string): { line: number; note: string }[] {
	const found: { line: number; note: string }[] = [];
	let fence: string | null = null;
	let level = 1; // the page title
	text.split(/\r?\n/).forEach((raw, i) => {
		const line = i + 1;
		const f = /^\s{0,3}(`{3,}|~{3,})/.exec(raw);
		if (f) {
			if (!fence) fence = f[1][0];
			else if (f[1][0] === fence) fence = null;
			return;
		}
		if (fence) return;
		const h = /^\s{0,3}(#{1,6})\s+\S/.exec(raw);
		if (h) {
			const n = h[1].length;
			if (n === 1) found.push({ line, note: 'a level-1 heading inside the text; the page title is already one' });
			else if (n > level + 1) found.push({ line, note: `a level-${n} heading after level ${level}` });
			level = n;
		}
		const code = raw.replace(/`[^`]*`/g, '');
		for (const m of code.matchAll(/!\[([^\]]*)\]\([^)]*\)/g)) if (!m[1].trim()) found.push({ line, note: 'an image without alternative text' });
		for (const m of code.matchAll(/<img\b[^>]*>/gi)) if (!/\balt\s*=/i.test(m[0])) found.push({ line, note: 'an image without alternative text' });
		for (const m of code.matchAll(/(?<!!)\[([^\]]*)\]\([^)]*\)/g)) {
			const said = m[1].replace(/[*_`]/g, '').trim();
			const plain = said.toLowerCase().replace(/[.:!?…→»]+$/u, '').trim();
			if (!said || VAGUE.has(plain) || ADDRESS.test(said)) found.push({ line, note: `the link “${said}” doesn't say where it goes` });
		}
	});
	return found;
}
