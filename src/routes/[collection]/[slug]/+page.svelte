<script lang="ts">
	import { resolve } from '$app/paths';
	import EntryForm from '#lib/components/EntryForm.svelte';
	import PageBar from '#lib/components/PageBar.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let values = $derived((form && 'values' in form && form.values) || data.values);
	let errors = $derived(form && 'errors' in form ? form.errors : undefined);
	let deleteError = $derived(form && 'deleteError' in form ? form.deleteError : undefined);
</script>

<div data-editor>
	<PageBar>
		{#snippet where()}
			<a href={resolve('/[collection]', { collection: data.collection.name })}>{data.collection.label}</a>
			<span aria-hidden="true">/</span>
			<h1>{data.entry.title}</h1>
		{/snippet}
		{#snippet status()}
			{#if data.saved && !errors}<span role="status">Saved.</span>{/if}
		{/snippet}
		{#snippet actions()}
			<button type="submit" form="entry-form" class="save">Save</button>
		{/snippet}
	</PageBar>

	<div class="editor-grid">
		<EntryForm fields={data.collection.fields} {values} {errors} action="?/save" sha={data.entry.sha} media={data.media} />

		<div class="editor-meta" data-details>
			<p class="file"><span class="caption">File</span> <code>/{data.collection.folder}/{data.entry.slug}.md</code></p>

			<form method="POST" action="?/delete" class="danger">
				<label>
					<input type="checkbox" name="confirm" value="yes" />
					Yes, delete “{data.entry.title}”.
				</label>
				{#if deleteError}<p class="error" role="alert">{deleteError}</p>{/if}
				<button type="submit" class="quiet">Delete entry</button>
			</form>
		</div>
	</div>
</div>

<style>
	h1 {
		display: inline;
		margin: 0;
		font-size: inherit;
		font-weight: 400;
		letter-spacing: 0;
		color: var(--ink);
	}

	.save {
		min-width: 7.5rem;
	}

	.file {
		margin: 0 0 1.5rem;
		font-size: 0.85rem;
		overflow-wrap: anywhere;
	}

	.caption {
		display: block;
		margin-bottom: 0.25rem;
		font-family: var(--font-ui);
		font-size: 0.7rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--muted);
	}

	.danger {
		padding-top: 1.25rem;
		border-top: 1px solid var(--soft);
		font-size: 0.9rem;
	}

	.danger label {
		margin-bottom: 0.75rem;
	}
</style>
