<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import { ui } from '#lib/ui/context.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const { t } = ui();

	const here = resolve('/settings/collections');
	const error = $derived(form?.action === 'addCollection' ? form.error : undefined);
</script>

<p class="crumb-line">{t('nav.settings')} / {t('settings.group.model')}</p>
<div class="head">
	<h1>{t('settings.collections')}</h1>
	<a href="{here}?new" class="button" data-sveltekit-reset="false" data-sveltekit-noscroll>{t('settings.col.new')}</a>
</div>
<p class="lead">{t('settings.col.lead')}</p>

{#if data.removed}
	<p class="notice" role="status">
		{t('settings.col.removed', { name: data.removed })}
	</p>
{/if}

<div class="scroll">
	<table>
		<thead>
			<tr>
				<th scope="col">{t('settings.col.collection')}</th>
				<th scope="col">{t('settings.col.folder')}</th>
				<th scope="col" class="num">{t('settings.col.fields')}</th>
				<th scope="col">{t('settings.col.pointedBy')}</th>
			</tr>
		</thead>
		<tbody>
			{#each data.collections as c (c.name)}
				<tr>
					<th scope="row"><a href={resolve('/settings/collections/[collection]', { collection: c.name })}>{c.label}</a></th>
					<td>{#if c.folder === null}<span class="muted">{t('settings.col.singlePages')}</span>{:else}<code>{c.folder}</code>{/if}</td>
					<td class="num">{c.fields}</td>
					<td class:muted={!c.pointedToBy.length}>{c.pointedToBy.join(' · ') || '—'}</td>
				</tr>
			{:else}
				<tr><td colspan="4" class="muted">{t('settings.col.none')}</td></tr>
			{/each}
		</tbody>
	</table>
</div>

{#if data.adding || error}
	<ConfirmDialog title={t('settings.col.new')} cancelHref={here}>
		<form method="POST" action="?/addCollection">
			{#if error}<p class="notice" role="alert">{error}</p>{/if}
			<input type="hidden" name="version" value={data.version} />
			<label for="label">{t('settings.col.label')}</label>
			<input id="label" name="label" type="text" placeholder={t('settings.col.labelExample')} required />
			<div class="grid optional">
				<div>
					<label for="name">{t('settings.col.name')} <span class="muted">({t('settings.optional')})</span></label>
					<input id="name" name="name" type="text" placeholder={t('settings.col.fromLabel')} />
				</div>
				<div>
					<label for="folder">{t('settings.col.folder')} <span class="muted">({t('settings.optional')})</span></label>
					<input id="folder" name="folder" type="text" placeholder={t('settings.col.sameAsName')} />
				</div>
			</div>
			<p class="muted small">{t('settings.col.startsWith')}</p>
			<div class="actions">
				<a href={here} class="button quiet">{t('common.cancel')}</a>
				<button type="submit">{t('settings.col.add')}</button>
			</div>
		</form>
	</ConfirmDialog>
{/if}

<style>
	.scroll {
		overflow-x: auto;
	}

	table {
		width: 100%;
		border-collapse: collapse;
	}

	thead th {
		padding: 0 0.75rem 0.6rem 0;
		border-bottom: 1px solid var(--rule);
		font-family: var(--font-ui);
		font-size: 0.75rem;
		font-weight: 400;
		letter-spacing: 0.1em;
		text-align: left;
		text-transform: uppercase;
		color: var(--muted);
	}

	tbody :is(th, td) {
		padding: 0.85rem 0.75rem 0.85rem 0;
		border-bottom: 1px solid var(--soft);
		font-weight: 400;
		text-align: left;
		vertical-align: baseline;
	}

	tbody tr:last-child :is(th, td) {
		border-bottom-color: var(--rule);
	}

	.num {
		text-align: right;
		padding-right: 2rem;
	}

	tbody .num {
		text-align: right;
	}

	code {
		font-size: 0.85rem;
	}

	.optional {
		margin-top: 1rem;
	}

	.small {
		margin: 1rem 0 0;
	}
</style>
