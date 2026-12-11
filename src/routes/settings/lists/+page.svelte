<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const errorFor = (action: string) => (form?.action === action ? form.error : undefined);
	const here = resolve('/settings/lists');
</script>

<p class="crumb-line">Settings / Content model</p>
<div class="head">
	<h1>Shared lists</h1>
</div>
<p class="lead">Options shared by Choice fields of several collections, one item per line. Every field that uses a list changes with it.</p>

{#if data.saved && !form?.error}
	<p class="notice" role="status">Saved.</p>
{/if}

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
	.list textarea {
		min-height: 4rem;
	}
</style>
