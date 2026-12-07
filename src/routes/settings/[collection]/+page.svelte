<script lang="ts">
	import { resolve } from '$app/paths';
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
</script>

<p class="crumb"><a href={resolve('/settings')}>← Settings</a></p>
<div class="head">
	<h1>{data.collection.label}</h1>
	<a href={resolve('/[collection]', { collection: data.collection.name })}>Open entries</a>
</div>

{#if data.saved && !form?.error}
	<p class="notice" role="status">Saved.</p>
{/if}

<!-- Collection -->
<form method="POST" action="?/updateCollection" class="block">
	<input type="hidden" name="version" value={data.version} />
	{#if errorFor('updateCollection')}<p class="notice" role="alert">{errorFor('updateCollection')}</p>{/if}
	<div class="grid two">
		<div>
			<label for="c-label">Label</label>
			<input id="c-label" name="label" type="text" value={data.collection.label} />
		</div>
		<div>
			<label for="c-folder">Folder</label>
			<input id="c-folder" name="folder" type="text" value={data.collection.folder} />
		</div>
	</div>
	<p class="muted hint">
		Name: <code>{data.collection.name}</code>. Changing the folder moves the files.
	</p>
	<button type="submit">Save collection</button>
</form>

<!-- Fields -->
<h2>Fields</h2>
<ol class="fields">
	{#each data.collection.fields as field, i (field.name)}
		{@const error = errorFor(`field:${field.name}`)}
		<li>
			<form method="POST" action="?/updateField" class="grid four">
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
					<button type="submit" class="quiet small">Save</button>
				</div>
			</form>

			{#if error}<p class="notice" role="alert">{error}</p>{/if}

			<div class="tools">
				<form method="POST" action="?/moveField">
					<input type="hidden" name="version" value={data.version} />
					<input type="hidden" name="field" value={field.name} />
					<button
						class="link"
						name="direction"
						value="up"
						disabled={i === 0}
						aria-label="Move {field.label} up">↑ Up</button
					>
					<button
						class="link"
						name="direction"
						value="down"
						disabled={i === data.collection.fields.length - 1}
						aria-label="Move {field.label} down">↓ Down</button
					>
				</form>
				<details>
					<summary>Remove…</summary>
					<form method="POST" action="?/removeField">
						<input type="hidden" name="version" value={data.version} />
						<input type="hidden" name="field" value={field.name} />
						<label class="inline">
							<input type="checkbox" name="confirm" value="yes" />
							Remove “{field.label}” from the form. Existing entries keep their values.
						</label>
						<button type="submit" class="quiet small">Remove field</button>
					</form>
				</details>
			</div>
		</li>
	{/each}
</ol>

<form method="POST" action="?/addField" class="block">
	<h2>Add a field</h2>
	{#if errorFor('addField')}<p class="notice" role="alert">{errorFor('addField')}</p>{/if}
	<input type="hidden" name="version" value={data.version} />
	<div class="grid four">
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
		</div>
	</div>
	<button type="submit">Add field</button>
</form>

<!-- Danger zone -->
<form method="POST" action="?/removeCollection" class="block danger">
	<h2>Remove collection</h2>
	{#if errorFor('removeCollection')}<p class="notice" role="alert">{errorFor('removeCollection')}</p>{/if}
	<input type="hidden" name="version" value={data.version} />
	<label class="inline">
		<input type="checkbox" name="confirm" value="yes" />
		Remove “{data.collection.label}” from the configuration. The files in
		/{data.collection.folder} stay on disk.
	</label>
	<button type="submit" class="quiet">Remove collection</button>
</form>

<style>
	.crumb {
		margin: 0 0 0.5rem;
	}

	.head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
	}

	h2 {
		font-size: 1.1rem;
		margin: 0 0 1.25rem;
	}

	.block {
		margin-bottom: 4rem;
	}

	.block > .grid + button {
		margin-top: 1.5rem;
	}

	.grid {
		display: grid;
		gap: 1.25rem;
		align-items: end;
	}

	.two {
		grid-template-columns: 1fr 1fr;
	}

	.four {
		grid-template-columns: 1.3fr 1fr 1fr auto;
	}

	@media (max-width: 40rem) {
		.two,
		.four {
			grid-template-columns: 1fr;
		}
	}

	.end {
		display: flex;
		gap: 1rem;
		align-items: center;
		padding-bottom: 0.2rem;
	}

	.hint {
		font-style: italic;
		margin: 1rem 0 1.25rem;
	}

	.fields {
		list-style: none;
		padding: 0;
		margin: 0 0 4rem;
		border-top: 1px solid var(--rule);
	}

	.fields > li {
		padding: 1.25rem 0;
		border-bottom: 1px solid var(--rule);
	}

	.fields .notice {
		margin: 1rem 0 0;
	}

	.tools {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.5rem;
		align-items: baseline;
		margin-top: 0.75rem;
		font-size: 0.9rem;
	}

	.tools form {
		display: flex;
		gap: 1rem;
	}

	details[open] {
		flex-basis: 100%;
	}

	details form {
		display: block;
		margin-top: 0.75rem;
	}

	summary {
		cursor: pointer;
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	label.inline {
		display: inline-flex;
		align-items: center;
		margin: 0 0 0.75rem;
	}

	.end label.inline {
		margin: 0;
	}

	.danger {
		padding-top: 1.5rem;
		border-top: 1px solid var(--rule);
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

	button.small {
		padding: 0.2rem 0.9rem;
		font-size: 0.9rem;
	}

	button.link {
		white-space: nowrap;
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
</style>
