<script lang="ts">
	import { enhance } from '$app/forms';
	import type { Field } from '#lib/server/cms/config.ts';
	import { previewSrc, type MediaInfo } from '#lib/media.ts';
	import type { SaveState } from '#lib/save-state.svelte.ts';
	import type { SubmitFunction } from '$app/forms';

	interface Props {
		fields: Field[];
		values: Record<string, string | boolean | string[]>;
		errors?: Record<string, string>;
		action?: string;
		/** Version of the entry this form was loaded with (FR-206). */
		sha?: string;
		/** Feature 009: the media folder, for image fields */
		media?: MediaInfo | null;
		/** Feature 014: the top bar's Save button points at the form by this id */
		id?: string;
		/** Feature 016: where the entry stands, shown in the top bar */
		save?: SaveState;
		/** Feature 018: someone else is editing; the fields can be read, not changed */
		readOnly?: boolean;
	}

	let { fields, values, errors = {}, action = '', sha, media = null, id: formId = 'entry-form', save, readOnly = false }: Props = $props();

	// Feature 016: say "Saving…" before the server answers, and keep what was
	// typed when it doesn't (FR-1602, FR-1603).
	const submit: SubmitFunction = () => {
		save?.start();
		return async ({ result, update }) => {
			if (result.type === 'error') return save?.failed(); // no answer: leave the form as it is
			await update({ reset: false });
			if (result.type === 'failure') save?.failed();
			else save?.done();
		};
	};

	/** Feature 014: these go to the details column, the rest stays in the main one */
	const DETAIL_TYPES = ['date', 'select', 'reference', 'boolean'];
	const mainFields = $derived(fields.filter((f) => !DETAIL_TYPES.includes(f.type)));
	const detailFields = $derived(fields.filter((f) => DETAIL_TYPES.includes(f.type)));
	// the first main field, when it is text, is the entry's title: large, and it wraps
	const titleField = $derived(mainFields[0]?.type === 'string' ? mainFields[0].name : undefined);

	// Enter in the title saves, as in any one-line field
	function titleKey(e: KeyboardEvent) {
		if (e.key === 'Enter' && !e.isComposing) {
			e.preventDefault();
			(e.currentTarget as HTMLTextAreaElement).form?.requestSubmit();
		}
	}

	const hasImages = $derived(fields.some((f) => f.type === 'image'));
	const asList = (v: unknown) => (Array.isArray(v) ? v.map(String) : v ? [String(v)] : []);
	/** Feature 008: stored values that are no longer options stay visible, so saving keeps them */
	const extra = (field: Field) => asList(values[field.name]).filter((v) => !field.options?.includes(v));
	/** Feature 019: a reference shows the entry's title, a select its value */
	const labelOf = (field: Field, value: string) => field.labels?.[value] ?? value;
	const missing = (field: Field) => (field.type === 'reference' ? ' (missing)' : ' (not in the list)');
</script>

<!-- Works as a plain HTML form; use:enhance only avoids the full page reload (FR-012). -->
<form
	id={formId}
	class="entry-form"
	method="POST"
	{action}
	use:enhance={submit}
	oninput={() => save?.changed()}
	onchange={() => save?.changed()}
	novalidate
	enctype={hasImages ? 'multipart/form-data' : undefined}
>
	<!-- one disabled fieldset turns every field read-only, and takes no room -->
	<fieldset class="lock" disabled={readOnly}>
	<div class="editor-main">
		{#if errors._}<p class="notice" role="alert">{errors._}</p>{/if}
		{#if sha}<input type="hidden" name="sha" value={sha} />{/if}
		{#each mainFields as field (field.name)}{@render input(field)}{/each}
	</div>
	{#if detailFields.length}
		<div class="editor-details" aria-label="Details" role="group">
			{#each detailFields as field (field.name)}{@render input(field)}{/each}
		</div>
	{/if}
	</fieldset>
</form>

{#snippet required()}<span class="req" aria-hidden="true">&nbsp;· required</span>{/snippet}

{#snippet input(field: Field)}
		{@const id = `field-${field.name}`}
		{@const error = errors[field.name]}
		{@const describedby = error ? `${id}-error` : undefined}
		<div class="field" class:invalid={error}>
			{#if field.type === 'boolean'}
				<label>
					<input type="checkbox" name={field.name} checked={values[field.name] === true} />
					{field.label}
				</label>
			{:else if (field.type === 'select' || field.type === 'reference') && field.multiple}
				<fieldset aria-describedby={describedby}>
					<legend>
						{field.label}{#if field.required}{@render required()}{/if}
					</legend>
					{#each [...(field.options ?? []), ...extra(field)] as option (option)}
						<label class="choice">
							<input
								type="checkbox"
								name={field.name}
								value={option}
								checked={asList(values[field.name]).includes(option)}
							/>
							{labelOf(field, option)}{#if !field.options?.includes(option)}<span class="muted">{missing(field)}</span>{/if}
						</label>
					{/each}
				</fieldset>
			{:else}
				<label for={id}>
					{field.label}{#if field.required}{@render required()}{/if}
				</label>
				{#if field.type === 'string' && field.name === titleField}
					{@const title = String(values[field.name] ?? '')}
					<!-- a textarea so a long title wraps; rows is the fallback where field-sizing is not supported -->
					<textarea
						{id}
						class="title"
						name={field.name}
						rows={Math.min(4, Math.max(1, Math.ceil(title.length / 38)))}
						required={field.required}
						aria-invalid={!!error}
						aria-describedby={describedby}
						onkeydown={titleKey}>{title}</textarea
					>
				{:else if field.type === 'string'}
					<input
						{id}
						type="text"
						name={field.name}
						value={values[field.name] ?? ''}
						required={field.required}
						aria-invalid={!!error}
						aria-describedby={describedby}
					/>
				{:else if field.type === 'date'}
					<input
						{id}
						type="date"
						name={field.name}
						value={values[field.name] ?? ''}
						required={field.required}
						aria-invalid={!!error}
						aria-describedby={describedby}
					/>
				{:else if field.type === 'select' || field.type === 'reference'}
					{@const current = String(values[field.name] ?? '')}
					<select {id} name={field.name} required={field.required} aria-invalid={!!error} aria-describedby={describedby}>
						<option value="">—</option>
						{#each field.options ?? [] as option (option)}
							<option value={option} selected={option === current}>{labelOf(field, option)}</option>
						{/each}
						{#each extra(field) as option (option)}
							<option value={option} selected>{option}{missing(field)}</option>
						{/each}
					</select>
				{:else if field.type === 'image'}
					{@const current = String(values[field.name] ?? '')}
					{@const src = media ? previewSrc(current, media) : null}
					<div class="image">
						{#if src}
							<img {src} alt={field.label} />
						{/if}
						<div class="image-inputs">
							<input
								{id}
								type="text"
								name={field.name}
								value={current}
								list={media?.files.length ? `${id}-files` : undefined}
								placeholder={media ? `${media.url}/…` : ''}
								aria-invalid={!!error}
								aria-describedby={describedby}
							/>
							{#if media?.files.length}
								<datalist id="{id}-files">
									{#each media.files as url (url)}<option value={url}></option>{/each}
								</datalist>
							{/if}
							<label class="upload" for="{id}-upload">Upload an image</label>
							<input id="{id}-upload" type="file" name="{field.name}__upload" accept="image/png,image/jpeg,image/gif,image/webp,image/avif" />
							<p class="muted hint">PNG, JPEG, GIF, WebP or AVIF, up to 4 MB. It’s saved with the entry.</p>
						</div>
					</div>
				{:else}
					<textarea
						{id}
						name={field.name}
						rows={field.type === 'markdown' ? 14 : 4}
						required={field.required}
						aria-invalid={!!error}
						aria-describedby={describedby}>{values[field.name] ?? ''}</textarea
					>
				{/if}
			{/if}
			{#if error}<p class="error" id="{id}-error">{error}</p>{/if}
		</div>
{/snippet}

<style>
	.lock {
		display: contents;
	}

	/* Feature 014: the form's two columns are items of the page's .editor-grid */
	.entry-form {
		display: contents;
	}

	.field {
		margin-bottom: 1.75rem;
	}

	.editor-details .field:last-child {
		margin-bottom: 0;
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

	.editor-main > .field:first-of-type input[type='text'] {
		font-family: var(--font-text);
		font-size: 1.9rem;
		font-weight: 600;
		line-height: 1.2;
		letter-spacing: -0.01em;
		padding-bottom: 0.5rem;
	}

	/* Soft: the title is large type on the page, not a box */
	:global([data-theme='soft']) .editor-main > .field:first-of-type input[type='text'] {
		font-size: 1.9rem;
		min-height: 0;
		padding: 0;
		border: 0;
		background: transparent;
	}

	.editor-details label:has(input[type='checkbox']):not(.choice) {
		display: flex;
		justify-content: space-between;
		align-items: center;
		min-height: 2.5rem;
		flex-direction: row-reverse;
	}

	.editor-details label:has(input[type='checkbox']):not(.choice) input {
		margin: 0;
	}

	.error {
		margin: 0.35rem 0 0;
	}

	.invalid input,
	.invalid textarea,
	.invalid select {
		border-width: 2px;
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
	}

	legend {
		padding: 0;
		margin-bottom: 0.35rem;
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
</style>
