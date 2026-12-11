// Feature 031: Markdown ⇄ ProseMirror, in the browser and on the server alike.
// Each top-level block keeps the text it was read from; writing back uses that
// text for every block nobody changed, so a save without edits is byte for byte.
import MarkdownIt from 'markdown-it';
// the tokens' shape, as both markdown-it's own types and prosemirror-markdown's see it
interface Token {
	type: string;
	markup: string;
	hidden: boolean;
	children: Token[] | null;
}
import { Schema, type Mark, type Node, type NodeSpec } from 'prosemirror-model';
import { MarkdownParser, MarkdownSerializer, MarkdownSerializerState } from 'prosemirror-markdown';

const block = (spec: NodeSpec): NodeSpec => ({ ...spec, attrs: { ...spec.attrs, origin: { default: null }, src: { default: null }, gap: { default: '' } } });

export const schema = new Schema({
	nodes: {
		doc: { content: 'block+', attrs: { tail: { default: '' } } },
		paragraph: block({ content: 'inline*', group: 'block', parseDOM: [{ tag: 'p' }], toDOM: () => ['p', 0] }),
		blockquote: block({ content: 'block+', group: 'block', defining: true, parseDOM: [{ tag: 'blockquote' }], toDOM: () => ['blockquote', 0] }),
		horizontal_rule: block({ group: 'block', attrs: { markup: { default: '---' } }, parseDOM: [{ tag: 'hr' }], toDOM: () => ['hr'] }),
		heading: block({
			content: 'inline*',
			group: 'block',
			defining: true,
			attrs: { level: { default: 2 }, markup: { default: '#' } },
			parseDOM: [1, 2, 3, 4, 5, 6].map((level) => ({ tag: `h${level}`, attrs: { level } })),
			toDOM: (node) => [`h${node.attrs.level}`, 0]
		}),
		bullet_list: block({
			content: 'list_item+',
			group: 'block',
			attrs: { tight: { default: true }, bullet: { default: '-' } },
			parseDOM: [{ tag: 'ul' }],
			toDOM: () => ['ul', 0]
		}),
		ordered_list: block({
			content: 'list_item+',
			group: 'block',
			attrs: { order: { default: 1 }, tight: { default: true }, delim: { default: '.' } },
			parseDOM: [{ tag: 'ol', getAttrs: (dom) => ({ order: Number((dom as HTMLElement).getAttribute('start') ?? 1) }) }],
			toDOM: (node) => ['ol', node.attrs.order === 1 ? {} : { start: node.attrs.order }, 0]
		}),
		list_item: { content: 'block+', defining: true, parseDOM: [{ tag: 'li' }], toDOM: () => ['li', 0] },
		// Anything Bark doesn't show as formatted text: tables, HTML, code, and blocks that wouldn't come back the same
		raw: block({ content: 'text*', marks: '', group: 'block', code: true, defining: true, parseDOM: [{ tag: 'pre', preserveWhitespace: 'full' }], toDOM: () => ['pre', { class: 'bark-raw' }, ['code', 0]] }),
		text: { group: 'inline' },
		image: {
			inline: true,
			group: 'inline',
			draggable: true,
			attrs: { src: {}, alt: { default: null }, title: { default: null } },
			parseDOM: [{ tag: 'img[src]', getAttrs: (dom) => ({ src: (dom as HTMLElement).getAttribute('src'), alt: (dom as HTMLElement).getAttribute('alt'), title: (dom as HTMLElement).getAttribute('title') }) }],
			toDOM: (node) => ['img', { src: node.attrs.src, alt: node.attrs.alt, title: node.attrs.title }]
		},
		footnote: {
			inline: true,
			group: 'inline',
			atom: true,
			attrs: { label: {} },
			parseDOM: [{ tag: 'sup.bark-footnote', getAttrs: (dom) => ({ label: (dom as HTMLElement).dataset.label }) }],
			toDOM: (node) => ['sup', { class: 'bark-footnote', 'data-label': node.attrs.label }, String(node.attrs.label)]
		},
		// A line break inside a paragraph: shown as a space, written as a new line
		soft_break: { inline: true, group: 'inline', selectable: false, parseDOM: [{ tag: 'span.bark-soft' }], toDOM: () => ['span', { class: 'bark-soft' }, ' '] },
		hard_break: { inline: true, group: 'inline', selectable: false, parseDOM: [{ tag: 'br' }], toDOM: () => ['br'] }
	},
	marks: {
		link: {
			attrs: { href: {}, title: { default: null }, auto: { default: false } },
			inclusive: false,
			parseDOM: [{ tag: 'a[href]', getAttrs: (dom) => ({ href: (dom as HTMLElement).getAttribute('href'), title: (dom as HTMLElement).getAttribute('title') }) }],
			toDOM: (mark) => ['a', { href: mark.attrs.href, title: mark.attrs.title, rel: 'noopener' }]
		},
		em: { attrs: { markup: { default: '*' } }, parseDOM: [{ tag: 'i' }, { tag: 'em' }], toDOM: () => ['em'] },
		strong: { attrs: { markup: { default: '**' } }, parseDOM: [{ tag: 'b' }, { tag: 'strong' }], toDOM: () => ['strong'] },
		code: { attrs: { markup: { default: '`' } }, code: true, parseDOM: [{ tag: 'code' }], toDOM: () => ['code'] }
	}
});

const TOP_ATTRS = ['origin', 'src', 'gap'];

// --- reading -------------------------------------------------------------------

function tokenizer() {
	const md = new MarkdownIt('commonmark', { html: true });
	md.enable('table'); // so tables come out as source, not as a paragraph of pipes
	// [^2]: a reference to a source, kept as one piece
	md.inline.ruler.before('link', 'footnote_ref', (state, silent) => {
		if (state.src.charCodeAt(state.pos) !== 0x5b || state.src.charCodeAt(state.pos + 1) !== 0x5e) return false;
		const m = /^\[\^([^\]\s]+)\]/.exec(state.src.slice(state.pos));
		if (!m) return false;
		if (!silent) state.push('footnote_ref', '', 0).meta = { label: m[1] };
		state.pos += m[0].length;
		return true;
	});
	md.renderer.rules.footnote_ref = (tokens, i) => `<sup>${md.utils.escapeHtml(String(tokens[i].meta?.label ?? ''))}</sup>`;
	return md;
}

const md = tokenizer();

function listIsTight(tokens: Token[], i: number) {
	while (++i < tokens.length) if (tokens[i].type !== 'list_item_open') return tokens[i].hidden;
	return false;
}

const parser = new MarkdownParser(schema, md, {
	blockquote: { block: 'blockquote' },
	paragraph: { block: 'paragraph' },
	list_item: { block: 'list_item' },
	bullet_list: { block: 'bullet_list', getAttrs: (tok, tokens, i) => ({ tight: listIsTight(tokens, i), bullet: tok.markup || '-' }) },
	ordered_list: {
		block: 'ordered_list',
		getAttrs: (tok, tokens, i) => ({ order: tok.attrGet('start') === null ? 1 : Number(tok.attrGet('start')), tight: listIsTight(tokens, i), delim: tok.markup || '.' })
	},
	heading: { block: 'heading', getAttrs: (tok) => ({ level: Number(tok.tag.slice(1)), markup: tok.markup.startsWith('#') ? '#' : tok.markup[0] }) },
	hr: { node: 'horizontal_rule', getAttrs: (tok) => ({ markup: tok.markup }) },
	image: { node: 'image', getAttrs: (tok) => ({ src: tok.attrGet('src'), title: tok.attrGet('title') || null, alt: tok.children?.[0]?.content || null }) },
	hardbreak: { node: 'hard_break' },
	softbreak: { node: 'soft_break' },
	footnote_ref: { node: 'footnote', getAttrs: (tok) => ({ label: tok.meta?.label }) },
	em: { mark: 'em', getAttrs: (tok) => ({ markup: tok.markup }) },
	strong: { mark: 'strong', getAttrs: (tok) => ({ markup: tok.markup }) },
	link: { mark: 'link', getAttrs: (tok) => ({ href: tok.attrGet('href'), title: tok.attrGet('title') || null, auto: tok.markup === 'autolink' }) },
	code_inline: { mark: 'code', noCloseToken: true, getAttrs: (tok) => ({ markup: tok.markup }) }
});

/** How a file writes emphasis and lists, so new formatting matches it. */
export interface Style {
	em: string;
	strong: string;
	bullet: string;
}

export interface Parsed {
	doc: Node;
	/** each block's place in the file → the block as read, to tell what changed */
	originals: Map<number, Node>;
	style: Style;
	/** blocks shown as source */
	raw: number;
}

function majority(counts: Record<string, number>, fallback: string) {
	const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
	return best && best[1] > 0 ? best[0] : fallback;
}

/** A block alone, or null if it doesn't read as exactly one block Bark can show and write back. */
function readBlock(text: string): Node | null {
	let doc: Node;
	try {
		doc = parser.parse(text);
	} catch {
		return null; // a token Bark doesn't show: HTML, a table, code
	}
	if (doc.childCount !== 1) return null;
	const node = doc.firstChild!;
	// written out, it must mean what the source meant and read back the same,
	// or editing it could change the page
	try {
		const written = writeBlock(node);
		if (meaning(written) !== meaning(text)) return null;
		const again = parser.parse(written);
		if (again.childCount !== 1 || !sameBlock(again.firstChild!, node)) return null;
	} catch {
		return null;
	}
	return node;
}

function sameBlock(a: Node, b: Node) {
	if (a.type !== b.type || !a.content.eq(b.content)) return false;
	return Object.keys(a.attrs).every((k) => TOP_ATTRS.includes(k) || a.attrs[k] === b.attrs[k]);
}

export function parse(body: string): Parsed {
	const tokens = md.parse(body, {});
	const starts = [0];
	for (let i = 0; i < body.length; i++) if (body[i] === '\n') starts.push(i + 1);
	const offset = (line: number) => (line < starts.length ? starts[line] : body.length);

	const style = { em: { '*': 0, _: 0 }, strong: { '**': 0, __: 0 }, bullet: { '-': 0, '*': 0, '+': 0 } } as Record<string, Record<string, number>>;
	const count = (tok: Token) => {
		if (tok.type === 'em_open' && tok.markup in style.em) style.em[tok.markup]++;
		if (tok.type === 'strong_open' && tok.markup in style.strong) style.strong[tok.markup]++;
		if (tok.type === 'bullet_list_open' && tok.markup in style.bullet) style.bullet[tok.markup]++;
		tok.children?.forEach(count);
	};
	tokens.forEach(count);

	const nodes: Node[] = [];
	const originals = new Map<number, Node>();
	let raw = 0;
	let at = 0; // offset after the previous block
	for (const tok of tokens) {
		if (tok.level !== 0 || tok.nesting === -1 || !tok.map) continue;
		const from = offset(tok.map[0]);
		const to = offset(tok.map[1]);
		if (from < at) continue;
		const src = body.slice(from, to);
		const gap = body.slice(at, from);
		at = to;
		let node = readBlock(src);
		if (!node) {
			raw++;
			const text = src.replace(/\n$/, '');
			node = schema.nodes.raw.create({}, text ? schema.text(text) : null);
		}
		node = node.type.create({ ...node.attrs, origin: nodes.length, src, gap }, node.content, node.marks);
		originals.set(nodes.length, node);
		nodes.push(node);
	}
	if (!nodes.length) {
		// an empty text: one empty paragraph that writes back as nothing
		const empty = schema.nodes.paragraph.create({ origin: 0, src: '', gap: '' });
		originals.set(0, empty);
		nodes.push(empty);
	}
	const tail = body.slice(at);
	// Each block was checked alone; a link to a reference defined elsewhere, or a
	// comment that joins the list above it, only shows in the whole text. Blocks that
	// change what the text means once written out stay as source.
	const rewritten = (only?: number) =>
		serialize(
			schema.nodes.doc.create({ tail }, nodes),
			new Map([...originals].map(([k, n]) => [k, only === undefined || only === k ? n.type.create(n.attrs) : n]))
		);
	const meant = meaning(body);
	if (meaning(rewritten()) !== meant) {
		nodes.forEach((node, i) => {
			if (node.type === schema.nodes.raw || meaning(rewritten(i)) === meant) return;
			const text = (node.attrs.src as string).replace(/\n$/, '');
			nodes[i] = schema.nodes.raw.create({ origin: i, src: node.attrs.src, gap: node.attrs.gap }, text ? schema.text(text) : null);
			originals.set(i, nodes[i]);
			raw++;
		});
	}
	const doc = schema.nodes.doc.create({ tail }, nodes);
	return {
		doc,
		originals,
		raw,
		style: { em: majority(style.em, '*'), strong: majority(style.strong, '**'), bullet: majority(style.bullet, '-') }
	};
}

// --- writing -------------------------------------------------------------------

class State extends MarkdownSerializerState {
	inAutolink = false;
	// Escape only what would otherwise turn into formatting: [^2], [TK: …], ~ and plain brackets stay as typed
	esc(str: string, startOfLine = false) {
		str = str
			.replace(/[`*\\]/g, '\\$&')
			.replace(/_/g, (m, i: number) => (i > 0 && i + 1 < str.length && /\w/.test(str[i - 1]) && /\w/.test(str[i + 1]) ? m : '\\_'))
			.replace(/\]\(/g, '\\](')
			.replace(/<(?=[A-Za-z/!?])/g, '\\<');
		if (startOfLine) str = str.replace(/^(\+[ ]|[-*>]|=+\s*$)/, '\\$&').replace(/^(\s*)(#{1,6})(\s|$)/, '$1\\$2$3').replace(/^(\s*\d+)([.)])(\s)/, '$1\\$2$3');
		return str;
	}
}

const repeat = (s: string, n: number) => s.repeat(Math.max(n, 0));

const serializer = new MarkdownSerializer(
	{
		blockquote: (state, node) => state.wrapBlock('> ', null, node, () => state.renderContent(node)),
		paragraph: (state, node) => {
			state.renderInline(node);
			state.closeBlock(node);
		},
		heading: (state, node) => {
			if (node.attrs.markup === '=' || node.attrs.markup === '-') {
				state.renderInline(node);
				state.ensureNewLine();
				state.write(repeat(node.attrs.markup, Math.max(3, node.textContent.length)));
			} else {
				state.write(repeat('#', node.attrs.level) + ' ');
				state.renderInline(node, false);
			}
			state.closeBlock(node);
		},
		horizontal_rule: (state, node) => {
			state.write(node.attrs.markup || '---');
			state.closeBlock(node);
		},
		bullet_list: (state, node) => state.renderList(node, '  ', () => (node.attrs.bullet || '-') + ' '),
		ordered_list: (state, node) => {
			const start = node.attrs.order ?? 1;
			const width = String(start + node.childCount - 1).length;
			state.renderList(node, repeat(' ', width + 2), (i) => {
				const n = String(start + i);
				return repeat(' ', width - n.length) + n + (node.attrs.delim || '.') + ' ';
			});
		},
		list_item: (state, node) => state.renderContent(node),
		raw: (state, node) => {
			state.text(node.textContent, false);
			state.closeBlock(node);
		},
		image: (state, node) => {
			const title = node.attrs.title ? ` "${String(node.attrs.title).replace(/"/g, '\\"')}"` : '';
			state.text(`![${state.esc(node.attrs.alt || '')}](${String(node.attrs.src).replace(/[()]/g, '\\$&')}${title})`, false);
		},
		footnote: (state, node) => state.text(`[^${node.attrs.label}]`, false),
		soft_break: (state) => state.text('\n', false),
		hard_break: (state, node, parent, index) => {
			for (let i = index + 1; i < parent.childCount; i++) {
				if (parent.child(i).type !== node.type) {
					state.write('\\\n');
					return;
				}
			}
		},
		text: (state, node) => state.text(node.text!, !(state as State).inAutolink)
	},
	{
		em: { open: (_s, mark: Mark) => mark.attrs.markup, close: (_s, mark: Mark) => mark.attrs.markup, mixable: true, expelEnclosingWhitespace: true },
		strong: { open: (_s, mark: Mark) => mark.attrs.markup, close: (_s, mark: Mark) => mark.attrs.markup, mixable: true, expelEnclosingWhitespace: true },
		link: {
			open: (state, mark: Mark) => {
				(state as State).inAutolink = mark.attrs.auto;
				return mark.attrs.auto ? '<' : '[';
			},
			close: (state, mark: Mark) => {
				(state as State).inAutolink = false;
				if (mark.attrs.auto) return '>';
				const title = mark.attrs.title ? ` "${String(mark.attrs.title).replace(/"/g, '\\"')}"` : '';
				return `](${String(mark.attrs.href).replace(/[()"]/g, '\\$&')}${title})`;
			},
			mixable: true
		},
		code: { open: (_s, mark: Mark) => mark.attrs.markup, close: (_s, mark: Mark) => mark.attrs.markup, escape: false }
	}
);

/** One block as Markdown, ending with a new line. */
function writeBlock(node: Node): string {
	const state = new (State as unknown as new (...a: unknown[]) => State & { out: string })(serializer.nodes, serializer.marks, {});
	state.renderContent(schema.nodes.doc.create({}, node));
	return state.out.replace(/\n*$/, '\n');
}

/**
 * The document as Markdown. Blocks equal to what was read are written as they
 * were; the others are written out again, after a blank line unless they keep
 * the place they came from.
 */
export function serialize(doc: Node, originals: Map<number, Node>): string {
	let out = '';
	const used = new Set<number>();
	doc.forEach((node) => {
		const src = node.attrs.src as string | null;
		const origin = node.attrs.origin as number | null;
		const original = origin !== null ? originals.get(origin) : undefined;
		const first = origin !== null && !used.has(origin);
		if (origin !== null) used.add(origin);
		if (first && original && node.eq(original)) {
			out += node.attrs.gap + src;
			return;
		}
		// a block split in two copies its origin: only the first keeps its place
		const keeps = first && original && original.type === node.type;
		const gap = keeps ? node.attrs.gap : out === '' ? '' : '\n';
		// a list counts its trailing blank lines as its own: keep them, or the next block joins it
		const after = keeps ? src!.slice(src!.replace(/\s+$/, '').length + 1) : '';
		out += gap + (node.type === schema.nodes.raw ? node.textContent.replace(/\n?$/, '\n') : writeBlock(node)) + after;
	});
	return out + doc.attrs.tail;
}

/**
 * The HTML a Markdown text renders to, to compare two texts by what they mean.
 * `**[a](b)**` and `[**a**](b)` look the same, so nested bold, italic and links compare equal in any order.
 */
export function meaning(body: string) {
	let html = md.render(body).trimEnd();
	let before;
	do {
		before = html;
		html = html
			.replace(/<(strong|em)><a ([^>]*)>([^<]*)<\/a><\/\1>/g, '<a $2><$1>$3</$1></a>')
			.replace(/<strong><em>([^<]*)<\/em><\/strong>/g, '<em><strong>$1</strong></em>')
			.replace(/<\/(strong|em)><\1>/g, '');
	} while (html !== before);
	return html;
}

/** What the editor would write if every block had been edited: must mean the same. */
export function rewriteAll(body: string): string {
	const { doc, originals } = parse(body);
	const changed = new Map([...originals].map(([at, node]) => [at, node.type.create(node.attrs)]));
	return serialize(doc, changed);
}

/** What the editor would write for a text nobody changed: must be the same text. */
export function roundTrip(body: string): string {
	const { doc, originals } = parse(body);
	return serialize(doc, originals);
}
