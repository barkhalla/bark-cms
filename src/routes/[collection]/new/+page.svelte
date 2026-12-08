<script lang="ts">
	import { resolve } from '$app/paths';
	import EntryForm from '#lib/components/EntryForm.svelte';
	import PageBar from '#lib/components/PageBar.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<div data-editor>
	<PageBar>
		{#snippet where()}
			<a href={resolve('/[collection]', { collection: data.collection.name })}>{data.collection.label}</a>
			<span aria-hidden="true">/</span>
			<h1>New entry</h1>
		{/snippet}
		{#snippet actions()}
			<button type="submit" form="entry-form" class="save">Save</button>
		{/snippet}
	</PageBar>

	<div class="editor-grid">
		<EntryForm fields={data.collection.fields} values={form?.values ?? {}} errors={form?.errors} media={data.media} />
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
</style>
