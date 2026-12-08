import { isMap, isSeq, parseDocument, visit, type Document } from 'yaml';

// The yaml library writes every flow collection with the same spacing
// ("[ a, b ]" or "[a, b]", one switch for lists and maps together). Real
// configs often mix them: `- { name: title }` maps with `[Steam, itch.io]`
// lists. So a save in Settings would rewrite lines nobody touched. Here we
// read each kind's spacing from the file as it was, and put it back.

type Spacing = { seq: boolean; map: boolean };

/** Flow collections in `text`, with the offsets of their brackets */
function flowNodes(text: string) {
	const found: { kind: 'seq' | 'map'; open: number; close: number }[] = [];
	visit(parseDocument(text), (_key, node) => {
		if (!(isSeq(node) || isMap(node)) || !node.flow || node.items.length === 0 || !node.range) return;
		const [open, end] = node.range;
		const close = text.lastIndexOf(isSeq(node) ? ']' : '}', end - 1);
		if (close > open) found.push({ kind: isSeq(node) ? 'seq' : 'map', open, close });
	});
	return found;
}

/** How the source spaces its lists and maps; a kind it doesn't use follows the other. */
function spacingOf(source: string): Spacing {
	const padded = { seq: [] as boolean[], map: [] as boolean[] };
	for (const n of flowNodes(source)) padded[n.kind].push(source[n.open + 1] === ' ');
	const majority = (xs: boolean[]) => (xs.length ? xs.filter(Boolean).length * 2 >= xs.length : undefined);
	const seq = majority(padded.seq);
	const map = majority(padded.map);
	return { seq: seq ?? map ?? true, map: map ?? seq ?? true };
}

/** `doc` as text, with the flow-collection spacing `source` used. */
export function stringifyLike(doc: Document, source: string): string {
	const want = spacingOf(source);
	let text = doc.toString({ lineWidth: 0, flowCollectionPadding: want.map });
	if (want.seq === want.map) return text;

	// Lists differ from maps: fix just the space inside each list's brackets,
	// from the end of the file backwards so earlier offsets stay valid.
	const edits: { at: number; remove: boolean }[] = [];
	for (const n of flowNodes(text)) {
		if (n.kind !== 'seq') continue;
		if (want.seq) {
			edits.push({ at: n.open + 1, remove: false }, { at: n.close, remove: false });
		} else {
			if (text[n.open + 1] === ' ') edits.push({ at: n.open + 1, remove: true });
			if (text[n.close - 1] === ' ') edits.push({ at: n.close - 1, remove: true });
		}
	}
	for (const e of edits.sort((a, b) => b.at - a.at)) {
		text = e.remove ? text.slice(0, e.at) + text.slice(e.at + 1) : text.slice(0, e.at) + ' ' + text.slice(e.at);
	}
	return text;
}
