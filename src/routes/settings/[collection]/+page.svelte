<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const errorFor = (action: string) => (form?.action === action ? form.error : undefined);
	const typeLabels: Record<string, string> = {
		string: 'Short text',
		text: 'Long text',
		date: 'Date',
		boolean: 'Yes / no',
		markdown: 'Markdown'
	};

	const here = $derived(resolve('/settings/[collection]', { collection: data.collection.name }));
	const removeHref = (what: string) => `${here}?remove=${encodeURIComponent(what)}`;
	// A row is open after saving it, while its removal is confirmed, or when it has an error
	const isOpen = (name: string) => data.open === name || errorFor(`field:${name}`) !== undefined;
</script>

<p class="crumb"><a href={resolve('/settings')}>← Settings</a></p>
<div class="head">
	<h1>{data.collection.label}</h1>
	<a href={resolve('/[collection]', { collection: data.collection.name })}>Open entries</a>
</div>

{#if data.saved && !form?.error}
	<p class="notice" role="status">Saved.</p>
{/if}

<!-- B · each section: title + one line on the left, content on the right -->
<section>
	<header>
		<h2>Collection</h2>
		<p>Its name in the menu and its folder in the repo. Changing the folder moves the files.</p>
	</header>
	<form method="POST" action="?/updateCollection">
		<input type="hidden" name="version" value={data.version} />
		{#if errorFor('updateCollection')}<p class="notice" role="alert">{errorFor('updateCollection')}</p>{/if}
		<div class="pair">
			<div>
				<label for="c-label">Label</label>
				<input id="c-label" name="label" type="text" value={data.collection.label} />
			</div>
			<div>
				<label for="c-folder">Folder</label>
				<input id="c-folder" name="folder" type="text" value={data.collection.folder} />
			</div>
		</div>
		<p class="muted hint">Name <code>{data.collection.name}</code> · used in URLs, can’t change</p>
		<button type="submit">Save collection</button>
	</form>
</section>

<section>
	<header>
		<h2>Fields</h2>
		<p>The form editors fill in, top to bottom. Open a row to edit it.</p>
	</header>
	<div>
		<!-- C · the field table: one <details> per row; the shared name keeps one open at a time -->
		<div class="table">
			<div class="row th" aria-hidden="true">
				<span>Label</span><span>Key</span><span>Type</span><span>Required</span><span></span>
			</div>
			{#each data.collection.fields as field, i (field.name)}
				{@const error = errorFor(`field:${field.name}`)}
				<details name="field" data-field open={isOpen(field.name)}>
					<summary class="row">
						<span data-cell="label">{field.label}</span>
						<span data-cell="key" class="key">{field.name}</span>
						<span data-cell="type">{typeLabels[field.type]}</span>
						<span>{field.required ? 'Yes' : '—'}</span>
						<span class="chevron" aria-hidden="true"></span>
					</summary>
					<div class="editor" data-editor>
						{#if error}<p class="notice" role="alert">{error}</p>{/if}
						<form method="POST" action="?/updateField" class="grid">
							<input type="hidden" name="version" value={data.version} />
							<input type="hidden" name="field" value={field.name} />
							<div>
								<label for="f-{i}-label">Label</label>
								<input id="f-{i}-label" name="label" type="text" value={field.label} />
							</div>
							<div>
								<label for="f-{i}-name">Key</label>
								<input id="f-{i}-name" name="name" type="text" value={field.name} />
							</div>
							<div>
								<label for="f-{i}-type">Type</label>
								<select id="f-{i}-type" name="type">
									{#each data.types as t (t)}
										<option value={t} selected={t === field.type}>{typeLabels[t]}</option>
									{/each}
								</select>
							</div>
							<div class="end">
								<label class="inline">
									<input type="checkbox" name="required" checked={field.required} /> Required
								</label>
								<button type="submit">Save</button>
							</div>
						</form>
						<div class="tools">
							<form method="POST" action="?/moveField">
								<input type="hidden" name="version" value={data.version} />
								<input type="hidden" name="field" value={field.name} />
								<button class="link" name="direction" value="up" disabled={i === 0}>↑ Move up</button>
								<button
									class="link"
									name="direction"
									value="down"
									disabled={i === data.collection.fields.length - 1}>↓ Move down</button
								>
							</form>
							<a href={removeHref(field.name)} data-sveltekit-reset="false">Remove field…</a>
						</div>
					</div>
				</details>
			{/each}
		</div>

		<form method="POST" action="?/addField" class="add">
			<h3>Add a field</h3>
			{#if errorFor('addField')}<p class="notice" role="alert">{errorFor('addField')}</p>{/if}
			<input type="hidden" name="version" value={data.version} />
			<div class="grid">
				<div>
					<label for="n-label">Label</label>
					<input id="n-label" name="label" type="text" placeholder="Steam link" />
				</div>
				<div>
					<label for="n-name">Key <span class="muted">(optional)</span></label>
					<input id="n-name" name="name" type="text" placeholder="from the label" />
				</div>
				<div>
					<label for="n-type">Type</label>
					<select id="n-type" name="type">
						{#each data.types as t (t)}
							<option value={t}>{typeLabels[t]}</option>
						{/each}
					</select>
				</div>
				<div class="end">
					<label class="inline"><input type="checkbox" name="required" /> Required</label>
					<button type="submit">Add field</button>
				</div>
			</div>
		</form>
	</div>
</section>

<section data-danger>
	<header>
		<h2>Danger zone</h2>
		<p>Removes the collection from Bark. Its files stay in the repo.</p>
	</header>
	<div>
		{#if errorFor('removeCollection')}<p class="notice" role="alert">{errorFor('removeCollection')}</p>{/if}
		<a class="button quiet" href={removeHref('collection')} data-sveltekit-reset="false">Remove collection…</a>
	</div>
</section>

{#if data.removing}
	<ConfirmDialog title="Remove “{data.removing.label}”?" cancelHref={here}>
		{#if data.removing.kind === 'field'}
			<p>
				The field disappears from the form. Existing entries keep their values in their files, so
				you can add it back later.
			</p>
		{:else}
			<p>
				“{data.removing.label}” disappears from the menu. Its files stay in
				<code>/{data.collection.folder}</code>, so you can add it back later.
			</p>
		{/if}
		<form method="POST" action={data.removing.kind === 'field' ? '?/removeField' : '?/removeCollection'} class="actions">
			<input type="hidden" name="version" value={data.version} />
			<input type="hidden" name="field" value={data.removing.name} />
			<input type="hidden" name="confirm" value="yes" />
			<a href={here} class="button quiet">Cancel</a>
			<button type="submit">{data.removing.kind === 'field' ? 'Remove field' : 'Remove collection'}</button>
		</form>
	</ConfirmDialog>
{/if}

<style>
	.crumb {
		margin: 0 0 0.5rem;
	}

	.head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		margin-bottom: 1rem;
	}

	/* B · sections */
	section {
		display: grid;
		grid-template-columns: 11rem minmax(0, 1fr);
		gap: 2rem;
		padding: 2rem 0;
		border-top: 1px solid var(--rule);
	}

	section > header h2 {
		margin: 0 0 0.4rem;
		font-size: 1.1rem;
		font-weight: 600;
	}

	section > header p {
		margin: 0;
		font-size: 0.85rem;
		line-height: 1.5;
		color: var(--muted);
	}

	@media (max-width: 40rem) {
		section {
			grid-template-columns: 1fr;
			gap: 1rem;
		}
	}

	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1.25rem;
	}

	.hint {
		font-size: 0.85rem;
		font-style: italic;
		margin: 0.75rem 0 1rem;
	}

	/* C · field table */
	.table {
		border-top: 2px solid var(--ink);
	}

	.row {
		display: grid;
		grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.9fr) minmax(0, 1.1fr) 4.5rem 1rem;
		gap: 0.75rem;
		align-items: center;
		padding: 0.6rem 0.5rem;
		border-bottom: 1px solid var(--rule);
	}

	.th {
		font-size: 0.72rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		padding-top: 0.4rem;
		padding-bottom: 0.4rem;
	}

	summary.row {
		cursor: pointer;
		list-style: none;
	}

	summary.row::-webkit-details-marker {
		display: none;
	}

	summary.row:hover,
	details[open] > summary.row {
		background: var(--ink);
		color: var(--paper);
	}

	.key {
		font-family: ui-monospace, 'SF Mono', Menlo, monospace;
		font-size: 0.8rem;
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

	.editor {
		padding: 1rem;
		background: #f4f4f4;
		border-bottom: 1px solid var(--rule);
	}

	/* editor and "add a field": Label | Key, then Type | Required + Save */
	.grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1rem 1.25rem;
		align-items: end;
	}

	.end {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: 1rem;
	}

	.end button {
		white-space: nowrap;
	}

	.row > span {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	@media (max-width: 40rem) {
		.grid,
		.pair {
			grid-template-columns: 1fr;
		}
	}

	.editor input[type='text'],
	.editor select {
		background: transparent;
	}

	select {
		width: 100%;
		font: inherit;
		color: inherit;
		background: var(--paper);
		border: 0;
		border-bottom: 1px solid var(--ink);
		border-radius: 0;
		padding: 0.4rem 0;
	}

	label.inline {
		display: inline-flex;
		align-items: center;
		margin: 0;
		padding-bottom: 0.45rem;
		white-space: nowrap;
	}

	.tools {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		margin-top: 0.9rem;
		font-size: 0.9rem;
	}

	.tools form {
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

	.add {
		margin-top: 2rem;
	}

	.add h3 {
		margin: 0 0 0.75rem;
		font-size: 1rem;
		font-weight: 600;
	}

	/* the dialog's buttons */
	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 0.75rem;
		margin-top: 1.25rem;
	}
</style>
