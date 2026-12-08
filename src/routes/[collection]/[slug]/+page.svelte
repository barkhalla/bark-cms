<script lang="ts">
	import { resolve } from '$app/paths';
	import EntryForm from '#lib/components/EntryForm.svelte';
	import PageBar from '#lib/components/PageBar.svelte';
	import SaveButton from '#lib/components/SaveButton.svelte';
	import { SaveState } from '#lib/save-state.svelte.ts';
	import { onMount } from 'svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let values = $derived((form && 'values' in form && form.values) || data.values);
	let errors = $derived(form && 'errors' in form ? form.errors : undefined);
	let deleteError = $derived(form && 'deleteError' in form ? form.deleteError : undefined);

	// Feature 016
	const save = new SaveState();
	onMount(() => {
		save.ready = true;
		if (data.saved) save.flash(); // arriving from a save (or from "New entry")
	});
</script>

<div data-editor>
	<PageBar>
		{#snippet where()}
			<a href={resolve('/[collection]', { collection: data.collection.name })}>{data.collection.label}</a>
			<span aria-hidden="true">/</span>
			<h1>{data.entry.title}</h1>
		{/snippet}
		{#snippet status()}
			{#if save.ready}
				<span data-save-status role={save.step === 'failed' ? 'alert' : 'status'} class:failed={save.step === 'failed'}>{save.status}</span>
			{:else if data.saved && !errors}
				<span data-save-status role="status">Saved.</span>
			{/if}
		{/snippet}
		{#snippet actions()}
			<SaveButton state={save} form="entry-form" />
		{/snippet}
	</PageBar>

	<div class="editor-grid">
		<EntryForm fields={data.collection.fields} {values} {errors} action="?/save" sha={data.entry.sha} media={data.media} {save} />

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


	.failed {
		color: var(--error);
		font-style: normal;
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
