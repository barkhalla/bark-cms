<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import { ui } from '#lib/ui/context.ts';
	import type { Key } from '#lib/ui/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const { t } = ui();

	const errorFor = (action: string) => (form?.action === action ? form.error : undefined);
	const typeKeys: Record<string, Key> = {
		string: 'type.string',
		text: 'type.text',
		date: 'type.date',
		datetime: 'type.datetime',
		boolean: 'type.boolean',
		markdown: 'type.markdown',
		select: 'type.select',
		image: 'type.image',
		reference: 'type.reference',
		// Feature 022
		number: 'type.number',
		file: 'type.file',
		object: 'type.object',
		list: 'type.list',
		color: 'type.color'
	};
	const typeLabel = (type: string) => (typeKeys[type] ? t(typeKeys[type]) : type);
	const typeOf = (field: { type: string; types?: unknown[] }) => (field.type === 'list' && field.types ? t('type.sections') : typeLabel(field.type));
	/** Feature 022: groups, items and sections hold fields of their own, written in bark.config.yml */
	const STRUCTURES = ['object', 'list'];
	const simpleTypes = $derived(data.types.filter((ty) => !STRUCTURES.includes(ty)));

	const here = $derived(resolve('/settings/collections/[collection]', { collection: data.collection.name }));
	const removeHref = (what: string) => `${here}?remove=${encodeURIComponent(what)}`;
	// A row is open after saving it, while its removal is confirmed, or when it has an error
	const isOpen = (name: string) => data.open === name || errorFor(`field:${name}`) !== undefined;
</script>

<p class="crumb"><a href={resolve('/settings/collections')}>← {t('settings.collections')}</a></p>
<div class="head">
	<h1>{data.collection.label}</h1>
	{#if !data.singles}<a href={resolve('/[collection]', { collection: data.collection.name })}>{t('settings.field.openEntries')}</a>{/if}
</div>

{#if data.saved && !form?.error}
	<p class="notice" role="status">{t('save.savedDot')}</p>
{/if}

{#if data.singles}
	<!-- Feature 022 -->
	<section>
		<header>
			<h2>{t('settings.col.singlePages')}</h2>
			<p>{t('settings.single.lead')}</p>
		</header>
		<div class="scroll">
			<table class="singles">
				<thead><tr><th scope="col">{t('settings.single.page')}</th><th scope="col">{t('entry.file')}</th><th scope="col" class="num">{t('settings.col.fields')}</th></tr></thead>
				<tbody>
					{#each data.singles as p (p.file)}
						<tr><th scope="row">{p.label}</th><td><code>{p.file}</code></td><td class="num">{p.fields}</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
		<p class="muted small"><a href={resolve('/settings/raw')}>{t('settings.single.editRaw')}</a>{t('settings.single.toAdd')}</p>
	</section>
{:else}
<!-- Each section flows top to bottom: title, one line, then its content -->
<section>
	<header>
		<h2>{t('settings.col.collection')}</h2>
		<p>{t('settings.field.collectionLead')}</p>
	</header>
	<form method="POST" action="?/updateCollection" class="panel">
		<input type="hidden" name="version" value={data.version} />
		{#if errorFor('updateCollection')}<p class="notice" role="alert">{errorFor('updateCollection')}</p>{/if}
		<div class="cols two">
			<div class="f">
				<label for="c-label">{t('settings.col.label')}</label>
				{#if data.collection.labelIn}
					<!-- Feature 051: written per language, so changed in the file, never flattened here -->
					<input id="c-label" type="text" value={data.collection.label} readonly aria-describedby="c-label-note" />
					{@render languagesNote('c-label-note', data.collection.labelIn)}
				{:else}
					<input id="c-label" name="label" type="text" value={data.collection.label} />
				{/if}
			</div>
			<div class="f">
				<label for="c-folder">{t('settings.col.folder')}</label>
				<input id="c-folder" name="folder" type="text" value={data.collection.folder} />
			</div>
		</div>
		{#if !data.singles}
			<!-- Feature 043: the list's order and the names of new files -->
			<div class="cols two">
				<div class="f">
					<label for="c-sort">{t('settings.col.sort')}</label>
					<select id="c-sort" name="sort">
						<option value="" selected={!data.collection.sort}>{t('settings.col.sortDefault')}</option>
						{#each data.sortable as field (field.name)}
							{#each ['asc', 'desc'] as order (order)}
								{@const value = `${field.name}:${order}`}
								<option {value} selected={data.collection.sort?.field === field.name && data.collection.sort.order === order}>{t(order === 'asc' ? 'settings.col.asc' : 'settings.col.desc', { label: field.label })}</option>
							{/each}
						{/each}
					</select>
				</div>
				<div class="f">
					<label for="c-slug">{t('settings.col.slug')}</label>
					<input id="c-slug" name="slug" type="text" value={data.collection.slug ?? ''} placeholder={'{{slug}}'} aria-describedby="c-slug-hint" spellcheck="false" />
					<p id="c-slug-hint" class="muted hint">{t('settings.col.slugHint')}</p>
				</div>
			</div>
		{/if}
		<div class="bar">
			<p class="muted hint">{t('settings.col.name')} <code>{data.collection.name}</code> · {t('settings.field.nameFixed')}</p>
			<button type="submit">{t('settings.field.saveCollection')}</button>
		</div>
	</form>
</section>

<section>
	<header>
		<h2>{t('settings.col.fields')}</h2>
		<p>{t('settings.field.lead')}</p>
	</header>

	<!-- The field table: one <details> per row; the shared name keeps one open at a time -->
	<div class="table">
		<div class="row th" aria-hidden="true">
			<span>{t('settings.col.label')}</span><span>{t('settings.field.key')}</span><span>{t('settings.field.type')}</span><span>{t('settings.field.required')}</span><span></span>
		</div>
		{#each data.collection.fields as field, i (field.name)}
			{@const error = errorFor(`field:${field.name}`)}
			<details name="field" data-field open={isOpen(field.name)}>
				<summary class="row">
					<!-- Feature 058: the column names are said, not only shown above -->
					<span data-cell="label">{field.label}</span>
					<span data-cell="key" class="key"><span class="visually-hidden">, {t('settings.field.key')}: </span>{field.name}</span>
					<span data-cell="type"><span class="visually-hidden">, {t('settings.field.type')}: </span>{typeOf(field)}</span>
					<span data-cell="required" data-required={field.required}>
						<span class="visually-hidden">, {t('settings.field.required')}: {field.required ? t('settings.field.yes') : t('settings.field.no')}</span>
						<span aria-hidden="true">{#if field.required}<span class="wide">{t('settings.field.yes')}</span><span class="narrow">{t('settings.field.required')}</span>{:else}—{/if}</span>
					</span>
					<span class="chevron" aria-hidden="true"></span>
				</summary>
				<div class="editor" data-editor>
					{#if error}<p class="notice" role="alert">{error}</p>{/if}
					<form method="POST" action="?/updateField">
						<input type="hidden" name="version" value={data.version} />
						<input type="hidden" name="field" value={field.name} />
						<div class="cols three">
							<div class="f">
								<label for="f-{i}-label">{t('settings.col.label')}</label>
								{#if field.labelIn}
									<input id="f-{i}-label" type="text" value={field.label} readonly aria-describedby="f-{i}-label-note" />
									{@render languagesNote(`f-${i}-label-note`, field.labelIn)}
								{:else}
									<input id="f-{i}-label" name="label" type="text" value={field.label} />
								{/if}
							</div>
							<div class="f">
								<label for="f-{i}-name">{t('settings.field.key')}</label>
								<input id="f-{i}-name" name="name" type="text" value={field.name} class="mono" />
							</div>
							<div class="f">
								<label for="f-{i}-type">{t('settings.field.type')}</label>
								{#if STRUCTURES.includes(field.type)}
									<input id="f-{i}-type" type="text" value={typeOf(field)} readonly />
								{:else}
									<select id="f-{i}-type" name="type">
										{#each simpleTypes as ty (ty)}
											<option value={ty} selected={ty === field.type}>{typeLabel(ty)}</option>
										{/each}
									</select>
								{/if}
							</div>
						</div>
						{#if STRUCTURES.includes(field.type)}
							<p class="muted structure-note">
								{t('settings.field.structureNote')} <a href={resolve('/settings/raw')}>{t('settings.single.editRawLower')}</a>.
							</p>
						{/if}
						{@render typeExtras(`f-${i}`, field)}
						<div class="bar">
							<div class="checks">
								<label class="check">
									<input type="checkbox" name="required" checked={field.required} /> {t('settings.field.required')}
								</label>
								<label class="check only-choice">
									<input type="checkbox" name="multiple" checked={field.multiple} /> {t('settings.field.multiple')}
								</label>
								<label class="check only-image">
									<input type="checkbox" name="preview" checked={field.preview} /> {t('settings.field.preview')}
								</label>
								<label class="check only-badge">
									<input type="checkbox" name="badge" checked={!!field.badge} /> {t('settings.field.badge')}
								</label>
							</div>
							<button type="submit">{t('save.button.save')}<span class="visually-hidden"> ({field.label})</span></button>
						</div>
					</form>
					<div class="foot">
						<form method="POST" action="?/moveField">
							<input type="hidden" name="version" value={data.version} />
							<input type="hidden" name="field" value={field.name} />
							<button class="link" name="direction" value="up" disabled={i === 0}>↑ {t('settings.field.up')}<span class="visually-hidden"> ({field.label})</span></button>
							<button
								class="link"
								name="direction"
								value="down"
								disabled={i === data.collection.fields.length - 1}>↓ {t('settings.field.down')}<span class="visually-hidden"> ({field.label})</span></button
							>
						</form>
						<a href={removeHref(field.name)} data-sveltekit-reset="false">{t('settings.field.removeDots')}<span class="visually-hidden"> ({field.label})</span></a>
					</div>
				</div>
			</details>
		{/each}
	</div>

	<form method="POST" action="?/addField" class="panel add">
		<h3>{t('settings.field.addTitle')}</h3>
		{#if errorFor('addField')}<p class="notice" role="alert">{errorFor('addField')}</p>{/if}
		<input type="hidden" name="version" value={data.version} />
		<div class="cols three">
			<div class="f">
				<label for="n-label">{t('settings.col.label')}</label>
				<input id="n-label" name="label" type="text" placeholder={t('settings.field.labelExample')} />
			</div>
			<div class="f">
				<label for="n-name">{t('settings.field.key')} <span class="opt">{t('settings.optional')}</span></label>
				<input id="n-name" name="name" type="text" placeholder={t('settings.col.fromLabel')} class="mono" />
			</div>
			<div class="f">
				<label for="n-type">{t('settings.field.type')}</label>
				<select id="n-type" name="type">
					{#each simpleTypes as ty (ty)}
						<option value={ty}>{typeLabel(ty)}</option>
					{/each}
				</select>
			</div>
		</div>
		{@render typeExtras('n')}
		<div class="bar">
			<div class="checks">
				<label class="check"><input type="checkbox" name="required" /> {t('settings.field.required')}</label>
				<label class="check only-choice"><input type="checkbox" name="multiple" /> {t('settings.field.multiple')}</label>
				<label class="check only-image"><input type="checkbox" name="preview" /> {t('settings.field.preview')}</label>
				<label class="check only-badge"><input type="checkbox" name="badge" /> {t('settings.field.badge')}</label>
			</div>
			<button type="submit">{t('settings.field.add')}</button>
		</div>
	</form>
</section>
{/if}

<section data-danger>
	<header>
		<h2>{t('settings.danger.title')}</h2>
		<p>{t('settings.danger.lead')}</p>
	</header>
	{#if errorFor('removeCollection')}<p class="notice" role="alert">{errorFor('removeCollection')}</p>{/if}
	<a class="button quiet" href={removeHref('collection')} data-sveltekit-reset="false">{t('settings.danger.removeDots')}</a>
</section>

{#snippet languagesNote(id: string, labelIn: Record<string, string>)}
	<p {id} class="muted hint">
		{t('settings.field.languagesNote', { langs: Object.keys(labelIn).join(', ') })} <a href={resolve('/settings/raw')}>{t('settings.single.editRawLower')}</a>.
	</p>
{/snippet}

<!--
	Type-specific inputs (features 008, 009). CSS shows them only while their type
	is chosen (form:has(option:checked)), so this works without JavaScript.
-->
{#snippet typeExtras(prefix: string, field?: (typeof data.collection.fields)[number])}
	<div class="cols two only-select extras">
		<div class="f">
			<label for="{prefix}-options">{t('settings.field.options')}</label>
			<textarea id="{prefix}-options" name="options" rows="4" placeholder={t('settings.field.onePerLine')}
				>{field && !field.list ? (field.options ?? []).join('\n') : ''}</textarea
			>
		</div>
		<div class="f">
			<label for="{prefix}-list">{t('settings.field.orList')}</label>
			<select id="{prefix}-list" name="list">
				<option value="">—</option>
				{#each data.lists as list (list)}
					<option value={list} selected={field?.list === list}>{list}</option>
				{/each}
			</select>
			<p class="muted hint small">{t('settings.field.editListsIn')} <a href={resolve('/settings/lists')}>{t('nav.settings')} → {t('settings.lists')}</a>.</p>
		</div>
	</div>
	<!-- Feature 019 -->
	<div class="cols two only-reference extras">
		<div class="f">
			<label for="{prefix}-collection">{t('settings.field.entriesFrom')}</label>
			<select id="{prefix}-collection" name="collection">
				<option value="">—</option>
				{#each data.collections as c (c.name)}
					<option value={c.name} selected={field?.collection === c.name}>{c.label}</option>
				{/each}
			</select>
			<p class="muted hint small">{t('settings.field.referenceHint')}</p>
		</div>
	</div>
	<!-- Feature 055: lengths, for text fields; empty means no limit -->
	<fieldset class="only-text extras length">
		<legend>{t('settings.field.length')}</legend>
		<div class="limits">
			<label class="limit" for="{prefix}-min">
				{t('settings.field.atLeast')}
				<input id="{prefix}-min" name="min_length" type="number" min="1" step="1" inputmode="numeric" value={field?.minLength ?? ''} />
				<span class="muted">{t('settings.field.characters')}</span>
			</label>
			<label class="limit" for="{prefix}-max">
				{t('settings.field.atMost')}
				<input id="{prefix}-max" name="max_length" type="number" min="1" step="1" inputmode="numeric" value={field?.maxLength ?? ''} />
				<span class="muted">{t('settings.field.characters')}</span>
			</label>
		</div>
		<label class="check"><input type="checkbox" name="hard_limit" checked={!!field?.hardLimit} /> {t('settings.field.hardLimit')}</label>
		<p class="muted hint small">{t('settings.field.hardLimitHint')}</p>
	</fieldset>
	<!-- Feature 057: alternative text for the pictures -->
	<div class="f only-alt extras">
		<label for="{prefix}-alt">{t('settings.field.alt')}</label>
		<select id="{prefix}-alt" name="alt">
			<option value="" selected={!field?.alt}>{t('settings.field.altNo')}</option>
			<option value="true" selected={field?.alt === true}>{t('settings.field.altAsk')}</option>
			<option value="required" selected={field?.alt === 'required'}>{t('settings.field.altRequired')}</option>
		</select>
	</div>
	{#if !data.hasMedia}
		<p class="muted hint small only-image extras">
			{t('settings.field.needsMedia')} <a href={resolve('/settings/media')}>{t('nav.settings')} → {t('nav.media')}</a>.
		</p>
	{/if}
{/snippet}

{#if data.removing}
	<ConfirmDialog title={t('media.removeTitle', { name: data.removing.label })} cancelHref={here}>
		{#if data.removing.kind === 'field'}
			<p>{t('settings.field.removeBody')}</p>
		{:else}
			<p>
				{t('settings.danger.removeBefore', { name: data.removing.label })} <code>/{data.collection.folder}</code>{t('settings.danger.removeAfter')}
			</p>
		{/if}
		<form
			method="POST"
			action={data.removing.kind === 'field' ? '?/removeField' : '?/removeCollection'}
			class="actions"
		>
			<input type="hidden" name="version" value={data.version} />
			<input type="hidden" name="field" value={data.removing.name} />
			<input type="hidden" name="confirm" value="yes" />
			<a href={here} class="button quiet">{t('common.cancel')}</a>
			<button type="submit">{data.removing.kind === 'field' ? t('settings.field.remove') : t('settings.danger.remove')}</button>
		</form>
	</ConfirmDialog>
{/if}

<style>
	.singles {
		width: 100%;
		border-collapse: collapse;
		margin-bottom: 0.75rem;
	}

	.singles :is(th, td) {
		text-align: left;
		padding: 0.6rem 0.75rem 0.6rem 0;
		border-bottom: 1px solid var(--soft);
		font-weight: normal;
	}

	.singles thead th {
		font-size: 0.7rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--muted);
	}

	.singles .num {
		text-align: right;
		padding-right: 0;
	}

	.structure-note {
		margin: 0.75rem 0 0;
		font-size: 0.85rem;
	}

	.crumb {
		margin: 0 0 0.5rem;
	}

	.head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		margin-bottom: 0.5rem;
	}

	/* Sections flow top to bottom */
	section {
		padding: 2.25rem 0 2.5rem;
		border-top: 1px solid var(--rule);
	}

	section > header {
		margin-bottom: 1.25rem;
	}

	section > header h2 {
		margin: 0 0 0.3rem;
		font-size: 1.3rem;
		font-weight: 600;
	}

	section > header p {
		margin: 0;
		max-width: 34rem;
		font-size: 0.9rem;
		line-height: 1.5;
		color: var(--muted);
	}

	/* Labels are small capitals in grey; values sit in white boxes. */
	.f label {
		display: block;
		margin-bottom: 0.4rem;
		font-size: 0.72rem;
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--muted);
	}

	.f .opt {
		text-transform: none;
		letter-spacing: 0;
		font-style: italic;
	}

	.f input[type='text'],
	.f select {
		width: 100%;
		box-sizing: border-box;
		height: 2.6rem;
		padding: 0 0.7rem;
		font: inherit;
		font-size: 1rem;
		color: var(--ink);
		background-color: var(--paper);
		border: 1px solid #9a9a9a;
		border-radius: 0;
	}

	/* room for the chevron (drawn in app.css) */
	.f select {
		padding-right: 2.4rem;
	}

	.f input[type='text']:focus,
	.f select:focus {
		border-color: var(--ink);
		outline: 2px solid var(--ink);
		outline-offset: -1px;
	}

	.f input.mono {
		font-family: ui-monospace, 'SF Mono', Menlo, monospace;
		font-size: 0.85rem;
	}

	.f input::placeholder {
		color: #9a9a9a;
		font-style: italic;
	}

	.cols {
		display: grid;
		gap: 1rem;
	}

	/* feature 043: a second row of fields, as far below as the columns are apart */
	.cols + .cols {
		margin-top: 1rem;
	}

	.cols.two {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}

	.cols.three {
		grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) minmax(0, 1fr);
	}

	@media (max-width: 40rem) {
		.cols.two,
		.cols.three {
			grid-template-columns: 1fr;
		}
	}

	.bar {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		margin-top: 1.1rem;
	}

	.bar button {
		white-space: nowrap;
	}

	.hint {
		margin: 0;
		font-size: 0.85rem;
		font-style: italic;
	}

	.check {
		display: inline-flex;
		align-items: center;
		margin: 0;
		font-size: 0.95rem;
	}

	/* The field table */
	.table {
		border-top: 2px solid var(--ink);
	}

	.row {
		display: grid;
		grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) minmax(0, 1fr) 5rem 1rem;
		gap: 1rem;
		align-items: center;
		padding: 0.75rem 0.75rem;
		border-bottom: 1px solid var(--rule);
	}

	.row > span {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.th {
		padding-top: 0.5rem;
		padding-bottom: 0.5rem;
		font-size: 0.72rem;
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--muted);
	}

	summary.row {
		cursor: pointer;
		list-style: none;
		transition: background 0.12s ease;
	}

	summary.row::-webkit-details-marker {
		display: none;
	}

	summary.row:hover {
		background: var(--hover);
	}

	/* The open row: light grey and bold, so black stays for the main action */
	details[open] > summary.row {
		background: #e6e6e6;
		border-bottom-color: #e6e6e6;
	}

	details[open] > summary.row [data-cell='label'] {
		font-weight: 600;
	}

	.key {
		font-family: ui-monospace, 'SF Mono', Menlo, monospace;
		font-size: 0.8rem;
	}

	.narrow {
		display: none;
	}

	/* Phones (feature 013): each field on two lines, label, then key · type · Required */
	@media (max-width: 40rem) {
		.th {
			display: none;
		}

		.row {
			grid-template-columns: auto auto 1fr 1rem;
			grid-template-areas:
				'label label label chevron'
				'key type required chevron';
			gap: 0.2rem 0.9rem;
		}

		.row > span {
			white-space: normal;
			overflow-wrap: anywhere;
		}

		[data-cell='label'] {
			grid-area: label;
		}

		[data-cell='key'] {
			grid-area: key;
		}

		[data-cell='type'],
		[data-cell='required'] {
			font-size: 0.85rem;
			color: var(--muted);
		}

		[data-cell='type'] {
			grid-area: type;
		}

		[data-cell='required'] {
			grid-area: required;
		}

		[data-required='false'] {
			visibility: hidden;
		}

		.row .chevron {
			grid-area: chevron;
		}

		.wide {
			display: none;
		}

		.narrow {
			display: inline;
		}

		.bar {
			flex-wrap: wrap;
		}
	}

	.chevron {
		width: 0.45rem;
		height: 0.45rem;
		border-right: 1.5px solid currentColor;
		border-bottom: 1.5px solid currentColor;
		transform: translateY(-0.15rem) rotate(45deg);
	}

	details[open] .chevron {
		transform: translateY(0.1rem) rotate(225deg);
	}

	/* The open row: a light panel hanging from the black row */
	.editor {
		padding: 1.4rem 1.25rem 1.1rem;
		background: #f6f6f6;
		border: 1px solid #e6e6e6;
		border-top: 0;
		border-bottom: 1px solid var(--rule);
		margin-bottom: 0.75rem;
	}

	.foot {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		margin-top: 1.1rem;
		padding-top: 0.85rem;
		border-top: 1px solid #d6d6d6;
		font-size: 0.9rem;
	}

	.foot form {
		display: flex;
		gap: 1.25rem;
	}

	button.link {
		background: none;
		border: 0;
		padding: 0;
		color: var(--ink);
		text-decoration: underline;
		text-underline-offset: 0.2em;
		font-size: 0.9rem;
	}

	button.link:disabled {
		color: var(--muted);
		text-decoration: none;
		cursor: default;
	}

	/* "Add a field" and the collection form: the same panel, framed */
	.panel {
		padding: 1.4rem 1.25rem 1.25rem;
		border: 1px solid var(--ink);
	}

	.add {
		margin-top: 2rem;
	}

	.add h3 {
		margin: 0 0 1rem;
		font-size: 1rem;
		font-weight: 600;
	}

	/* Type-specific inputs: hidden unless their type is the chosen one */
	.only-select,
	.only-reference,
	.only-choice,
	.only-image,
	.only-badge {
		display: none;
	}

	form:has(select[name='type'] option[value='select']:checked) .only-select,
	form:has(select[name='type'] option[value='reference']:checked) .only-reference {
		display: grid;
	}

	form:has(select[name='type'] option[value='select']:checked) label.only-choice,
	form:has(select[name='type'] option[value='reference']:checked) label.only-choice,
	form:has(select[name='type'] option[value='image']:checked) label.only-image,
	form:has(select[name='type'] option[value='boolean']:checked) label.only-badge,
	form:has(select[name='type'] option[value='select']:checked) label.only-badge {
		display: inline-flex;
	}

	form:has(select[name='type'] option[value='image']:checked) p.only-image {
		display: block;
	}

	/* Feature 057 */
	.only-alt {
		display: none;
		max-width: 16rem;
	}

	form:has(select[name='type'] option[value='image']:checked) .only-alt {
		display: block;
	}

	/* Feature 055 */
	.only-text {
		display: none;
	}

	form:has(select[name='type'] option[value='string']:checked) .only-text,
	form:has(select[name='type'] option[value='text']:checked) .only-text {
		display: block;
	}

	.length {
		margin-inline: 0;
		padding: 1rem 0 0;
		border: 0;
		border-top: 1px solid var(--soft);
	}

	/* a caption like the boxes' labels above */
	.length legend {
		float: left;
		width: 100%;
		margin-bottom: 0.6rem;
		padding: 0;
		font-size: 0.72rem;
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--muted);
	}

	.limits {
		clear: both;
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 2.5rem;
		margin-bottom: 0.5rem;
	}

	.limit {
		display: inline-flex;
		align-items: baseline;
		gap: 0.6rem;
	}

	/* boxed like the label, key and type boxes */
	.limit input {
		box-sizing: border-box;
		width: 5rem;
		height: 2.6rem;
		padding: 0 0.7rem;
		font: inherit;
		font-size: 1rem;
		color: var(--ink);
		background-color: var(--paper);
		border: 1px solid #9a9a9a;
		border-radius: 0;
	}

	.limit input:focus {
		border-color: var(--ink);
		outline: 2px solid var(--ink);
		outline-offset: -1px;
	}

	.limit {
		align-items: center;
	}

	.extras {
		margin-top: 1rem;
	}

	.f textarea {
		width: 100%;
		min-height: 6.5rem;
		font: inherit;
		font-size: 0.95rem;
		padding: 0.5rem 0.7rem;
		border: 1px solid #9a9a9a;
		background: var(--paper);
	}

	.checks {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1.5rem;
	}

	.small {
		margin: 0.4rem 0 0;
		font-size: 0.8rem;
	}

	/* the dialog's buttons */
	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 0.75rem;
		margin-top: 1.25rem;
	}
</style>
