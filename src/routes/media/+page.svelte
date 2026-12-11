<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import { ui } from '#lib/ui/context.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const { t } = ui();

	const here = resolve('/media');
	const size = (bytes: number) =>
		bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
</script>

<h1>{t('nav.media')}</h1>

{#if !data.media}
	<p class="notice" role="status">
		{t('media.noFolder')} <a href={resolve('/settings/media')}>{t('nav.settings')} → {t('nav.media')}</a>.
	</p>
{:else}
	<p class="muted intro">
		{t('media.introIn')} <code>/{data.media.folder}</code>. {t('media.introServes')} <code>{data.media.url || '/'}</code>.
	</p>

	{#if data.uploaded && !form?.error}<p class="notice" role="status">{t('media.uploaded', { name: data.uploaded })}</p>{/if}
	{#if data.removed && !form?.error}<p class="notice" role="status">{t('media.removed', { name: data.removed })}</p>{/if}
	{#if form?.error}<p class="notice" role="alert">{form.error}</p>{/if}

	<form method="POST" action="?/upload" enctype="multipart/form-data" class="upload">
		<label for="file">{t('media.image')}</label>
		<div class="row">
			<input id="file" type="file" name="file" accept="image/png,image/jpeg,image/gif,image/webp,image/avif" />
			<button type="submit">{t('media.upload')}</button>
		</div>
		<p class="muted hint">{t('media.hint')}</p>
	</form>

	{#if data.files.length === 0}
		<p class="empty">{t('media.empty')}</p>
	{:else}
		<ul class="files">
			{#each data.files as file (file.name)}
				<li>
					{#if /\.(png|jpe?g|gif|webp|avif)$/i.test(file.name)}
						<img src={resolve('/media/[...file]', { file: file.name })} alt={file.name} loading="lazy" />
					{:else}
						<span class="kind" aria-hidden="true">{file.name.split('.').pop()?.toUpperCase()}</span>
					{/if}
					<div class="meta">
						<code>{file.url}</code>
						<span class="muted">
							{size(file.size)} ·
							{#if file.usedBy.length}{t('media.usedBy', { entries: file.usedBy.join(', ') })}{:else}{t('media.unused')}{/if}
						</span>
					</div>
					{#if data.canRemove && file.usedBy.length === 0}
						<a href="{here}?remove={encodeURIComponent(file.name)}" data-sveltekit-reset="false" aria-label={t('media.removeName', { name: file.name })}
							>{t('media.removeDots')}</a
						>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
{/if}

{#if data.removing}
	<ConfirmDialog title={t('media.removeTitle', { name: data.removing.name })} cancelHref={here}>
		<p>{t('media.removeBody')}</p>
		<form method="POST" action="?/remove" class="actions">
			<input type="hidden" name="file" value={data.removing.name} />
			<input type="hidden" name="confirm" value="yes" />
			<a href={here} class="button quiet">{t('common.cancel')}</a>
			<button type="submit">{t('media.removeFile')}</button>
		</form>
	</ConfirmDialog>
{/if}

<style>
	.intro {
		margin-top: -1rem;
	}

	.upload {
		padding: 1.25rem;
		border: 1px solid var(--ink);
		margin: 2rem 0 2.5rem;
	}

	.row {
		display: flex;
		flex-wrap: wrap; /* phones: the button goes under the file input (feature 013) */
		gap: 1rem;
		align-items: center;
		justify-content: space-between;
	}

	.row input[type='file'] {
		max-width: 100%;
	}

	.hint {
		margin: 0.6rem 0 0;
		font-size: 0.85rem;
		font-style: italic;
	}

	.files {
		list-style: none;
		padding: 0;
		margin: 0;
		border-top: 1px solid var(--rule);
	}

	.files li {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 0.75rem 0;
		border-bottom: 1px solid var(--rule);
	}

	.files img,
	.kind {
		width: 3.5rem;
		height: 3.5rem;
		object-fit: contain;
		border: 1px solid var(--rule);
		background: var(--hover);
	}

	/* Feature 027: songs and PDFs show their type instead of a picture */
	.kind {
		display: grid;
		place-items: center;
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--muted);
	}

	.meta {
		flex: 1;
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.meta code {
		overflow-wrap: anywhere;
	}

	.meta .muted {
		font-size: 0.85rem;
	}

	.empty {
		font-style: italic;
	}

	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 0.75rem;
		margin-top: 1.25rem;
	}
</style>
