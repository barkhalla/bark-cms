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

<!-- Feature 022 -->
<section class="photos">
	<h2>When a photo is uploaded</h2>
	<p class="muted">Bark makes it smaller in the browser before it uploads, so pages load fast and big phone photos fit.</p>
	{#if data.media}
		<form method="POST" action="?/saveTransform" class="panel">
			{#if errorFor('saveTransform')}<p class="notice" role="alert">{errorFor('saveTransform')}</p>{/if}
			<input type="hidden" name="version" value={data.version} />
			<label class="check"><input type="checkbox" name="on" checked={!!data.media.transform} /> Make photos smaller (WebP)</label>
			<div class="grid">
				<div>
					<label for="max-size">Longest side, in pixels</label>
					<input id="max-size" name="max_size" type="number" min="100" max="10000" step="1" value={data.media.transform?.maxSize ?? 2000} />
				</div>
				<div>
					<label for="quality">Quality, 1 to 100</label>
					<input id="quality" name="quality" type="number" min="1" max="100" step="1" value={data.media.transform?.quality ?? 85} />
				</div>
			</div>
			<p class="muted small">GIFs and AVIF images upload as they are. Without JavaScript, photos upload as they are too.</p>
			<button type="submit">Save</button>
		</form>
	{:else}
		<p class="muted">Set the media folder first.</p>
	{/if}
</section>

<style>
	.photos {
		margin-top: 2.5rem;
	}

	.photos > .muted {
		margin: 0 0 1rem;
	}

	.check {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 1.25rem;
	}

	.panel .small {
		margin: 1rem 0 0;
	}
</style>
