<script lang="ts">
	import { resolve } from '$app/paths';
	import EntryForm from '#lib/components/EntryForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let values = $derived((form && 'values' in form && form.values) || data.values);
	let errors = $derived(form && 'errors' in form ? form.errors : undefined);
	let deleteError = $derived(form && 'deleteError' in form ? form.deleteError : undefined);
</script>

<p class="crumb"><a href={resolve('/[collection]', { collection: data.collection.name })}>← {data.collection.label}</a></p>
<h1>{data.entry.title}</h1>
<p class="muted file">/{data.collection.folder}/{data.entry.slug}.md</p>

{#if data.saved && !errors}
	<p class="notice" role="status">Saved.</p>
{/if}

<EntryForm fields={data.collection.fields} {values} {errors} action="?/save" sha={data.entry.sha} media={data.media} />

<form method="POST" action="?/delete" class="danger">
	<h2>Delete</h2>
	<label>
		<input type="checkbox" name="confirm" value="yes" />
		Yes, delete “{data.entry.title}”. The file is removed from disk.
	</label>
	{#if deleteError}<p class="error" role="alert">{deleteError}</p>{/if}
	<button type="submit" class="quiet">Delete entry</button>
</form>

<style>
	.crumb {
		margin: 0 0 0.5rem;
	}

	h1 {
		margin-bottom: 0.25rem;
	}

	.file {
		margin: 0 0 2.5rem;
		font-style: italic;
	}

	.danger {
		margin-top: 5rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--rule);
	}

	.danger h2 {
		font-size: 1.1rem;
		margin: 0 0 1rem;
	}

	.danger label {
		margin-bottom: 1rem;
	}
</style>
