<script lang="ts">
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const errorFor = (action: string) => (form?.action === action ? form.error : undefined);
</script>

<p class="crumb-line">Settings / Site</p>
<div class="head">
	<h1>Media</h1>
</div>
<p class="lead">Where uploaded images are saved in the repository, and the URL your site serves that folder from. For example <code>public/media</code> and <code>/media</code> for a Vite or Astro site.</p>

{#if data.saved && !form?.error}
	<p class="notice" role="status">Saved.</p>
{/if}

<form method="POST" action="?/saveMedia" class="panel">
	{#if errorFor('saveMedia')}<p class="notice" role="alert">{errorFor('saveMedia')}</p>{/if}
	<input type="hidden" name="version" value={data.version} />
	<div class="grid">
		<div>
			<label for="media-folder">Media folder</label>
			<input id="media-folder" name="folder" type="text" value={data.media?.folder ?? ''} placeholder="public/media" />
		</div>
		<div>
			<label for="media-url">Media URL</label>
			<input id="media-url" name="url" type="text" value={data.media?.url ?? ''} placeholder="/media" />
		</div>
	</div>
	<button type="submit">Save media</button>
</form>
