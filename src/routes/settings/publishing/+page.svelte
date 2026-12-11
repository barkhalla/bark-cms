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
		<input type="checkbox" name="liveReload" checked={data.liveReload} aria-describedby="live-reload-hint" /> Live reload
	</label>
	<p class="muted small indent" id="live-reload-hint">Open pages of your site reload by themselves once a save is live.</p>
	{#if data.liveReload}
		<div class="indent setup">
			<p class="small">Add this line to your site's HTML once, for example before <code>&lt;/body&gt;</code>:</p>
			<pre class="snippet"><code>&lt;script src="{data.liveReloadSrc}" defer&gt;&lt;/script&gt;</code></pre>
			<p class="muted small">
				Your build needs <code>bark build … --content &lt;your content folder&gt;</code>, so it can read
				this setting.
			</p>
		</div>
	{/if}
	<button type="submit" class="save">Save publishing</button>
</form>

<style>
	/* Version A of the canvas "Bark — Publishing settings, three fixes": one block
	   under the other, so Save never runs onto the checkbox's line. */
	.check-line {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		width: fit-content;
	}

	.check-line input {
		width: 1.1rem;
		height: 1.1rem;
		margin: 0;
	}

	/* lines up with the label's text, past the checkbox */
	.indent {
		margin: 0.25rem 0 0 1.7rem;
	}

	.setup {
		margin-top: 1rem;
	}

	.setup p {
		margin: 0;
	}

	.snippet {
		margin: 0.5rem 0;
		padding: 0.75rem 0.9rem;
		background: var(--hover);
		color: var(--ink);
		border: 1px solid var(--soft);
		border-radius: var(--radius);
		overflow-x: auto;
		font-size: 0.85rem;
	}

	.save {
		display: block;
		margin-top: 1.25rem;
	}

</style>
