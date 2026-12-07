<script lang="ts">
	import EntryForm from '#lib/components/EntryForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<p class="crumb"><a href="/{data.collection.name}">← {data.collection.label}</a></p>
<h1>New entry</h1>

<EntryForm fields={data.collection.fields} values={form?.values ?? {}} errors={form?.errors} />

<style>
	.crumb {
		margin: 0 0 0.5rem;
	}
</style>
