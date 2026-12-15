// Feature 045: writing patterns in the formatted editor. Underlines only (decorations):
// the document, and so the saved Markdown, never changes.
import type { Node } from 'prosemirror-model';
import { Plugin, PluginKey, TextSelection, type EditorState } from 'prosemirror-state';
import { Decoration, DecorationSet, type EditorView } from 'prosemirror-view';
import { analyze, type Block, type OwnPhrase, type RuleId, type WritingLang } from '../writing/index.ts';

export interface WritingOptions {
	lang: WritingLang | null;
	off: string[];
	phrases: OwnPhrase[];
	/** marks the writer chose to ignore, by `ignoreKey` */
	ignored: (key: string) => boolean;
	/** all marks off for this writer */
	hidden: () => boolean;
	onMarks: (marks: PlacedMark[], words: number) => void;
	/** the open tip: which mark, and where it is on screen (null: closed) */
	onOpen: (
		open: {
			index: number;
			rect: { left: number; right: number; top: number; bottom: number };
		} | null
	) => void;
}

export interface PlacedMark {
	from: number;
	to: number;
	rule: RuleId;
	tip?: string;
	text: string;
}

export const ignoreKey = (m: Pick<PlacedMark, 'rule' | 'text'>) => `${m.rule}\u0000${m.text}`;

interface State {
	marks: PlacedMark[];
	words: number;
	open: number;
	deco: DecorationSet;
	/** the marks were only moved along with the typing: look again after a pause */
	stale?: boolean;
}

/** Up to about 1,500 words the text is looked at on every key; longer ones after a pause */
const SHORT = 10_000;
const PAUSE = 250;

type Meta = { open: number } | { refresh: true };

export const writingKey = new PluginKey<State>('bark-writing');

const ATOM = '￼';

/** Each text block as plain text: a text node is its text, any other inline node one character */
function blocksOf(doc: Node) {
	const blocks: (Block & { start: number })[] = [];
	doc.descendants((node, pos, parent) => {
		if (!node.isTextblock) return true;
		let text = '';
		node.forEach((child) => (text += child.isText ? child.text! : ATOM.repeat(child.nodeSize)));
		const kind = node.type.name === 'heading' ? 'heading' : parent?.type.name === 'list_item' ? 'item' : 'paragraph';
		blocks.push({ text, kind, start: pos + 1 });
		return false;
	});
	return blocks;
}

export function writingPlugin(options: WritingOptions): Plugin<State> {
	const find = (doc: Node, open: number): State => {
		if (options.hidden()) return { marks: [], words: 0, open: -1, deco: DecorationSet.empty };
		const blocks = blocksOf(doc);
		const result = analyze(blocks, options.lang, {
			off: options.off,
			phrases: options.phrases
		});
		const marks = result.marks
			.map((m): PlacedMark => {
				const b = blocks[m.block];
				return {
					from: b.start + m.from,
					to: b.start + m.to,
					rule: m.rule,
					text: b.text.slice(m.from, m.to),
					...(m.tip ? { tip: m.tip } : {})
				};
			})
			.filter((m) => !options.ignored(ignoreKey(m)))
			.sort((a, b) => a.from - b.from || a.to - b.to);
		return {
			marks,
			words: result.words,
			open: open < marks.length ? open : -1,
			deco: draw(doc, marks, open)
		};
	};
	const draw = (doc: Node, marks: PlacedMark[], open: number) =>
		DecorationSet.create(
			doc,
			marks.map((m, i) =>
				Decoration.inline(m.from, m.to, {
					class: i === open ? 'bark-pattern open' : 'bark-pattern',
					'data-rule': m.rule
				})
			)
		);

	return new Plugin<State>({
		key: writingKey,
		state: {
			init: (_, state) => find(state.doc, -1),
			apply(tr, value, _old, state) {
				const meta = tr.getMeta(writingKey) as Meta | undefined;
				// typing closes the tip
				if (tr.docChanged) {
					if (state.doc.content.size < SHORT) return find(state.doc, -1);
					const marks = value.marks.map((m) => ({ ...m, from: tr.mapping.map(m.from, 1), to: tr.mapping.map(m.to, -1) })).filter((m) => m.to > m.from);
					return { ...value, marks, open: -1, deco: value.deco.map(tr.mapping, tr.doc), stale: true };
				}
				if (meta && 'refresh' in meta) return find(state.doc, value.open);
				if (meta && 'open' in meta) {
					const open = meta.open >= 0 && meta.open < value.marks.length ? meta.open : -1;
					return { ...value, open, deco: draw(state.doc, value.marks, open) };
				}
				return value;
			}
		},
		props: {
			decorations: (state) => writingKey.getState(state)?.deco,
			handleClick(view, pos) {
				const s = writingKey.getState(view.state)!;
				const index = s.marks.findIndex((m) => m.from <= pos && pos <= m.to);
				if (index >= 0 || s.open >= 0) view.dispatch(view.state.tr.setMeta(writingKey, { open: index }));
				return false;
			},
			handleKeyDown(view, event) {
				const s = writingKey.getState(view.state)!;
				if (event.key === 'Escape' && s.open >= 0) {
					view.dispatch(view.state.tr.setMeta(writingKey, { open: -1 }));
					return true;
				}
				if (event.key === 'Enter' && event.altKey) {
					// in a mark: open its tip; with a tip open: the next one
					if (s.open >= 0) return (next(view), true);
					const { head } = view.state.selection;
					const index = s.marks.findIndex((m) => m.from <= head && head <= m.to);
					if (index < 0) return false;
					view.dispatch(view.state.tr.setMeta(writingKey, { open: index }));
					return true;
				}
				return false;
			}
		},
		view(first) {
			let marks: PlacedMark[] | null = null;
			let open = -1;
			let timer: ReturnType<typeof setTimeout> | undefined;
			const update = (view: EditorView) => {
				const s = writingKey.getState(view.state)!;
				if (s.stale) {
					clearTimeout(timer);
					timer = setTimeout(() => !view.isDestroyed && refresh(view), PAUSE);
				}
				if (s.marks !== marks) {
					marks = s.marks;
					options.onMarks(s.marks, s.words);
				}
				if (s.open !== open || s.open >= 0) {
					open = s.open;
					const m = s.marks[s.open];
					if (!m) return options.onOpen(null);
					const a = view.coordsAtPos(m.from);
					const b = view.coordsAtPos(m.to, -1);
					options.onOpen({
						index: s.open,
						rect: {
							left: a.left,
							right: b.right,
							top: a.top,
							bottom: Math.max(a.bottom, b.bottom)
						}
					});
				}
			};
			// the first marks, once the editor is there
			queueMicrotask(() => update(first));
			return {
				update,
				destroy: () => {
					clearTimeout(timer);
					options.onOpen(null);
				}
			};
		}
	});
}

/** Put the cursor in mark `index` and open its tip */
export function openAt(view: EditorView, index: number) {
	const s = writingKey.getState(view.state);
	const m = s?.marks[index];
	if (!m) return;
	const tr = view.state.tr.setSelection(TextSelection.create(view.state.doc, m.from)).setMeta(writingKey, { open: index }).scrollIntoView();
	view.dispatch(tr);
}

/** The next mark after the open one (or the cursor), round to the first */
export function next(view: EditorView) {
	const s = writingKey.getState(view.state);
	if (!s?.marks.length) return;
	const head = view.state.selection.head;
	const after = s.open >= 0 ? s.open + 1 : s.marks.findIndex((m) => m.from > head);
	openAt(view, after >= 0 && after < s.marks.length ? after : 0);
}

export const close = (view: EditorView) => view.dispatch(view.state.tr.setMeta(writingKey, { open: -1 }));
export const refresh = (view: EditorView) => view.dispatch(view.state.tr.setMeta(writingKey, { refresh: true }));
export const marksOf = (state: EditorState) => writingKey.getState(state)?.marks ?? [];
