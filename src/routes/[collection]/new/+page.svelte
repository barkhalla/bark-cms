<script lang="ts">
	import { resolve } from '$app/paths';
	import EntryForm from '#lib/components/EntryForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<p class="crumb"><a href={resolve('/[collection]', { collection: data.collection.name })}>← {data.collection.label}</a></p>
<h1>New entry</h1>

<EntryForm fields={data.collection.fields} values={form?.values ?? {}} errors={form?.errors} media={data.media} />

<style>
	.crumb {
		margin: 0 0 0.5rem;
	}
</style>
