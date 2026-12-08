<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const errorFor = (action: string) => (form?.action === action ? form.error : undefined);
	const here = resolve('/settings');
</script>

<div class="head">
	<h1>Settings</h1>
	<a href={resolve('/settings/raw')}>Edit as text</a>
</div>

{#if data.saved && !form?.error}
	<p class="notice" role="status">Saved.</p>
{/if}

{#if data.removed}
	<p class="notice" role="status">
		Removed “{data.removed}” from the configuration. Its files are still on disk.
	</p>
{/if}

<h2>Collections</h2>
<ul class="rows">
	{#each data.collections as c (c.name)}
		<li>
			<a href={resolve('/settings/[collection]', { collection: c.name })}>{c.label}</a>
			<span class="muted">
				{c.fields}
				{c.fields === 1 ? 'field' : 'fields'} · /{c.folder}
			</span>
		</li>
	{/each}
</ul>

<form method="POST" action="?/addCollection" class="add">
	<h2>Add a collection</h2>
	{#if errorFor('addCollection')}<p class="notice" role="alert">{errorFor('addCollection')}</p>{/if}
	<input type="hidden" name="version" value={data.version} />
	<div class="grid">
		<div>
			<label for="label">Label</label>
			<input id="label" name="label" type="text" placeholder="Games" required />
		</div>
		<div>
			<label for="name">Name <span class="muted">(optional)</span></label>
			<input id="name" name="name" type="text" placeholder="from the label" />
		</div>
		<div>
			<label for="folder">Folder <span class="muted">(optional)</span></label>
			<input id="folder" name="folder" type="text" placeholder="same as name" />
		</div>
	</div>
	<p class="muted hint">Starts with a required Title and a Markdown body. Add more fields next.</p>
	<button type="submit">Add collection</button>
</form>

<!-- Feature 008: options shared by Choice fields of several collections -->
<section class="block">
	<h2>Lists</h2>
	<p class="muted lead">
		Shared options for Choice fields, one item per line. Every field that uses a list changes with it.
	</p>
	{#each data.lists as list (list.name)}
		<form method="POST" action="?/saveList" class="panel list">
			<input type="hidden" name="version" value={data.version} />
			<input type="hidden" name="name" value={list.name} />
			{#if errorFor(`list:${list.name}`)}<p class="notice" role="alert">{errorFor(`list:${list.name}`)}</p>{/if}
			<label for="list-{list.name}">Items of {list.name}</label>
			<textarea id="list-{list.name}" name="items" rows={Math.min(8, list.items.length + 1)}>{list.items.join('\n')}</textarea>
			<div class="bar">
				<span class="muted small">
					{#if list.usedBy.length}Used by {list.usedBy.join(', ')}{:else}Not used yet{/if}
				</span>
				<span class="buttons">
					{#if !list.usedBy.length}
						<a href="{here}?removeList={encodeURIComponent(list.name)}" data-sveltekit-reset="false">Remove…</a>
					{/if}
					<button type="submit">Save list</button>
				</span>
			</div>
		</form>
	{/each}

	<form method="POST" action="?/addList" class="add">
		<h3>Add a list</h3>
		{#if errorFor('addList')}<p class="notice" role="alert">{errorFor('addList')}</p>{/if}
		<input type="hidden" name="version" value={data.version} />
		<div class="grid">
			<div>
				<label for="new-list-name">List name</label>
				<input id="new-list-name" name="name" type="text" placeholder="platforms" />
			</div>
			<div>
				<label for="new-list-items">Items, one per line</label>
				<textarea id="new-list-items" name="items" rows="3" placeholder={'Steam\nitch.io'}></textarea>
			</div>
		</div>
		<button type="submit">Add list</button>
	</form>
</section>

<!-- Feature 009: where uploaded images go -->
<section class="block">
	<h2>Media</h2>
	<p class="muted lead">
		Where uploaded images are saved in the repository, and the URL your site serves that folder from.
		For example <code>public/media</code> and <code>/media</code> for a Vite or Astro site.
	</p>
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
</section>

<!-- Feature 015: how Bark looks, for everyone who edits this site -->
<section class="block">
	<h2>Look</h2>
	<p class="muted lead">How Bark looks for everyone who edits this site.</p>
	<form method="POST" action="?/saveLook" class="panel look">
		{#if errorFor('saveLook')}<p class="notice" role="alert">{errorFor('saveLook')}</p>{/if}
		<input type="hidden" name="version" value={data.version} />
		<fieldset>
			<legend>Layout</legend>
			<p class="muted small">How the screen is arranged on wide screens. Tablets and phones always use the sidebar.</p>
			<div class="choices">
				{#each [{ value: 'sidebar', label: 'Sidebar', hint: 'Collections on the left; a collection opens as a list.' }, { value: 'panes', label: 'Panes', hint: 'Collections, entries and the editor side by side.' }] as l (l.value)}
					<label class="choice-card">
						<span class="sample layout {l.value}" aria-hidden="true">
							<span class="col"></span>{#if l.value === 'panes'}<span class="col list"></span>{/if}<span class="page"></span>
						</span>
						<span class="choice-text">
							<input type="radio" name="layout" value={l.value} checked={data.look.layout === l.value} aria-describedby="layout-{l.value}-hint" />
							<span><strong>{l.label}</strong><span class="muted small" id="layout-{l.value}-hint" aria-hidden="true">{l.hint}</span></span>
						</span>
					</label>
				{/each}
			</div>
		</fieldset>
		<fieldset>
			<legend>Theme</legend>
			<div class="choices">
				{#each [{ value: 'classic', label: 'Classic', hint: 'Black on white, sharp lines, Lora throughout.' }, { value: 'soft', label: 'Soft', hint: 'Warm greys, rounded fields, a sans-serif for controls.' }] as t (t.value)}
					<label class="choice-card">
						<span class="sample {t.value}" aria-hidden="true"><span class="aa">Aa</span><span class="btn">Save</span><span class="field"></span></span>
						<span class="choice-text">
							<input type="radio" name="theme" value={t.value} checked={data.look.theme === t.value} aria-describedby="theme-{t.value}-hint" />
							<!-- the name is the label; the hint is its description -->
							<span><strong>{t.label}</strong><span class="muted small" id="theme-{t.value}-hint" aria-hidden="true">{t.hint}</span></span>
						</span>
					</label>
				{/each}
			</div>
		</fieldset>
		<fieldset>
			<legend>Appearance</legend>
			<p class="muted small">Light or dark. Each theme has both.</p>
			<div class="pills">
				{#each [{ value: 'system', label: 'Match the computer' }, { value: 'light', label: 'Always light' }, { value: 'dark', label: 'Always dark' }] as a (a.value)}
					<label class="pill">
						<input type="radio" name="appearance" value={a.value} checked={data.look.appearance === a.value} />
						{a.label}
					</label>
				{/each}
			</div>
		</fieldset>
		<button type="submit">Save look</button>
	</form>
</section>

<!-- Feature 012: settings that concern the public site -->
<section class="block">
	<h2>Site</h2>
	<p class="muted lead">
		Every save in Bark is a commit, and the commit rebuilds your site. With live reload, pages that
		are open reload by themselves once the new version is live.
	</p>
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
		<button type="submit">Save site settings</button>
	</form>
</section>

{#if data.removingList}
	<ConfirmDialog title="Remove the list “{data.removingList}”?" cancelHref={here}>
		<p>No field uses it. The list disappears from the configuration.</p>
		<form method="POST" action="?/removeList" class="actions">
			<input type="hidden" name="version" value={data.version} />
			<input type="hidden" name="name" value={data.removingList} />
			<input type="hidden" name="confirm" value="yes" />
			<a href={here} class="button quiet">Cancel</a>
			<button type="submit">Remove list</button>
		</form>
	</ConfirmDialog>
{/if}

<style>
	.head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
	}

	h2 {
		font-size: 1.1rem;
		margin: 0 0 1rem;
	}

	.rows {
		list-style: none;
		padding: 0;
		margin: 0 0 4rem;
		border-top: 1px solid var(--rule);
	}

	.rows li {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.85rem 0;
		border-bottom: 1px solid var(--rule);
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
		gap: 1.5rem;
	}

	.hint {
		font-style: italic;
		margin: 1.25rem 0;
	}

	.block {
		margin-top: 4rem;
		padding-top: 2rem;
		border-top: 1px solid var(--rule);
	}

	.lead {
		margin: -0.5rem 0 1.5rem;
		font-size: 0.9rem;
	}

	.panel {
		padding: 1.25rem;
		border: 1px solid var(--ink);
		margin-bottom: 1.25rem;
	}

	.panel button {
		margin-top: 1rem;
	}

	.list textarea {
		min-height: 4rem;
	}

	.bar {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
	}

	.bar button {
		white-space: nowrap;
	}

	.buttons {
		display: flex;
		align-items: center;
		gap: 1.25rem;
	}

	.small {
		font-size: 0.85rem;
	}

	.add {
		margin-top: 2rem;
	}

	h3 {
		font-size: 1rem;
		margin: 0 0 1rem;
	}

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

	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 0.75rem;
		margin-top: 1.25rem;
	}

	/* Feature 015: Look */
	.look fieldset {
		border: 0;
		margin: 0 0 1.75rem;
		padding: 0;
	}

	.look legend {
		padding: 0;
		margin-bottom: 0.25rem;
		font-weight: 600;
	}

	.choices {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
		gap: 1rem;
		margin-top: 0.5rem;
	}

	.choice-card {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		padding: 0.9rem;
		border: 1px solid var(--soft);
		border-radius: var(--radius);
		cursor: pointer;
	}

	.choice-card:has(input:checked) {
		border: 2px solid var(--ink);
		padding: calc(0.9rem - 1px);
	}

	.choice-text {
		display: flex;
		gap: 0.6rem;
		align-items: baseline;
	}

	.choice-text strong,
	.choice-text .small {
		display: block;
	}

	/* the samples show each theme as it is, whatever theme Bark uses now */
	.sample {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		height: 4.5rem;
		padding: 0 1rem;
		border: 1px solid #000;
		background: #fff;
		color: #000;
	}

	.sample .aa {
		font-family: 'Lora', Georgia, serif;
		font-size: 1.4rem;
		font-weight: 600;
	}

	.sample .btn {
		padding: 0.25rem 0.7rem;
		background: #000;
		color: #fff;
		font-size: 0.75rem;
		font-weight: 600;
	}

	.sample .field {
		flex: 1;
		height: 1px;
		background: #000;
	}

	.sample.soft {
		border-color: #e2e0da;
		border-radius: 10px;
		background: #f3f2ef;
		color: #1a1a1a;
	}

	.sample.soft .btn {
		border-radius: 6px;
		background: #111;
		font-family: system-ui, sans-serif;
	}

	.sample.soft .field {
		height: 1.5rem;
		border: 1px solid #e2e0da;
		border-radius: 6px;
		background: #fff;
	}

	.sample.layout {
		gap: 0;
		align-items: stretch;
		padding: 0;
		overflow: hidden;
		border-color: var(--soft);
		background: var(--paper);
	}

	.sample.layout .col {
		flex: 0 0 22%;
		border-right: 1px solid var(--soft);
		background: var(--hover);
	}

	.sample.layout .col.list {
		flex-basis: 28%;
		background: transparent;
		background-image: repeating-linear-gradient(to bottom, transparent 0 0.7rem, var(--soft) 0.7rem calc(0.7rem + 1px));
	}

	.sample.layout .page {
		flex: 1;
		margin: 0.6rem;
		background-image: linear-gradient(var(--soft), var(--soft)), linear-gradient(var(--soft), var(--soft));
		background-size:
			60% 0.5rem,
			90% 1.6rem;
		background-position:
			0 0,
			0 1rem;
		background-repeat: no-repeat;
	}

	.pills {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		margin-top: 0.5rem;
	}

	.pill {
		display: inline-flex;
		align-items: center;
		min-height: 2.5rem;
		padding: 0 0.9rem;
		border: 1px solid var(--soft);
		border-radius: var(--radius);
		cursor: pointer;
	}

	.pill:has(input:checked) {
		border: 2px solid var(--ink);
		padding: 0 calc(0.9rem - 1px);
	}

	.look input[type='radio'] {
		accent-color: var(--ink);
		margin: 0 0.5rem 0 0;
	}
</style>
