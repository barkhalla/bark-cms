// Feature 061: a list shown as rules (`look: rules`). Each item says when it
// applies; the first that applies wins. Shared by the server (the entry page
// without JavaScript, `bark check`) and the browser (following the form).
// Bark never runs the rules for the site: this only shows what the list says.
import type { Collection, Field } from './server/cms/config.ts';
import { fieldsOfItem, summaryOf, type Item, type Value } from './structures.ts';

export interface Choice {
	value: string;
	label: string;
}

/** One of the item's conditions: a `when` field and what is chosen in it */
export interface Condition {
	name: string;
	label: string;
	values: Choice[];
}

export interface RuleRow {
	/** 1 for the first item */
	n: number;
	/** only the `when` fields with something chosen; none means "always" */
	conditions: Condition[];
	summary: string;
	/** a required field of the item is empty: it is left out of the cases */
	unfinished: boolean;
	/** it applies in no case, because the ones above always come first */
	never: boolean;
}

export interface RuleCell {
	/** the numbers of the items that may apply, in order; more than one when the first may be passed over */
	rules: number[];
}

export interface RulesTable {
	/** the first `when` field */
	across: { name: string; label: string };
	columns: Choice[];
	/** the second `when` field; missing with a single condition */
	down?: { name: string; label: string };
	rows: { value: string; label: string; cells: RuleCell[] }[];
}

export interface RulesView {
	rows: RuleRow[];
	/** with one or two conditions and at least one item */
	table: RulesTable | null;
}

const chosen = (v: Value | undefined): string[] => (Array.isArray(v) ? (v as unknown[]).filter((x): x is string => typeof x === 'string' && x !== '') : typeof v === 'string' && v ? [v] : []);

const isEmpty = (v: Value | undefined) => v === undefined || v === '' || (Array.isArray(v) && !v.length);

/** The `when` fields of a rules list, in the order the configuration names them. */
export function conditionFields(field: Field): Field[] {
	const fields = fieldsOfItem(field);
	return (field.rules?.when ?? []).map((name) => fields.find((f) => f.name === name)!).filter(Boolean);
}

const choice = (f: Field, value: string): Choice => ({ value, label: f.labels?.[value] ?? value });

/** FR-6105: nothing chosen in a condition means any; else the case's option is among the choices. */
function applies(item: Item, when: Field[], kase: string[]): boolean {
	return when.every((f, i) => {
		const values = chosen(item[f.name]);
		return !values.length || values.includes(kase[i]);
	});
}

function fallsThrough(field: Field, item: Item): boolean {
	return Object.entries(field.rules?.fallsThrough ?? {}).some(([name, values]) => values.includes(String(item[name] ?? '')));
}

/** Every combination of the options of the `when` fields, the last field changing fastest. */
function cases(when: Field[]): string[][] {
	return when.reduce<string[][]>((all, f) => all.flatMap((kase) => (f.options ?? []).map((o) => [...kase, o])), [[]]);
}

/** What a rules list shows: its rows, the ones that never apply, and which item applies in each case. */
export function rulesView(field: Field, items: Item[]): RulesView {
	const when = conditionFields(field);
	const itemFields = fieldsOfItem(field);
	const unfinished = items.map((item) => itemFields.some((f) => f.required && isEmpty(item[f.name])));
	// FR-6106: in order, until the first one that can't be passed over
	const mayApply = (kase: string[]): number[] => {
		const out: number[] = [];
		for (const [i, item] of items.entries()) {
			if (unfinished[i] || !applies(item, when, kase)) continue;
			out.push(i + 1);
			if (!fallsThrough(field, item)) break;
		}
		return out;
	};
	const all = cases(when);
	const winners = all.map(mayApply);
	const seen = new Set(winners.flat());
	const rows = items.map((item, i): RuleRow => ({
		n: i + 1,
		conditions: when
			.map((f) => ({ name: f.name, label: f.label, values: (f.options ?? []).filter((o) => chosen(item[f.name]).includes(o)).map((o) => choice(f, o)) }))
			.filter((c) => c.values.length),
		summary: summaryOf(field, item, i),
		unfinished: unfinished[i],
		never: !unfinished[i] && !seen.has(i + 1)
	}));
	let table: RulesTable | null = null;
	if (items.length && (when.length === 1 || when.length === 2)) {
		const [across, down] = when;
		const cellOf = (kase: string[]): RuleCell => ({ rules: winners[all.findIndex((c) => c.every((v, i) => v === kase[i]))] });
		table = {
			across: { name: across.name, label: across.label },
			columns: across.options!.map((o) => choice(across, o)),
			...(down ? { down: { name: down.name, label: down.label } } : {}),
			rows: down
				? down.options!.map((d) => ({ ...choice(down, d), cells: across.options!.map((a) => cellOf([a, d])) }))
				: [{ value: '', label: '', cells: across.options!.map((a) => cellOf([a])) }]
		};
	}
	return { rows, table };
}

/** FR-6113: every list with `look: rules`, top-level or inside a group, an item or a page. */
export function rulesLists(collections: Collection[]): { collection: Collection; page?: string; field: Field; when: Field[] }[] {
	const inFields = (fields: Field[]): Field[] => fields.flatMap((f) => [...(f.rules ? [f] : []), ...inFields(f.fields ?? []), ...(f.types ?? []).flatMap((t) => inFields(t.fields))]);
	return collections.flatMap((collection) => [
		...inFields(collection.fields).map((field) => ({ collection, field, when: conditionFields(field) })),
		...(collection.pages ?? []).flatMap((p) => inFields(p.fields).map((field) => ({ collection, page: p.label, field, when: conditionFields(field) })))
	]);
}
