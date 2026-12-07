<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<div class="head">
	<h1>Settings</h1>
	<a href={resolve('/settings/raw')}>Edit as text</a>
</div>

{#if data.removed}
	<p class="notice" role="status">
		Removed “{data.removed}” from the configuration. Its files are still on disk.
	</p>
{/if}

<h2>Collections</h2>
<ul class="rows">
	{#each data.collections as c (c.name)}
		<li>
			<a href={resolve('/settings/[collection]', { collection: c.name })}>{c.label}</a>
			<span class="muted">
				{c.fields}
				{c.fields === 1 ? 'field' : 'fields'} · /{c.folder}
			</span>
		</li>
	{/each}
</ul>

<form method="POST" action="?/addCollection" class="add">
	<h2>Add a collection</h2>
	{#if form?.error}<p class="notice" role="alert">{form.error}</p>{/if}
	<input type="hidden" name="version" value={data.version} />
	<div class="grid">
		<div>
			<label for="label">Label</label>
			<input id="label" name="label" type="text" placeholder="Games" required />
		</div>
		<div>
			<label for="name">Name <span class="muted">(optional)</span></label>
			<input id="name" name="name" type="text" placeholder="from the label" />
		</div>
		<div>
			<label for="folder">Folder <span class="muted">(optional)</span></label>
			<input id="folder" name="folder" type="text" placeholder="same as name" />
		</div>
	</div>
	<p class="muted hint">Starts with a required Title and a Markdown body. Add more fields next.</p>
	<button type="submit">Add collection</button>
</form>

<style>
	.head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
	}

	h2 {
		font-size: 1.1rem;
		margin: 0 0 1rem;
	}

	.rows {
		list-style: none;
		padding: 0;
		margin: 0 0 4rem;
		border-top: 1px solid var(--rule);
	}

	.rows li {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.85rem 0;
		border-bottom: 1px solid var(--rule);
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
		gap: 1.5rem;
	}

	.hint {
		font-style: italic;
		margin: 1.25rem 0;
	}
</style>
