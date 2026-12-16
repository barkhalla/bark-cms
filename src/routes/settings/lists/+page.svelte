<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import { ui } from '#lib/ui/context.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const { t } = ui();

	const errorFor = (action: string) => (form?.action === action ? form.error : undefined);
	const here = resolve('/settings/lists');
</script>

<p class="crumb-line">{t('nav.settings')} / {t('settings.group.model')}</p>
<div class="head">
	<h1>{t('settings.lists')}</h1>
</div>
<p class="lead">{t('settings.lists.lead')}</p>

{#if data.saved && !form?.error}
	<p class="notice" role="status">{t('save.savedDot')}</p>
{/if}

{#each data.lists as list (list.name)}
	<form method="POST" action="?/saveList" class="panel list">
		<input type="hidden" name="version" value={data.version} />
		<input type="hidden" name="name" value={list.name} />
		<!-- Feature 058: each list is a section a screen reader can jump to -->
		<h2 class="visually-hidden">{list.name}</h2>
		{#if errorFor(`list:${list.name}`)}<p class="notice" role="alert">{errorFor(`list:${list.name}`)}</p>{/if}
		<label for="list-{list.name}">{t('settings.lists.itemsOf', { name: list.name })}</label>
		<textarea id="list-{list.name}" name="items" rows={Math.min(8, list.items.length + 1)}>{list.items.join('\n')}</textarea>
		<div class="bar">
			<span class="muted small">
				{#if list.usedBy.length}{t('settings.lists.usedBy', { users: list.usedBy.join(', ') })}{:else}{t('settings.lists.unused')}{/if}
			</span>
			<span class="buttons">
				{#if !list.usedBy.length}
					<a href="{here}?removeList={encodeURIComponent(list.name)}" data-sveltekit-reset="false">{t('media.removeDots')}</a>
				{/if}
				<button type="submit">{t('settings.lists.save')}</button>
			</span>
		</div>
	</form>
{/each}

<form method="POST" action="?/addList" class="add">
	<h2>{t('settings.lists.addTitle')}</h2>
	{#if errorFor('addList')}<p class="notice" role="alert">{errorFor('addList')}</p>{/if}
	<input type="hidden" name="version" value={data.version} />
	<div class="grid">
		<div>
			<label for="new-list-name">{t('settings.lists.name')}</label>
			<input id="new-list-name" name="name" type="text" placeholder="platforms" />
		</div>
		<div>
			<label for="new-list-items">{t('settings.lists.items')}</label>
			<textarea id="new-list-items" name="items" rows="3" placeholder={'Steam\nitch.io'}></textarea>
		</div>
	</div>
	<button type="submit">{t('settings.lists.add')}</button>
</form>

{#if data.removingList}
	<ConfirmDialog title={t('settings.lists.removeTitle', { name: data.removingList })} cancelHref={here}>
		<p>{t('settings.lists.removeBody')}</p>
		<form method="POST" action="?/removeList" class="actions">
			<input type="hidden" name="version" value={data.version} />
			<input type="hidden" name="name" value={data.removingList} />
			<input type="hidden" name="confirm" value="yes" />
			<a href={here} class="button quiet">{t('common.cancel')}</a>
			<button type="submit">{t('settings.lists.remove')}</button>
		</form>
	</ConfirmDialog>
{/if}

<style>
	/* Feature 058: a level-2 heading that keeps the size it had as level 3 */
	.add h2 {
		font-size: 1.17em;
	}

	.list textarea {
		min-height: 4rem;
	}
</style>
