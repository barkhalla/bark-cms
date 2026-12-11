<script lang="ts">
	import { ui } from '#lib/ui/context.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const { t } = ui();

	const errorFor = (action: string) => (form?.action === action ? form.error : undefined);
</script>

<p class="crumb-line">{t('nav.settings')} / {t('settings.group.site')}</p>
<div class="head">
	<h1>{t('nav.media')}</h1>
</div>
<p class="lead">{t('settings.media.lead')} <code>public/media</code> {t('settings.media.and')} <code>/media</code> {t('settings.media.forVite')}</p>

{#if data.saved && !form?.error}
	<p class="notice" role="status">{t('save.savedDot')}</p>
{/if}

<form method="POST" action="?/saveMedia" class="panel">
	{#if errorFor('saveMedia')}<p class="notice" role="alert">{errorFor('saveMedia')}</p>{/if}
	<input type="hidden" name="version" value={data.version} />
	<div class="grid">
		<div>
			<label for="media-folder">{t('settings.media.folder')}</label>
			<input id="media-folder" name="folder" type="text" value={data.media?.folder ?? ''} placeholder="public/media" />
		</div>
		<div>
			<label for="media-url">{t('settings.media.url')}</label>
			<input id="media-url" name="url" type="text" value={data.media?.url ?? ''} placeholder="/media" />
		</div>
	</div>
	<button type="submit">{t('settings.media.save')}</button>
</form>

<!-- Feature 022 -->
<section class="photos">
	<h2>{t('settings.photo.title')}</h2>
	<p class="muted">{t('settings.photo.lead')}</p>
	{#if data.media}
		<form method="POST" action="?/saveTransform" class="panel">
			{#if errorFor('saveTransform')}<p class="notice" role="alert">{errorFor('saveTransform')}</p>{/if}
			<input type="hidden" name="version" value={data.version} />
			<label class="check"><input type="checkbox" name="on" checked={!!data.media.transform} /> {t('settings.photo.on')}</label>
			<div class="grid">
				<div>
					<label for="max-size">{t('settings.photo.maxSize')}</label>
					<input id="max-size" name="max_size" type="number" min="100" max="10000" step="1" value={data.media.transform?.maxSize ?? 2000} />
				</div>
				<div>
					<label for="quality">{t('settings.photo.quality')}</label>
					<input id="quality" name="quality" type="number" min="1" max="100" step="1" value={data.media.transform?.quality ?? 85} />
				</div>
			</div>
			<p class="muted small">{t('settings.photo.note')}</p>
			<button type="submit">{t('save.button.save')}</button>
		</form>
	{:else}
		<p class="muted">{t('settings.mediaFirst')}.</p>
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
