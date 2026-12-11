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
	}
</script>

<script lang="ts">
	import Fields from './Fields.svelte';
	import MarkdownField from './MarkdownField.svelte';
	import type { Field } from '#lib/server/cms/config.ts';
	import { previewSrc } from '#lib/media.ts';
	import { resolve } from '$app/paths';
	import type { PinnedPage } from '#lib/server/cms/config.ts';
	import { shrink, size } from '#lib/shrink.ts';
	import { fieldsOfItem, KEY, summaryOf, type Item, type Values } from '#lib/structures.ts';
	import { ui } from '#lib/ui/context.ts';

	const { t } = ui();

	interface Props {
		fields: Field[];
		values: Values;
		ctx: FormContext;
		/** input name prefix: "seo." or "songs.3." */
		prefix?: string;
	}

	let { fields, values, ctx, prefix = '' }: Props = $props();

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
	/** the `hidden` switch of a section is its eye button, not a field in its body */
	const isEye = (field: Field, f: Field) => !!field.types && f.name === 'hidden' && f.type === 'boolean';
	const AUDIO = /\.(mp3|m4a|aac|wav|ogg|oga|flac|opus)$/i;

	// Enter in the title saves, as in any one-line field
	function titleKey(e: KeyboardEvent) {
		if (e.key === 'Enter' && !e.isComposing) {
			e.preventDefault();
			(e.currentTarget as HTMLTextAreaElement).form?.requestSubmit();
		}
	}

	/** Feature 026: a color picked, shown as its code */
	let hex = $state<Record<string, string>>({});

	/** Feature 022: what happened to a chosen photo, by input id */
	let photo = $state<Record<string, string>>({});

	function choosePhoto(e: Event, id: string) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		const transform = ctx.media?.transform;
		if (!file || !transform) return;
		photo[id] = t('upload.shrinking');
		const job = shrink(file, transform).then((done) => {
			if (input.files?.[0] !== file) return; // another file was chosen meanwhile
			if (!done) {
				photo[id] = '';
				return;
			}
			const list = new DataTransfer();
			list.items.add(done.file);
			input.files = list.files;
			photo[id] = t('upload.shrunk', { from: size(file.size), to: size(done.file.size), width: done.width, height: done.height });
		});
		ctx.pending.add(job);
		job.finally(() => ctx.pending.delete(job));
	}

	/** Feature 025: how an upload to the bucket goes, by input id */
	let sent = $state<Record<string, string>>({});
	const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;

	/**
	 * Feature 025: straight from the browser to the bucket, with a one-time link
	 * from the server. The field then holds the file's address. If that fails
	 * (the bucket doesn't allow this address yet, say), the file stays in the
	 * form and goes with it when saving.
	 */
	function toBucket(e: Event, id: string) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		const field = document.getElementById(id) as HTMLInputElement | null;
		if (!file || !field) return;
		sent[id] = t('upload.sending', { name: file.name });
		const job = (async () => {
			const res = await fetch(resolve('/media/upload-url'), {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ name: file.name, type: file.type, size: file.size })
			});
			if (!res.ok) throw new Error((await res.text()).replace(/<[^>]+>/g, '').trim().slice(0, 200) || `error ${res.status}`);
			const link = (await res.json()) as { url: string; headers: Record<string, string>; publicUrl: string };
			await new Promise<void>((done, fail) => {
				const xhr = new XMLHttpRequest();
				xhr.open('PUT', link.url);
				for (const [k, v] of Object.entries(link.headers)) xhr.setRequestHeader(k, v);
				xhr.upload.onprogress = (p) => {
					if (p.lengthComputable) sent[id] = t('upload.progress', { name: file.name, percent: Math.round((p.loaded / p.total) * 100), size: mb(file.size) });
				};
				xhr.onload = () => (xhr.status < 300 ? done() : fail(new Error(t('upload.storageAnswered', { status: xhr.status }))));
				xhr.onerror = () => fail(new Error(t('upload.storageUnreachable')));
				xhr.send(file);
			});
			if (input.files?.[0] !== file) return;
			field.value = link.publicUrl;
			input.value = '';
			sent[id] = t('upload.sent', { name: file.name, size: mb(file.size) });
			ctx.changed();
		})().catch((err: Error) => {
			sent[id] = t('upload.later', { reason: err.message });
		});
		ctx.pending.add(job);
		job.finally(() => ctx.pending.delete(job));
	}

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
	{@const describedby = [error && `${id}-error`, field.hint && `${id}-hint`].filter(Boolean).join(' ') || undefined}
	<div class="field" class:invalid={error} class:structure={field.type === 'object' || field.type === 'list'}>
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
		{:else if field.type === 'object'}
			<fieldset class="group" aria-describedby={describedby}>
				<legend>{field.label}</legend>
				{@render hint(field, id)}
				<Fields fields={field.fields ?? []} values={(values[field.name] as Values) ?? {}} {ctx} prefix="{name}." />
			</fieldset>
		{:else if field.type === 'list' && field.single}
			{@render valuesList(field, name, id, describedby)}
		{:else if field.type === 'list'}
			{@render list(field, name, id, describedby)}
		{:else}
			<label for={id}>
				{field.label}{#if field.required}{@render required()}{/if}
			</label>
			{#if field.type === 'string' && name === ctx.titleField}
				{@const title = text(values[field.name])}
				<!-- a textarea so a long title wraps; rows is the fallback where field-sizing is not supported -->
				<textarea
					{id}
					class="title"
					{name}
					rows={Math.min(4, Math.max(1, Math.ceil(title.length / 38)))}
					required={field.required}
					aria-invalid={!!error}
					aria-describedby={describedby}
					onkeydown={titleKey}>{title}</textarea
				>
			{:else if field.type === 'string' || field.type === 'date'}
				<input
					{id}
					type={field.type === 'date' ? 'date' : 'text'}
					{name}
					value={text(values[field.name])}
					required={field.required}
					aria-invalid={!!error}
					aria-describedby={describedby}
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
				{@const current = text(values[field.name])}
				{@const inBucket = !!field.bucket && !!ctx.media?.bucket && current.startsWith(`${ctx.media.bucket.publicUrl}/`)}
				{@const src = inBucket ? current : ctx.media ? previewSrc(current, ctx.media) : null}
				{@const image = field.type === 'image'}
				<div class="image" class:file={!image}>
					{#if src && image}
						<img {src} alt={field.label} />
					{/if}
					<div class="image-inputs">
						<input
							{id}
							type="text"
							{name}
							value={current}
							list={ctx.media?.files.length ? `${id}-files` : undefined}
							placeholder={ctx.media ? `${ctx.media.url}/…` : ''}
							aria-invalid={!!error}
							aria-describedby={describedby}
						/>
						{#if ctx.media?.files.length}
							<datalist id="{id}-files">
								{#each ctx.media.files as url (url)}<option value={url}></option>{/each}
							</datalist>
						{/if}
						{#if src && !image && AUDIO.test(current)}
							<audio class="player" controls preload="none" {src}></audio>
						{/if}
						<label class="upload" for="{id}-upload">{image ? t('upload.image') : t('upload.file')}</label>
						{#if image}
							<input
								id="{id}-upload"
								type="file"
								name="{name}__upload"
								accept="image/png,image/jpeg,image/gif,image/webp,image/avif"
								onchange={(e) => choosePhoto(e, id)}
							/>
							{#if photo[id]}<p class="muted hint" role="status">{photo[id]}</p>{/if}
							<p class="muted hint">
								{ctx.media?.transform ? t('upload.imageHintWebp', { px: ctx.media.transform.maxSize }) : t('upload.imageHint')}
							</p>
						{:else if field.bucket}
							<input id="{id}-upload" type="file" name="{name}__upload" accept={field.accept} onchange={(e) => toBucket(e, id)} />
							{#if sent[id]}<p class="muted hint" role="status">{sent[id]}</p>{/if}
							<p class="muted hint">
								{ctx.media?.bucket ? t('upload.bucketHintMax', { mb: Math.round(ctx.media.bucket.maxSize / 1024 / 1024) }) : t('upload.bucketHint')}
							</p>
						{:else}
							<input id="{id}-upload" type="file" name="{name}__upload" accept={field.accept} />
							<p class="muted hint">{t('upload.fileHint')}</p>
						{/if}
					</div>
				</div>
			{:else if field.type === 'markdown'}
				<MarkdownField {id} {name} value={text(values[field.name])} label={field.label ?? field.name} required={field.required} invalid={!!error} {describedby} plain={field.editor === 'plain'} inline={field.inline} />
			{:else}
				<textarea {id} {name} rows="4" required={field.required} aria-invalid={!!error} aria-describedby={describedby}
					>{text(values[field.name])}</textarea
				>
			{/if}
			{@render hint(field, id)}
		{/if}
		{#if error}<p class="error" id="{id}-error">{error}</p>{/if}
	</div>
{/snippet}

{#snippet pin(p: PinnedPage, at: 'first' | 'last')}
	<!-- Feature 022: a page that is always first or last, edited on its own screen -->
	<div class="pin {at}">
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
	<fieldset class="items" aria-describedby={describedby}>
		<legend>
			{field.label}{#if field.required}{@render required()}{/if}
			<span class="count">{items.length}</span>
		</legend>
		{@render hint(field, id)}
		{#if field.pinned?.first}{@render pin(field.pinned.first, 'first')}{/if}
		{#if items.length}
			<ol class:pinned-above={field.pinned?.first} class:pinned-below={field.pinned?.last}>
				{#each items as item, i (item[KEY])}
					{@const at = `${name}.${item[KEY]}`}
					{@const type = field.types?.find((t) => t.name === item.type)}
					{@const itemFields = fieldsOfItem(field, item.type)}
					{@const eye = itemFields.find((f) => isEye(field, f))}
					{@const summary = summaryOf(field, item, i)}
					<li
						class="item"
						class:over={over === item[KEY] && dragging?.key !== item[KEY]}
						class:invalid={hasError(at)}
						data-item={summary}
						ondragover={(e) => dragOver(e, name, item[KEY])}
						ondragleave={() => (over = null)}
						ondrop={(e) => drop(e, name, item[KEY])}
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
								<span class="summary-text">
									{#if type}<span class="kind">{type.label}</span>{/if}
									<span class="line">{summary}</span>
								</span>
							</summary>
							<div class="item-body">
								{#if field.types && !type}
									<p class="notice">{t('list.unknownType', { type: item.type ?? '' })}</p>
								{/if}
								<Fields fields={itemFields.filter((f) => !isEye(field, f))} values={item} {ctx} prefix="{at}." />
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
		{#if field.pinned?.last}{@render pin(field.pinned.last, 'last')}{/if}
		{#if !field.fixed && (field.max === undefined || items.length < field.max)}<div class="add">
			{#if field.types}
				{#each field.types as ty (ty.name)}
					<button class="button quiet" type="submit" name="__op" value="add|{name}|{ty.name}" formnovalidate>+ {ty.label}</button>
				{/each}
			{:else}
				<button class="button quiet" type="submit" name="__op" value="add|{name}" formnovalidate>+ {t('list.add', { one })}</button>
			{/if}
		</div>{/if}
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
					<Fields fields={[{ ...child, label: `${child.label} ${i + 1}` }]} values={item} {ctx} prefix="{at}." />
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
			<div class="add"><button class="button quiet" type="submit" name="__op" value="add|{name}" formnovalidate>+ {t('list.addValue', { one: field.labelSingular ?? child.label })}</button></div>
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
		border: 1px solid var(--rule);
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

	.error {
		margin: 0.35rem 0 0;
	}

	.invalid > input,
	.invalid > textarea,
	.invalid > select {
		border-width: 2px;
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

	.image {
		display: flex;
		gap: 1.25rem;
		align-items: flex-start;
	}

	.image img {
		width: 6rem;
		height: 6rem;
		object-fit: contain;
		border: 1px solid var(--rule);
		background: var(--hover);
	}

	.image-inputs {
		flex: 1;
		min-width: 0; /* the file input must not push the page wider (feature 013) */
	}

	.image-inputs input[type='file'] {
		max-width: 100%;
	}

	.player {
		display: block;
		width: 100%;
		height: 2.25rem;
		margin-top: 0.75rem;
	}

	@media (max-width: 40rem) {
		.image {
			gap: 0.9rem;
		}

		.image img {
			width: 4.5rem;
			height: 4.5rem;
		}
	}

	.upload {
		margin-top: 0.9rem;
		font-size: 0.9rem;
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
