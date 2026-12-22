<script lang="ts" module>
	/** Shared by every level of one form */
	export interface FormContext {
		errors: Record<string, string>;
		media: import('#lib/media.ts').MediaInfo | null;
		/** list path → key of the item that is open */
		open: Record<string, string>;
		/** the entry's title field: large, and it wraps */
		titleField?: string;
		/** a photo is being made smaller; Save waits for it */
		pending: Set<Promise<unknown>>;
		/** drag and drop of items (JavaScript only) */
		move: (path: string, from: string, to: string) => void;
		changed: () => void;
		/** Feature 035: the entry's slug, for a search result's address */
		slug?: string;
		/** Feature 018: someone else is editing; nothing can be changed (dropping a file included) */
		readOnly?: boolean;
		/** Feature 068: goes up after each save, so fields drop what was picked before it */
		saves?: number;
	}
</script>

<script lang="ts">
	import { altOf, srcOf } from '#lib/images.ts';
	import Fields from './Fields.svelte';
	import MarkdownField from './MarkdownField.svelte';
	import MediaField from './MediaField.svelte';
	import BlockLook from './BlockLook.svelte';
	import SearchGroup from './SearchGroup.svelte';
	import RulesTable from './RulesTable.svelte';
	import { rulesView, type RulesView } from '#lib/rules.ts';
	import type { Field } from '#lib/server/cms/config.ts';
	import { resolve } from '$app/paths';
	import type { PinnedPage } from '#lib/server/cms/config.ts';
	import { fieldsOfItem, KEY, summaryOf, type Item, type Values } from '#lib/structures.ts';
	import { ui } from '#lib/ui/context.ts';
	import type { ContentLang } from '#lib/direction.ts';
	import { hasLimit, measure } from '#lib/limits.ts';

	const { t } = ui();

	interface Props {
		fields: Field[];
		values: Values;
		ctx: FormContext;
		/** input name prefix: "seo." or "songs.3." */
		prefix?: string;
		/** Feature 046: the language and direction of what is typed */
		content?: ContentLang;
	}

	let { fields, values, ctx, prefix = '', content = { dir: 'auto' } }: Props = $props();

	const asList = (v: unknown) => (Array.isArray(v) ? v.map(String) : v ? [String(v)] : []);
	/** Feature 008: stored values that are no longer options stay visible, so saving keeps them */
	const extra = (field: Field) => asList(values[field.name]).filter((v) => !field.options?.includes(v));
	/** Feature 019: a reference shows the entry's title, a select its value */
	const labelOf = (field: Field, value: string) => field.labels?.[value] ?? value;
	const missing = (field: Field) => (field.type === 'reference' ? ' (missing)' : ' (not in the list)');
	const idOf = (name: string) => `field-${name.replaceAll('.', '-')}`;
	const text = (v: unknown) => (v == null ? '' : String(v));
	/** an item with an error inside stays open */
	const hasError = (at: string) => Object.keys(ctx.errors).some((k) => k === at || k.startsWith(`${at}.`));
	/** Feature 035: sections are drawn on their rows once a type of the list has a look */
	const drawn = (field: Field) => !!field.types?.some((ty) => ty.look);
	/** the `hidden` switch of a section is its eye button, not a field in its body */
	const isEye = (field: Field, f: Field) => !!field.types && f.name === 'hidden' && f.type === 'boolean';

	// Enter in the title saves, as in any one-line field
	function titleKey(e: KeyboardEvent) {
		if (e.key === 'Enter' && !e.isComposing) {
			e.preventDefault();
			(e.currentTarget as HTMLTextAreaElement).form?.requestSubmit();
		}
	}

	/** Feature 055: what is typed in fields with a length, by input name, and the last change of state announced */
	let typed = $state<Record<string, string>>({});
	let said = $state<Record<string, string>>({});
	const limited = (field: Field) => (field.type === 'string' || field.type === 'text') && hasLimit(field);
	const stateOf = (field: Field, m: ReturnType<typeof measure>) => (!m.broken ? 'ok' : field.hardLimit ? 'limit' : 'warn');

	function track(field: Field, name: string, stored: string, e: Event) {
		const value = (e.currentTarget as HTMLInputElement | HTMLTextAreaElement).value;
		const before = stateOf(field, measure(field, typed[name] ?? stored));
		typed[name] = value;
		const m = measure(field, value);
		// Said once when it changes, not on every key (FR-5509)
		if (stateOf(field, m) !== before) {
			said[name] = m.over
				? t('limit.saysOver', { field: field.label, max: field.maxLength! })
				: m.missing
					? t('limit.saysShort', { field: field.label, min: field.minLength! })
					: t('limit.saysFits', { field: field.label });
		}
	}

	// Feature 061: a rules list follows the form. The inputs of a list aren't bound,
	// so once something changed the view is read from them (by name, as the server would).
	let rulesTick = $state(0);
	/** the rule the pointer or the focus is in: its cells in the table are marked */
	let hot = $state<{ path: string; n: number } | null>(null);

	function typedItem(field: Field, name: string, item: Item): Item {
		const out = { ...item } as Item;
		for (const f of fieldsOfItem(field)) {
			const inputs = [...document.getElementsByName(`${name}.${item[KEY]}.${f.name}`)] as (HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement)[];
			if (!inputs.length) continue; // an item added a moment ago: its values are the ones it started with
			if (f.type === 'select' && f.multiple) out[f.name] = inputs.filter((i) => (i as HTMLInputElement).checked).map((i) => i.value);
			else if (f.type === 'select' || f.type === 'string' || f.type === 'text' || f.type === 'number') out[f.name] = inputs[0].value;
		}
		return out;
	}

	function rulesOf(field: Field, name: string, items: Item[]): RulesView | null {
		if (!field.rules) return null;
		// rulesTick is read so a change in the form draws the view again
		return rulesView(field, rulesTick > 0 ? items.map((item) => typedItem(field, name, item)) : items);
	}

	/** Feature 026: a color picked, shown as its code */
	let hex = $state<Record<string, string>>({});

	// Feature 022: rows are dragged by their handle (JavaScript only; the arrows do the same without it)
	let dragging = $state<{ path: string; key: string } | null>(null);
	let over = $state<string | null>(null);

	function dragStart(e: DragEvent, path: string, key: string) {
		dragging = { path, key };
		e.dataTransfer?.setData('text/plain', key);
		if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
	}

	function dragOver(e: DragEvent, path: string, key: string) {
		if (dragging?.path !== path) return;
		e.preventDefault();
		over = key;
	}

	function drop(e: DragEvent, path: string, key: string) {
		if (dragging?.path !== path) return;
		e.preventDefault();
		if (dragging.key !== key) ctx.move(path, dragging.key, key);
		dragging = null;
		over = null;
	}
</script>

{#each fields as field (field.name)}{@render input(field)}{/each}

{#snippet required()}<span class="req" aria-hidden="true">&nbsp;· {t('field.required')}</span>{/snippet}

{#snippet hint(field: Field, id: string)}
	{#if field.hint}<p class="muted hint" id="{id}-hint">{field.hint}</p>{/if}
{/snippet}

{#snippet input(field: Field)}
	{@const name = prefix + field.name}
	{@const id = idOf(name)}
	{@const error = ctx.errors[name]}
	{@const limit = limited(field) ? measure(field, typed[name] ?? text(values[field.name])) : null}
	{@const held = !!(field.hardLimit && limit?.broken)}
	{@const describedby = [limit && `${id}-count`, error && `${id}-error`, held && !error && `${id}-limit`, field.hint && `${id}-hint`].filter(Boolean).join(' ') || undefined}
	{@const invalid = !!error || held}
	{@const onlimit = limit ? (e: Event) => track(field, name, text(values[field.name]), e) : undefined}
	<div class="field" class:invalid class:structure={field.type === 'object' || field.type === 'list'}>
		{#if field.type === 'boolean'}
			<label>
				<input type="checkbox" {name} checked={values[field.name] === true} aria-describedby={describedby} />
				{field.label}
			</label>
			{@render hint(field, id)}
		{:else if (field.type === 'select' || field.type === 'reference') && field.multiple}
			<fieldset aria-describedby={describedby}>
				<legend>
					{field.label}{#if field.required}{@render required()}{/if}
				</legend>
				{#each [...(field.options ?? []), ...extra(field)] as option (option)}
					<label class="choice">
						<input type="checkbox" {name} value={option} checked={asList(values[field.name]).includes(option)} />
						{labelOf(field, option)}{#if !field.options?.includes(option)}<span class="muted">{missing(field)}</span>{/if}
					</label>
				{/each}
			</fieldset>
			{@render hint(field, id)}
		{:else if field.type === 'object' && field.searchPreview}
			<SearchGroup {field} {name} values={(values[field.name] as Values) ?? {}} {ctx} {describedby} {content} />
		{:else if field.type === 'object'}
			<fieldset class="group" aria-describedby={describedby}>
				<legend>{field.label}</legend>
				{@render hint(field, id)}
				<Fields fields={field.fields ?? []} values={(values[field.name] as Values) ?? {}} {ctx} prefix="{name}." {content} />
			</fieldset>
		{:else if field.type === 'list' && field.single}
			{@render valuesList(field, name, id, describedby)}
		{:else if field.type === 'list'}
			{@render list(field, name, id, describedby)}
		{:else}
			{#if limit}
				<div class="label-row">
					<label for={id}>
						{field.label}{#if field.required}{@render required()}{/if}
					</label>
					{@render count(field, id, limit)}
					<span class="visually-hidden" aria-live="polite">{said[name] ?? ''}</span>
				</div>
			{:else}
				<label for={id}>
					{field.label}{#if field.required}{@render required()}{/if}
				</label>
			{/if}
			{#if field.type === 'string' && name === ctx.titleField}
				{@const title = text(values[field.name])}
				<!-- a textarea so a long title wraps; rows is the fallback where field-sizing is not supported -->
				<textarea
					{id}
					class="title"
					{name}
					lang={content.lang}
					dir={content.dir}
					rows={Math.min(4, Math.max(1, Math.ceil(title.length / 38)))}
					required={field.required}
					aria-invalid={invalid}
					aria-describedby={describedby}
					data-hard-limit={field.hardLimit ? '' : undefined}
					data-max={field.maxLength}
					data-min={field.minLength}
					data-label={field.label}
					oninput={onlimit}
					onkeydown={titleKey}>{title}</textarea
				>
			{:else if field.type === 'datetime'}
				<!-- Feature 044: the browser's own picker; the time as written in the file, no time zone -->
				<input
					{id}
					type="datetime-local"
					step="60"
					{name}
					value={text(values[field.name]).replace(' ', 'T').slice(0, 16)}
					required={field.required}
					aria-invalid={!!error}
					aria-describedby={describedby}
				/>
			{:else if field.type === 'string' || field.type === 'date'}
				<input
					{id}
					type={field.type === 'date' ? 'date' : 'text'}
					{name}
					lang={field.type === 'date' ? undefined : content.lang}
					dir={field.type === 'date' ? undefined : content.dir}
					value={text(values[field.name])}
					required={field.required}
					aria-invalid={invalid}
					aria-describedby={describedby}
					data-hard-limit={field.hardLimit ? '' : undefined}
					data-max={field.maxLength}
					data-min={field.minLength}
					data-label={field.label}
					oninput={onlimit}
				/>
			{:else if field.type === 'number'}
				<input
					{id}
					class="number"
					type="number"
					{name}
					value={text(values[field.name])}
					min={field.min}
					max={field.max}
					step={field.step ?? 'any'}
					inputmode={Number.isInteger(field.step ?? 0.5) ? 'numeric' : 'decimal'}
					required={field.required}
					aria-invalid={!!error}
					aria-describedby={describedby}
				/>
			{:else if field.type === 'select' || field.type === 'reference'}
				{@const current = text(values[field.name])}
				<select {id} {name} required={field.required} aria-invalid={!!error} aria-describedby={describedby}>
					<option value="">—</option>
					{#each field.options ?? [] as option (option)}
						<option value={option} selected={option === current}>{labelOf(field, option)}</option>
					{/each}
					{#each extra(field) as option (option)}
						<option value={option} selected>{option}{missing(field)}</option>
					{/each}
				</select>
			{:else if field.type === 'color'}
				<!-- Feature 026: the browser's color picker; a value it can't show stays text -->
				{@const current = text(values[field.name])}
				{#if !current || /^#[0-9a-f]{6}$/i.test(current)}
					<span class="color">
						<input
							{id}
							type="color"
							{name}
							value={(current || '#000000').toLowerCase()}
							aria-invalid={!!error}
							aria-describedby={describedby}
							oninput={(e) => (hex[id] = (e.currentTarget as HTMLInputElement).value)}
						/>
						<code>{hex[id] ?? current.toLowerCase()}</code>
					</span>
				{:else}
					<input {id} type="text" {name} value={current} aria-invalid={!!error} aria-describedby={describedby} />
				{/if}
			{:else if field.type === 'image' || field.type === 'file'}
				<!-- Feature 035: the file on one line, with a menu to upload, choose, type or remove -->
				<MediaField {field} {name} {id} value={srcOf(values[field.name])} alt={altOf(values[field.name])} {ctx} invalid={!!error} {describedby} />
			{:else if field.type === 'markdown'}
				<MarkdownField {id} {name} value={text(values[field.name])} label={field.label ?? field.name} required={field.required} invalid={!!error} {describedby} plain={field.editor === 'plain'} inline={field.inline} {content} />
			{:else}
				<textarea
					{id}
					{name}
					rows="4"
					lang={content.lang}
					dir={content.dir}
					required={field.required}
					aria-invalid={invalid}
					aria-describedby={describedby}
					data-hard-limit={field.hardLimit ? '' : undefined}
					data-max={field.maxLength}
					data-min={field.minLength}
					data-label={field.label}
					oninput={onlimit}
					>{text(values[field.name])}</textarea
				>
			{/if}
			{@render hint(field, id)}
		{/if}
		{#if error}<p class="error" id="{id}-error">{error}</p>
		{:else if held && limit}<p class="error" id="{id}-limit">{limit.over ? t('limit.tooLong', { max: field.maxLength!, n: limit.over }) : t('limit.tooShort', { min: field.minLength!, n: limit.missing })}</p>{/if}
	</div>
{/snippet}

{#snippet count(field: Field, id: string, m: ReturnType<typeof measure>)}
	<!-- Feature 055: the count on the label's line; an icon when it needs attention, so colour isn't the only sign -->
	{@const state = stateOf(field, m)}
	<span class="count" id="{id}-count" data-state={state}>
		{#if state === 'warn'}
			<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1.5 13 12.5H1Z" /><path d="M7 5.6v3" /><circle cx="7" cy="10.6" r=".75" /></svg>
		{:else if state === 'limit'}
			<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5.6" /><path d="M7 4.2v3.2" /><circle cx="7" cy="9.6" r=".75" /></svg>
		{/if}
		<span>{field.maxLength !== undefined ? `${m.n} / ${field.maxLength}` : m.n}{#if m.over}{' · '}{t('group.over', { n: m.over })}{:else if m.missing}{' · '}{t('limit.toGo', { n: m.missing })}{/if}</span>
	</span>
{/snippet}

{#snippet pin(p: PinnedPage, at: 'first' | 'last', draw: boolean)}
	<!-- Feature 022: a page that is always first or last, edited on its own screen -->
	<div class="pin {at}">
		{#if draw}<BlockLook look={at === 'first' ? 'hero' : 'footer'} />{/if}
		<svg width="12" height="14" viewBox="0 0 12 14" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"
			><rect x="1.5" y="6" width="9" height="6.5" rx="1" /><path d="M3.5 6V4a2.5 2.5 0 0 1 5 0v2" /></svg
		>
		<span class="line">{p.label}</span>
		<a href={resolve('/[collection]/[slug]', { collection: p.collection, slug: p.page })}>{t('list.editOwnScreen')}</a>
	</div>
{/snippet}

{#snippet list(field: Field, name: string, id: string, describedby: string | undefined)}
	{@const items = (values[field.name] as Item[]) ?? []}
	{@const one = field.labelSingular ?? t('list.item')}
	{@const rules = rulesOf(field, name, items)}
	<fieldset class="items" class:rules={rules} aria-describedby={describedby} onchange={field.rules ? () => rulesTick++ : undefined} oninput={field.rules ? () => rulesTick++ : undefined}>
		<legend>
			{field.label}{#if field.required}{@render required()}{/if}
			<span class="count">{items.length}</span>
		</legend>
		{@render hint(field, id)}
		{#if field.pinned?.first}{@render pin(field.pinned.first, 'first', drawn(field))}{/if}
		{#if items.length}
			<ol class:pinned-above={field.pinned?.first} class:pinned-below={field.pinned?.last}>
				{#each items as item, i (item[KEY])}
					{@const at = `${name}.${item[KEY]}`}
					{@const type = field.types?.find((t) => t.name === item.type)}
					{@const itemFields = fieldsOfItem(field, item.type)}
					{@const eye = itemFields.find((f) => isEye(field, f))}
					{@const rule = rules?.rows[i]}
					{@const summary = rule?.summary ?? summaryOf(field, item, i)}
					<li
						class="item"
						class:over={over === item[KEY] && dragging?.key !== item[KEY]}
						class:invalid={hasError(at)}
						data-item={summary}
						ondragover={(e) => dragOver(e, name, item[KEY])}
						ondragleave={() => (over = null)}
						ondrop={(e) => drop(e, name, item[KEY])}
						onmouseenter={rule ? () => (hot = { path: name, n: rule.n }) : undefined}
						onmouseleave={rule ? () => (hot = null) : undefined}
						onfocusin={rule ? () => (hot = { path: name, n: rule.n }) : undefined}
						onfocusout={rule ? () => (hot = null) : undefined}
						data-rule={rule?.n}
					>
						<input type="hidden" {name} value={item[KEY]} />
						{#if field.types}<input type="hidden" name="{at}.type" value={item.type ?? ''} />{/if}
						<details open={ctx.open[name] === item[KEY] || hasError(at)}>
							<summary>
								<span
									class="handle needs-js"
									aria-hidden="true"
									draggable="true"
									ondragstart={(e) => dragStart(e, name, item[KEY])}
									ondragend={() => ((dragging = null), (over = null))}
									title={t('list.drag')}
									><svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor"
										><circle cx="2.5" cy="2.5" r="1.2" /><circle cx="7.5" cy="2.5" r="1.2" /><circle cx="2.5" cy="7" r="1.2" /><circle
											cx="7.5"
											cy="7"
											r="1.2"
										/><circle cx="2.5" cy="11.5" r="1.2" /><circle cx="7.5" cy="11.5" r="1.2" /></svg
									></span
								>
								{#if drawn(field)}<BlockLook look={type?.look ?? null} />{/if}
								<span class="summary-text">
									{#if type}<span class="kind">{type.label}</span>{/if}
									{#if rule}
										<!-- Feature 061: the rule's number and its conditions, before what it does -->
										<span class="rule-n">{rule.n}</span>
										<span class="when">
											{#each rule.conditions as c (c.name)}{#each c.values as v (v.value)}<span class="cond">{v.label}</span>{/each}{:else}<span class="cond any">{t('rules.always')}</span>{/each}
										</span>
										<span class="arrow" aria-hidden="true">→</span>
									{/if}
									<span class="line">{summary}</span>
									{#if rule?.never}<span class="never" data-never>{t('rules.never')}</span>{/if}
								</span>
							</summary>
							<div class="item-body">
								{#if field.types && !type}
									<p class="notice">{t('list.unknownType', { type: item.type ?? '' })}</p>
								{/if}
								<Fields fields={itemFields.filter((f) => !isEye(field, f))} values={item} {ctx} prefix="{at}." {content} />
							</div>
						</details>
						<div class="item-actions">
							{#if eye}
								<label class="icon eye" title={t('list.showOnSite')}>
									<input type="checkbox" name="{at}.hidden" checked={item.hidden === true} onchange={ctx.changed} />
									<span class="visually-hidden">{t('list.hide', { item: summary })}</span>
									<svg class="shown" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"
										><path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8Z" /><circle cx="8" cy="8" r="2" /></svg
									>
									<svg class="gone" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"
										><path d="M2 2l12 12M6.6 3.7A6.6 6.6 0 0 1 8 3.5c4.1 0 6.5 4.5 6.5 4.5a11 11 0 0 1-1.9 2.4M4.3 4.9C2.5 6.1 1.5 8 1.5 8S3.9 12.5 8 12.5c1 0 1.9-.3 2.7-.7" /></svg
									>
								</label>
							{/if}
							<button class="icon" type="submit" name="__op" value="up|{name}|{item[KEY]}" disabled={i === 0} formnovalidate aria-label={t('list.moveUp', { item: summary })}
								><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2.5 7.5 6 4l3.5 3.5" /></svg></button
							>
							<button
								class="icon"
								type="submit"
								name="__op"
								value="down|{name}|{item[KEY]}"
								disabled={i === items.length - 1}
								formnovalidate
								aria-label={t('list.moveDown', { item: summary })}
								><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" /></svg></button
							>
							<button class="icon" type="submit" name="__op" value="copy|{name}|{item[KEY]}" formnovalidate aria-label={t('list.duplicate', { item: summary })}
								><svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"
									><rect x="4" y="4" width="7.5" height="7.5" rx="1" /><path d="M9 4V2.5a1 1 0 0 0-1-1H2.5a1 1 0 0 0-1 1V8a1 1 0 0 0 1 1H4" /></svg
								></button
							>
							<button class="icon" type="submit" name="__op" value="remove|{name}|{item[KEY]}" formnovalidate aria-label={t('list.remove', { item: summary })}
								><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 3l6 6M9 3l-6 6" /></svg></button
							>
						</div>
					</li>
				{/each}
			</ol>
		{:else}
			<p class="muted empty">{t('list.nothing')}</p>
		{/if}
		{#if field.pinned?.last}{@render pin(field.pinned.last, 'last', drawn(field))}{/if}
		{#if !field.fixed && (field.max === undefined || items.length < field.max)}<div class="add">
			{#if field.types}
				{#each field.types as ty (ty.name)}
					<button class="button quiet" type="submit" name="__op" value="add|{name}|{ty.name}" formnovalidate>+ {ty.label}<span class="visually-hidden"> ({field.label})</span></button>
				{/each}
			{:else}
				<button class="button quiet" type="submit" name="__op" value="add|{name}" formnovalidate>+ {t('list.add', { one })}<span class="visually-hidden"> ({field.label})</span></button>
			{/if}
		</div>{/if}
		{#if rules?.table}<RulesTable view={rules} {id} hot={hot?.path === name ? hot.n : null} />{/if}
	</fieldset>
{/snippet}

{#snippet valuesList(field: Field, name: string, id: string, describedby: string | undefined)}
	<!-- Feature 026: plain values in a row each, e.g. two colors; no summary to open -->
	{@const items = (values[field.name] as Item[]) ?? []}
	{@const child = field.fields![0]}
	{@const error = ctx.errors[name]}
	<fieldset class="values" aria-describedby={describedby}>
		<legend>{field.label}{#if field.required}{@render required()}{/if}</legend>
		{@render hint(field, id)}
		<ol class:inline={child.type === 'color'}>
			{#each items as item, i (item[KEY])}
				{@const at = `${name}.${item[KEY]}`}
				<li>
					<input type="hidden" {name} value={item[KEY]} />
					<Fields fields={[{ ...child, label: `${child.label} ${i + 1}` }]} values={item} {ctx} prefix="{at}." {content} />
					{#if !field.fixed}
						<span class="value-actions">
							<button class="icon" type="submit" name="__op" value="up|{name}|{item[KEY]}" disabled={i === 0} formnovalidate aria-label={t('list.moveUp', { item: `${child.label} ${i + 1}` })}
								><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2.5 7.5 6 4l3.5 3.5" /></svg></button
							>
							<button
								class="icon"
								type="submit"
								name="__op"
								value="remove|{name}|{item[KEY]}"
								disabled={field.min !== undefined && items.length <= field.min}
								formnovalidate
								aria-label={t('list.remove', { item: `${child.label} ${i + 1}` })}
								><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 3l6 6M9 3l-6 6" /></svg></button
							>
						</span>
					{/if}
				</li>
			{/each}
		</ol>
		{#if error}<p class="error" id="{id}-error">{error}</p>{/if}
		{#if !field.fixed && (field.max === undefined || items.length < field.max)}
			<div class="add"><button class="button quiet" type="submit" name="__op" value="add|{name}" formnovalidate>+ {t('list.addValue', { one: field.labelSingular ?? child.label })}<span class="visually-hidden"> ({field.label})</span></button></div>
		{/if}
	</fieldset>
{/snippet}

<style>
	.field {
		margin-bottom: 1.75rem;
	}

	/* Feature 026 */
	.color {
		display: inline-flex;
		align-items: center;
		gap: 0.6rem;
	}

	.color input[type='color'] {
		width: 2.75rem;
		height: 2.25rem;
		padding: 2px;
		border: 1px solid var(--field-border);
		border-radius: var(--radius);
		background: var(--field-bg);
		cursor: pointer;
	}

	.color code {
		font-size: 0.85rem;
	}

	.values {
		border: 0;
		margin: 0;
		padding: 0;
		min-width: 0;
	}

	.values ol {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.values ol.inline {
		flex-direction: row;
		flex-wrap: wrap;
		gap: 0.5rem 1.5rem;
	}

	.values li {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.values li > :global(.field) {
		flex: 1;
	}

	.values ol.inline li > :global(.field) {
		flex: none;
	}

	.values li :global(.field) {
		margin-bottom: 0;
	}

	/* each value's own label ("Color 2") is for screen readers; the legend names them */
	.values li :global(.field > label[for]) {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	.value-actions {
		display: inline-flex;
		gap: 0.25rem;
	}

	.values .add {
		margin-top: 0.75rem;
	}

	/* Labels read as small captions, like the sidebar's */
	.field > label:not(.choice):not(:has(input)),
	.label-row > label,
	legend {
		font-family: var(--font-ui);
		font-size: 0.7rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--muted);
		margin-bottom: 0.4rem;
	}

	.req {
		letter-spacing: 0.08em;
	}

	/* Feature 055: the label and its count on one line; a long label wraps, the count keeps its place */
	.label-row {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 0.4rem;
	}

	.label-row > label {
		margin-bottom: 0;
	}

	.count {
		flex: none;
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		font-family: var(--font-mono, ui-monospace, Menlo, monospace);
		font-size: 0.72rem;
		color: var(--muted);
		white-space: nowrap;
	}

	:global(html[data-theme='soft']) .count {
		font-family: var(--font-ui);
		font-size: 0.75rem;
	}

	.count svg {
		flex: none;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.3;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.count svg circle[r='.75'] {
		fill: currentColor;
		stroke: none;
	}

	.count[data-state='warn'] {
		color: var(--pattern);
	}

	.count[data-state='limit'] {
		color: var(--error);
	}

	:global(html[data-theme='soft']) .count:not([data-state='ok']) {
		font-weight: 600;
	}

	/* Soft sets every legend in its UI size; these are captions like the labels */
	:global(html[data-theme='soft']) legend {
		font-size: 0.7rem;
	}

	/* The first text field is the entry's title: set large */
	textarea.title {
		display: block;
		width: 100%;
		box-sizing: border-box;
		min-height: 0;
		field-sizing: content;
		resize: none;
		overflow: hidden;
		border: 0;
		border-bottom: 1px solid var(--rule);
		border-radius: 0;
		background: transparent;
		font-family: var(--font-text);
		font-size: 1.9rem;
		font-weight: 600;
		line-height: 1.2;
		letter-spacing: -0.01em;
		padding: 0.4rem 0 0.5rem; /* as the one-line field it replaces */
		color: var(--ink);
	}

	@supports (field-sizing: content) {
		textarea.title {
			height: auto;
		}
	}

	.invalid textarea.title {
		border-bottom-color: var(--error);
	}

	:global(html[data-theme='soft']) textarea.title {
		padding: 0;
		border: 0;
		background: transparent;
	}

	label:has(input[type='checkbox']):not(.choice):not(.eye) {
		display: flex;
		justify-content: space-between;
		align-items: center;
		min-height: 2.5rem;
		flex-direction: row-reverse;
	}

	label:has(input[type='checkbox']):not(.choice):not(.eye) input {
		margin: 0;
	}

	/* Feature 055: a field's message in the error colour, like its line (the I2 design) */
	.error {
		margin: 0.35rem 0 0;
		color: var(--error);
	}

	/* Feature 055: in the error colour, like the field's message */
	.invalid > input,
	.invalid > textarea,
	.invalid > select {
		border-width: 2px;
		border-color: var(--error);
	}

	input.number {
		max-width: 10rem;
	}

	/* Like the text inputs: full width, a line underneath; the chevron comes from app.css */
	select {
		width: 100%;
		font: inherit;
		color: inherit;
		background-color: var(--paper);
		border: 0;
		border-bottom: 1px solid var(--ink);
		border-radius: 0;
		padding: 0.4rem 2.4rem 0.4rem 0;
		background-position: right 0.2rem center;
	}

	fieldset {
		border: 0;
		margin: 0;
		padding: 0;
		min-width: 0;
	}

	legend {
		padding: 0;
	}

	.choice {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		margin: 0 1.25rem 0.25rem 0;
	}








	.hint {
		margin: 0.35rem 0 0;
		font-size: 0.8rem;
		font-style: italic;
	}

	legend + .hint {
		margin: 0 0 0.75rem;
	}

	/* Feature 022: a group is framed, its fields inside with the same padding all round */
	.group {
		border: 1px solid var(--soft);
		border-radius: var(--radius);
		padding: 1rem;
	}

	.group > legend {
		padding: 0 0.4rem;
		margin-left: -0.4rem;
	}

	/* Feature 022: repeating items and sections */
	.items > legend {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		width: 100%;
	}

	.count {
		color: var(--muted);
		letter-spacing: 0;
	}

	.items ol {
		list-style: none;
		margin: 0;
		padding: 0;
		border: 1px solid var(--soft);
		border-radius: var(--radius);
	}

	/* pinned pages frame the list: same row height and edges as the items */
	.pin {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		min-height: 2.75rem;
		padding: 0.35rem 0.75rem;
		border: 1px solid var(--soft);
		background: var(--hover);
		font-family: var(--font-ui);
		font-size: var(--ui-size);
		color: var(--muted);
	}

	.pin.first {
		border-radius: var(--radius) var(--radius) 0 0;
	}

	.pin.last {
		border-radius: 0 0 var(--radius) var(--radius);
	}

	/* with no items between them, the empty note sits inside the frame */
	.pin.first + .empty {
		border-top: 0;
		border-radius: 0;
	}

	.empty:has(+ .pin.last) {
		border-bottom: 0;
		border-radius: 0;
	}

	.pin svg {
		flex: none;
		margin-left: 0.15rem;
	}

	.pin .line {
		flex: 1;
		color: var(--ink);
	}

	.pin a {
		flex: none;
		font-size: 0.85rem;
	}

	ol.pinned-above {
		border-top: 0;
		border-top-left-radius: 0;
		border-top-right-radius: 0;
	}

	ol.pinned-below {
		border-bottom: 0;
		border-bottom-left-radius: 0;
		border-bottom-right-radius: 0;
	}

	ol.pinned-above .item:first-child,
	ol.pinned-above .item:first-child summary {
		border-radius: 0;
	}

	ol.pinned-below .item:last-child {
		border-radius: 0;
	}

	.item {
		position: relative;
		background: var(--paper);
	}

	.item + .item {
		border-top: 1px solid var(--soft);
	}

	.item:first-child {
		border-radius: var(--radius) var(--radius) 0 0;
	}

	.item:last-child {
		border-radius: 0 0 var(--radius) var(--radius);
	}

	.item.over {
		box-shadow: inset 0 2px 0 var(--ink);
	}

	.item.invalid > details > summary .line {
		color: var(--error);
	}

	/* a hidden section stays in the list, quieter */
	.item:has(.eye input:checked) .summary-text {
		opacity: 0.45;
	}

	summary {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		min-height: 2.75rem;
		padding: 0.35rem 0.75rem;
		padding-right: 10.5rem; /* room for the buttons */
		cursor: pointer;
		list-style: none;
		font-family: var(--font-ui);
		font-size: var(--ui-size);
	}

	.item:has(.eye) summary {
		padding-right: 12.75rem;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	summary:hover {
		background: var(--hover);
	}

	.item:first-child summary {
		border-radius: var(--radius) var(--radius) 0 0;
	}

	.handle {
		display: inline-flex;
		color: var(--muted);
		cursor: grab;
		padding: 0.35rem 0.15rem;
		margin-left: -0.15rem;
	}

	.summary-text {
		display: flex;
		align-items: baseline;
		gap: 0.6rem;
		min-width: 0;
	}

	/* Feature 061: a rule's number and conditions on its row; what it does wraps under them when there's no room */
	.rules .summary-text {
		flex: 1 1 auto;
		flex-flow: row wrap;
		gap: 0.15rem 0.5rem;
	}

	.rules .line {
		flex: 1 1 9rem;
		min-width: 0;
	}

	.rule-n {
		flex: none;
		min-width: 1ch;
		font-size: 0.8rem;
		font-variant-numeric: tabular-nums;
		color: var(--muted);
	}

	.when {
		display: flex;
		flex: 0 1 auto;
		flex-wrap: wrap;
		gap: 0.3rem;
		min-width: 0;
	}

	.cond {
		padding: 0 0.45rem;
		border: 1px solid currentColor;
		font-size: 0.8rem;
		line-height: 1.5;
		white-space: nowrap;
	}

	.cond.any {
		border-style: dashed;
		font-style: italic;
		color: var(--muted);
	}

	.arrow {
		flex: none;
		color: var(--muted);
	}

	.never {
		flex: 1 0 100%;
		font-size: 0.85rem;
		color: var(--error);
	}

	.never::before {
		content: '▲';
		margin-inline-end: 0.4rem;
		font-size: 0.6rem;
		vertical-align: 0.1em;
	}

	.kind {
		flex: none;
		font-size: 0.7rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--muted);
	}

	.line {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.item-body {
		padding: 1.25rem 0.75rem;
		border-top: 1px solid var(--soft);
	}

	.item-body > .field:last-child,
	.group > .field:last-child {
		margin-bottom: 0;
	}

	.item-actions {
		position: absolute;
		top: 0.35rem;
		right: 0.5rem;
		display: flex;
		gap: 0.15rem;
	}

	.icon {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2rem;
		height: 2rem;
		padding: 0;
		border: 0;
		border-radius: var(--radius);
		background: transparent;
		color: var(--ink);
		cursor: pointer;
	}

	.icon:hover:not(:disabled) {
		background: var(--hover);
	}

	.icon:disabled {
		color: var(--soft);
		cursor: default;
	}

	.eye input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}

	.eye:has(input:focus-visible) {
		outline: 2px solid var(--ink);
		outline-offset: 1px;
	}

	.eye .gone,
	.eye:has(input:checked) .shown {
		display: none;
	}

	.eye:has(input:checked) .gone {
		display: block;
		color: var(--muted);
	}

	.empty {
		margin: 0;
		padding: 0.75rem;
		border: 1px dashed var(--soft);
		border-radius: var(--radius);
		font-family: var(--font-ui);
		font-size: var(--ui-size);
	}

	.add {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-top: 0.75rem;
	}

	.add .button {
		white-space: nowrap;
	}

	/* Feature 022: the list's own width decides, so a narrow column gets the phone layout too.
	   Up to 32rem the buttons stay in the row and a section's type goes above its line */
	.items {
		container: items / inline-size;
	}

	@container items (max-width: 32rem) {
		summary {
			padding-right: 8.75rem;
		}

		.item:has(.eye) summary {
			padding-right: 10.75rem;
		}

		.summary-text {
			flex-direction: column;
			gap: 0.1rem;
		}

		.item-actions {
			right: 0.25rem;
			gap: 0;
		}
	}

	/* Very narrow: the line gets the whole width, the buttons a row of their own under it */
	@container items (max-width: 22rem) {
		/* a fixed height: the line on top (2.6rem), the buttons' row under it (2.3rem) */
		summary,
		.item:has(.eye) summary {
			height: 5.2rem;
			padding: 0.3rem 0.75rem 2.3rem;
		}

		.item-actions {
			top: 2.95rem;
			left: 1.6rem;
			right: auto;
		}

		/* Feature 061: a rule can take two lines, so its buttons go above it, not under */
		.rules summary {
			height: auto;
			min-height: 5.2rem;
			padding: 2.5rem 0.75rem 0.4rem;
		}

		.rules .item-actions {
			top: 0.25rem;
		}

		.pin {
			flex-wrap: wrap;
			row-gap: 0.15rem;
		}

		.pin .line {
			flex: 1 1 0;
			min-width: 6rem;
		}

		.pin a {
			flex-basis: 100%;
			padding-left: 1.6rem;
		}
	}
</style>
