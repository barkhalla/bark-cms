<script lang="ts">
	import { resolve } from '$app/paths';
	import EntryForm from '#lib/components/EntryForm.svelte';
	import PageBar from '#lib/components/PageBar.svelte';
	import SaveButton from '#lib/components/SaveButton.svelte';
	import { SaveState } from '#lib/save-state.svelte.ts';
	import { onMount } from 'svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// Feature 016
	const save = new SaveState();
	onMount(() => (save.ready = true));
</script>

<div data-editor>
	<PageBar>
		{#snippet where()}
			<a href={resolve('/[collection]', { collection: data.collection.name })}>{data.collection.label}</a>
			<span aria-hidden="true">/</span>
			<h1>New entry</h1>
		{/snippet}
		{#snippet status()}
			{#if save.ready}
				<span data-save-status role={save.step === 'failed' ? 'alert' : 'status'}>{save.step === 'clean' ? 'Not saved yet' : save.status}</span>
			{/if}
		{/snippet}
		{#snippet actions()}
			<SaveButton state={save} form="entry-form" />
		{/snippet}
	</PageBar>

	<div class="editor-grid">
		<EntryForm
			fields={data.collection.fields}
			values={form?.values ?? data.values}
			errors={form?.errors}
			open={form && 'open' in form ? form.open : undefined}
			media={data.media}
			{save}
		/>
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

</style>
