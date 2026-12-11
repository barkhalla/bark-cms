<script lang="ts">
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const errorFor = (action: string) => (form?.action === action ? form.error : undefined);
</script>

<p class="crumb-line">Settings / Site</p>
<div class="head">
	<h1>Publishing</h1>
</div>
<p class="lead">Every save in Bark is a commit, and the commit rebuilds your site. With live reload, pages that are open reload by themselves once the new version is live.</p>

{#if data.saved && !form?.error}
	<p class="notice" role="status">Saved.</p>
{/if}

<form method="POST" action="?/saveSite" class="panel">
	{#if errorFor('saveSite')}<p class="notice" role="alert">{errorFor('saveSite')}</p>{/if}
	<input type="hidden" name="version" value={data.version} />
	<label class="check-line">
		<input type="checkbox" name="liveReload" checked={data.liveReload} /> Live reload
	</label>
	{#if data.liveReload}
		<p class="small">Add this line to your site's HTML once, for example before <code>&lt;/body&gt;</code>:</p>
		<pre class="snippet"><code>&lt;script src="{data.liveReloadSrc}" defer&gt;&lt;/script&gt;</code></pre>
		<p class="muted small">
			Your build needs <code>bark build … --content &lt;your content folder&gt;</code>, so it can read
			this setting.
		</p>
	{/if}
	<button type="submit">Save publishing</button>
</form>

<style>
	.check-line {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		margin: 0 0 0.75rem;
	}

	.snippet {
		margin: 0.5rem 0 0.75rem;
		padding: 0.75rem 0.9rem;
		background: #f4f4f4;
		border: 1px solid #d6d6d6;
		overflow-x: auto;
		font-size: 0.85rem;
	}

</style>
