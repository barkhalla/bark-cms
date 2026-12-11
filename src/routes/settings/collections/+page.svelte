<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const here = resolve('/settings/collections');
	const error = $derived(form?.action === 'addCollection' ? form.error : undefined);
</script>

<p class="crumb-line">Settings / Content model</p>
<div class="head">
	<h1>Collections</h1>
	<a href="{here}?new" class="button" data-sveltekit-reset="false" data-sveltekit-noscroll>New collection</a>
</div>
<p class="lead">The kinds of entries your editors write. Each one is a folder of Markdown files in the repository.</p>

{#if data.removed}
	<p class="notice" role="status">
		Removed “{data.removed}” from the configuration. Its files are still on disk.
	</p>
{/if}

<div class="scroll">
	<table>
		<thead>
			<tr>
				<th scope="col">Collection</th>
				<th scope="col">Folder</th>
				<th scope="col" class="num">Fields</th>
				<th scope="col">Pointed to by</th>
			</tr>
		</thead>
		<tbody>
			{#each data.collections as c (c.name)}
				<tr>
					<th scope="row"><a href={resolve('/settings/collections/[collection]', { collection: c.name })}>{c.label}</a></th>
					<td>{#if c.folder === null}<span class="muted">Single pages</span>{:else}<code>{c.folder}</code>{/if}</td>
					<td class="num">{c.fields}</td>
					<td class:muted={!c.pointedToBy.length}>{c.pointedToBy.join(' · ') || '—'}</td>
				</tr>
			{:else}
				<tr><td colspan="4" class="muted">No collections yet.</td></tr>
			{/each}
		</tbody>
	</table>
</div>

{#if data.adding || error}
	<ConfirmDialog title="New collection" cancelHref={here}>
		<form method="POST" action="?/addCollection">
			{#if error}<p class="notice" role="alert">{error}</p>{/if}
			<input type="hidden" name="version" value={data.version} />
			<label for="label">Label</label>
			<input id="label" name="label" type="text" placeholder="Games" required />
			<div class="grid optional">
				<div>
					<label for="name">Name <span class="muted">(optional)</span></label>
					<input id="name" name="name" type="text" placeholder="from the label" />
				</div>
				<div>
					<label for="folder">Folder <span class="muted">(optional)</span></label>
					<input id="folder" name="folder" type="text" placeholder="same as name" />
				</div>
			</div>
			<p class="muted small">Starts with a required Title and a Markdown body. Add more fields next.</p>
			<div class="actions">
				<a href={here} class="button quiet">Cancel</a>
				<button type="submit">Add collection</button>
			</div>
		</form>
	</ConfirmDialog>
{/if}

<style>
	.scroll {
		overflow-x: auto;
	}

	table {
		width: 100%;
		border-collapse: collapse;
	}

	thead th {
		padding: 0 0.75rem 0.6rem 0;
		border-bottom: 1px solid var(--rule);
		font-family: var(--font-ui);
		font-size: 0.75rem;
		font-weight: 400;
		letter-spacing: 0.1em;
		text-align: left;
		text-transform: uppercase;
		color: var(--muted);
	}

	tbody :is(th, td) {
		padding: 0.85rem 0.75rem 0.85rem 0;
		border-bottom: 1px solid var(--soft);
		font-weight: 400;
		text-align: left;
		vertical-align: baseline;
	}

	tbody tr:last-child :is(th, td) {
		border-bottom-color: var(--rule);
	}

	.num {
		text-align: right;
		padding-right: 2rem;
	}

	tbody .num {
		text-align: right;
	}

	code {
		font-size: 0.85rem;
	}

	.optional {
		margin-top: 1rem;
	}

	.small {
		margin: 1rem 0 0;
	}
</style>
