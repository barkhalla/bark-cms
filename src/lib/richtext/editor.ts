// Feature 031: the formatted editor for markdown fields. Loaded only on pages that have one.
import { baseKeymap, chainCommands, exitCode, lift, setBlockType, toggleMark, wrapIn } from 'prosemirror-commands';
import { history, redo, undo } from 'prosemirror-history';
import { InputRule, inputRules, textblockTypeInputRule, wrappingInputRule } from 'prosemirror-inputrules';
import { keymap } from 'prosemirror-keymap';
import { DOMParser as PMDOMParser, Fragment, Slice, type MarkType, type Node, type NodeType } from 'prosemirror-model';
import { liftListItem, sinkListItem, splitListItem, wrapInList } from 'prosemirror-schema-list';
import { EditorState, Plugin, type Command, type Transaction } from 'prosemirror-state';
import { Decoration, DecorationSet, EditorView } from 'prosemirror-view';
import { parse, schema, serialize, type Style } from './markdown.ts';
import { close, next, openAt, refresh, writingPlugin, type WritingOptions } from './writing.ts';

const { nodes, marks } = schema;

export interface Active {
	strong: boolean;
	em: boolean;
	link: boolean;
	heading: number;
	quote: boolean;
	bullet: boolean;
	ordered: boolean;
}

export interface Editor {
	run(name: CommandName, arg?: string): void;
	/** after the text box was edited directly */
	setMarkdown(markdown: string): void;
	focus(): void;
	destroy(): void;
	/** Feature 045: the writing patterns' tip */
	patterns: { open(index: number): void; next(): void; close(): void; refresh(): void };
}

export type CommandName = 'strong' | 'em' | 'link' | 'unlink' | 'heading' | 'paragraph' | 'quote' | 'bullet' | 'ordered' | 'footnote' | 'undo' | 'redo';

// [TK: …] gaps stand out while writing
const gaps = new Plugin({
	props: {
		decorations(state) {
			const found: Decoration[] = [];
			state.doc.descendants((node, pos) => {
				if (!node.isText) return;
				for (const m of node.text!.matchAll(/\[TK\b[^\]]*\]?/g)) {
					found.push(Decoration.inline(pos + m.index!, pos + m.index! + m[0].length, { class: 'bark-tk' }));
				}
			});
			return DecorationSet.create(state.doc, found);
		}
	}
});

function markActive(state: EditorState, type: MarkType) {
	const { from, $from, to, empty } = state.selection;
	return empty ? !!type.isInSet(state.storedMarks || $from.marks()) : state.doc.rangeHasMark(from, to, type);
}

function inside(state: EditorState, type: NodeType) {
	const { $from } = state.selection;
	for (let d = $from.depth; d > 0; d--) if ($from.node(d).type === type) return $from.node(d);
	return null;
}

function activeOf(state: EditorState): Active {
	const parent = state.selection.$from.parent;
	return {
		strong: markActive(state, marks.strong),
		em: markActive(state, marks.em),
		link: markActive(state, marks.link),
		heading: parent.type === nodes.heading ? parent.attrs.level : 0,
		quote: !!inside(state, nodes.blockquote),
		bullet: !!inside(state, nodes.bullet_list),
		ordered: !!inside(state, nodes.ordered_list)
	};
}

/** Paragraphs that came from Google Docs or Word: bold only where it is bold */
function cleanPaste(): Plugin {
	return new Plugin({
		props: {
			transformPastedHTML: (html) =>
				html
					.replace(/<b\b[^>]*font-weight:\s*normal[^>]*>/gi, '<span>')
					.replace(/<span\b[^>]*font-weight:\s*(700|bold)[^>]*>([\s\S]*?)<\/span>/gi, '<strong>$2</strong>')
					.replace(/<span\b[^>]*font-style:\s*italic[^>]*>([\s\S]*?)<\/span>/gi, '<em>$1</em>')
		}
	});
}

/** Feature 033: pasted paragraphs, headings and lists become one line of text */
function oneParagraph(): Plugin {
	return new Plugin({
		props: {
			transformPasted(slice) {
				const inline: Node[] = [];
				slice.content.descendants((node) => {
					if (!node.isTextblock) return true;
					if (inline.length) inline.push(schema.text(' '));
					node.forEach((child) => inline.push(child.type === nodes.hard_break ? schema.text(' ') : child));
					return false;
				});
				if (!inline.length) return slice;
				return new Slice(Fragment.from(nodes.paragraph.create(null, inline)), 1, 1);
			}
		}
	});
}

export function createEditor(
	host: HTMLElement,
	markdown: string,
	options: {
		label: string;
		inline?: boolean;
		onChange: (markdown: string) => void;
		onActive: (active: Active) => void;
		writing?: WritingOptions;
		/** Feature 046: the text's language and direction */
		lang?: string;
		dir?: 'ltr' | 'rtl' | 'auto';
	}
): Editor {
	let parsed = parse(markdown);
	// a text that ended without a newline (a JSON value, say) keeps ending without one
	let bare = markdown !== '' && !markdown.endsWith('\n');
	const out = (doc: Node) => {
		const text = serialize(doc, parsed.originals);
		return bare ? text.replace(/\n+$/, '') : text;
	};
	let style: Style = parsed.style;
	const strong = () => marks.strong.create({ markup: style.strong });
	const em = () => marks.em.create({ markup: style.em });

	const toggle = (type: MarkType, make: () => ReturnType<MarkType['create']>): Command => toggleMark(type, make().attrs);
	const list = (type: NodeType): Command => (state, dispatch) => {
		const current = inside(state, type);
		if (current) return liftListItem(nodes.list_item)(state, dispatch);
		return wrapInList(type, type === nodes.bullet_list ? { bullet: style.bullet } : {})(state, dispatch);
	};
	const footnote: Command = (state, dispatch) => {
		let next = 1;
		state.doc.descendants((n) => {
			if (n.type === nodes.footnote && /^\d+$/.test(n.attrs.label)) next = Math.max(next, Number(n.attrs.label) + 1);
		});
		dispatch?.(state.tr.replaceSelectionWith(nodes.footnote.create({ label: String(next) })).scrollIntoView());
		return true;
	};

	const rules = inputRules({
		rules: options.inline ? [] : [
			textblockTypeInputRule(/^(#{2,4})\s$/, nodes.heading, (m) => ({ level: m[1].length })),
			wrappingInputRule(/^\s*>\s$/, nodes.blockquote),
			wrappingInputRule(/^\s*([-+*])\s$/, nodes.bullet_list, (m) => ({ bullet: m[1] })),
			wrappingInputRule(/^(\d+)([.)])\s$/, nodes.ordered_list, (m) => ({ order: Number(m[1]), delim: m[2] }), (m, node) => node.childCount + node.attrs.order === Number(m[1])),
			new InputRule(/\[\^(\d+)\]$/, (state, m, start, end) => state.tr.replaceWith(start, end, nodes.footnote.create({ label: m[1] })))
		]
	});

	const keys = keymap({
		'Mod-z': undo,
		'Shift-Mod-z': redo,
		'Mod-y': redo,
		'Mod-b': toggle(marks.strong, strong),
		'Mod-i': toggle(marks.em, em),
		'Mod-k': () => {
			host.dispatchEvent(new CustomEvent('bark-link'));
			return true;
		},
		'Shift-Enter': chainCommands(exitCode, (state, dispatch) => {
			dispatch?.(state.tr.replaceSelectionWith(nodes.hard_break.create()).scrollIntoView());
			return true;
		}),
		// Feature 033: a short text stays one paragraph
		...(options.inline ? { Enter: () => true, 'Shift-Enter': () => true, 'Mod-Enter': () => true } : { Enter: splitListItem(nodes.list_item) }),
		Tab: sinkListItem(nodes.list_item),
		'Shift-Tab': liftListItem(nodes.list_item)
	});

	// its key handlers (Esc, Alt+Enter) go before the editor's own
	const writing = options.writing ? writingPlugin(options.writing) : null;
	const make = (doc: Node) =>
		EditorState.create({ doc, plugins: [...(writing ? [writing] : []), rules, keys, keymap(baseKeymap), history(), gaps, cleanPaste(), ...(options.inline ? [oneParagraph()] : [])] });

	const view = new EditorView(host, {
		state: make(parsed.doc),
		attributes: {
			class: options.inline ? 'bark-prose inline' : 'bark-prose',
			role: 'textbox',
			'aria-multiline': options.inline ? 'false' : 'true',
			'aria-label': options.label,
			spellcheck: 'true',
			dir: options.dir ?? 'auto',
			...(options.lang ? { lang: options.lang } : {})
		},
		clipboardParser: PMDOMParser.fromSchema(schema),
		dispatchTransaction(tr: Transaction) {
			const state = view.state.apply(tr);
			view.updateState(state);
			if (tr.docChanged) options.onChange(out(state.doc));
			options.onActive(activeOf(state));
		}
	});
	options.onActive(activeOf(view.state));

	const commands: Record<CommandName, (arg?: string) => Command> = {
		strong: () => toggle(marks.strong, strong),
		em: () => toggle(marks.em, em),
		link: (href) => (state, dispatch) => {
			if (!href) return false;
			const { from, to, empty } = state.selection;
			if (empty) {
				dispatch?.(state.tr.insertText(href, from).addMark(from, from + href.length, marks.link.create({ href })));
				return true;
			}
			dispatch?.(state.tr.removeMark(from, to, marks.link).addMark(from, to, marks.link.create({ href })));
			return true;
		},
		unlink: () => (state, dispatch) => {
			const { from, to } = state.selection;
			dispatch?.(state.tr.removeMark(from, to, marks.link));
			return true;
		},
		heading: (level) => setBlockType(nodes.heading, { level: Number(level ?? 2) }),
		paragraph: () => setBlockType(nodes.paragraph),
		quote: () => (state, dispatch) => (inside(state, nodes.blockquote) ? lift(state, dispatch) : wrapIn(nodes.blockquote)(state, dispatch)),
		bullet: () => list(nodes.bullet_list),
		ordered: () => list(nodes.ordered_list),
		footnote: () => footnote,
		undo: () => undo,
		redo: () => redo
	};

	return {
		run(name, arg) {
			commands[name](arg)(view.state, view.dispatch);
			view.focus();
		},
		setMarkdown(next) {
			parsed = parse(next);
			bare = next !== '' && !next.endsWith('\n');
			style = parsed.style;
			view.updateState(make(parsed.doc));
			options.onActive(activeOf(view.state));
		},
		focus: () => view.focus(),
		destroy: () => view.destroy(),
		patterns: {
			open: (index) => (openAt(view, index), view.focus()),
			next: () => (next(view), view.focus()),
			close: () => close(view),
			refresh: () => refresh(view)
		}
	};
}
