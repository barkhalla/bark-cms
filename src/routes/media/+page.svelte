<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import { ui } from '#lib/ui/context.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const { t } = ui();

	const here = resolve('/media');
	const size = (bytes: number) =>
		bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

	// Feature 063: a preview per file, its open state in the address like Remove…
	const isImage = (name: string) => /\.(png|jpe?g|gif|webp|avif|svg)$/i.test(name);
	const src = (name: string) => resolve('/media/[...file]', { file: name });
	const open = (name: string) => `${here}?file=${encodeURIComponent(name)}`;
	const typeOf = (name: string) => name.split('.').pop()?.toUpperCase() ?? '';
	const entryHref = (id: string) => {
		const [collection, ...rest] = id.split('/');
		return resolve('/[collection]/[slug]', { collection, slug: rest.join('/') });
	};
	let pixels = $state<{ name: string; w: number; h: number } | null>(null);
	let copied = $state('');
	let scripted = $state(false);
	onMount(() => (scripted = true));

	/** Its size in pixels, also when the picture loaded before the page's script started */
	const measure = (name: string) => (img: HTMLImageElement) => {
		const read = () => img.naturalWidth && (pixels = { name, w: img.naturalWidth, h: img.naturalHeight });
		if (img.complete) read();
		img.addEventListener('load', read);
		return () => img.removeEventListener('load', read);
	};

	async function copy(url: string) {
		await navigator.clipboard.writeText(url);
		copied = url;
	}

	/** The arrow keys step through the files while a preview is open */
	function step(event: KeyboardEvent) {
		const p = data.preview;
		if (!p || event.altKey || event.ctrlKey || event.metaKey) return;
		if ((event.target as Element | null)?.closest('input, textarea, select')) return;
		const to = event.key === 'ArrowRight' ? p.next : event.key === 'ArrowLeft' ? p.previous : null;
		if (!to) return;
		event.preventDefault();
		void goto(open(to), { replace: true, reset: false });
	}
</script>

<svelte:window onkeydown={step} />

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
					<!-- Feature 063: the thumbnail and the path open the preview; the path is the one the keyboard reaches -->
					<span class="thumb">
						{#if /\.(png|jpe?g|gif|webp|avif)$/i.test(file.name)}
							<img src={src(file.name)} alt={file.name} loading="lazy" />
						{:else}
							<span class="kind" aria-hidden="true">{typeOf(file.name)}</span>
						{/if}
						<!-- a click area over the thumbnail; the path below is the link the keyboard and screen readers use -->
						<a class="cover" href={open(file.name)} tabindex="-1" aria-hidden="true" data-sveltekit-reset="false"></a>
					</span>
					<div class="meta">
						<a class="path" href={open(file.name)} data-sveltekit-reset="false"><code>{file.url}</code></a>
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

{#if data.preview}
	{@const p = data.preview}
	{@const file = p.file}
	<ConfirmDialog title={file.name.split('/').pop() ?? file.name} cancelHref={here} wide kind="preview">
		{#snippet beside()}
			<nav class="steps" aria-label={t('media.steps')}>
				<span class="muted">{t('media.position', { n: p.position, total: data.files.length })}</span>
				{#if p.previous}<a class="button quiet icon" href={open(p.previous)} aria-label={t('media.previous')} data-sveltekit-replacestate data-sveltekit-reset="false">‹</a
					>{:else}<span class="button quiet icon" aria-hidden="true">‹</span>{/if}
				{#if p.next}<a class="button quiet icon" href={open(p.next)} aria-label={t('media.next')} data-sveltekit-replacestate data-sveltekit-reset="false">›</a
					>{:else}<span class="button quiet icon" aria-hidden="true">›</span>{/if}
				<a class="button quiet icon" href={here} aria-label={t('media.close')}>×</a>
			</nav>
		{/snippet}
		<figure class="large">
			{#if isImage(file.name)}
				{#key file.name}
					<img
						src={src(file.name)}
						alt=""
						{@attach measure(file.name)}
					/>
				{/key}
			{:else}
				<span class="kind big">{typeOf(file.name)}</span>
			{/if}
		</figure>
		<dl class="details">
			<dt>{t('media.path')}</dt>
			<dd><code>{file.url}</code></dd>
			<dt>{t('media.size')}</dt>
			<dd>
				{[pixels?.name === file.name ? t('media.pixels', { w: pixels.w, h: pixels.h }) : '', size(file.size), typeOf(file.name)]
					.filter(Boolean)
					.join(' · ')}
			</dd>
			<dt>{t('media.usedByLabel')}</dt>
			<dd>
				{#each file.usedBy as id, i (id)}{#if i}, {/if}<a href={entryHref(id)}>{id}</a>{:else}{t('media.notUsed')}{/each}
			</dd>
		</dl>
		<div class="preview-actions">
			<div class="buttons">
				{#if scripted}<button type="button" onclick={() => copy(file.url)}>{t('media.copyPath')}</button>{/if}
				<a class="button quiet" href={src(file.name)} target="_blank" rel="noopener">{t('media.openFull')}</a>
			</div>
			<p class="muted" role="status">
				{#if copied === file.url}{t('media.copied')}{/if}
				{#if file.usedBy.length}{t('media.inUse')}{:else if data.canRemove}<a href="{here}?remove={encodeURIComponent(file.name)}">{t('media.removeDots')}</a>{/if}
			</p>
		</div>
	</ConfirmDialog>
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

	/* Feature 063 */
	.thumb {
		position: relative;
		line-height: 0;
	}

	.cover {
		position: absolute;
		inset: 0;
	}

	.path {
		color: inherit;
		text-decoration: none;
	}

	.path:hover code,
	.path:focus-visible code {
		text-decoration: underline;
	}

	.steps {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.steps .muted {
		margin-right: 0.25rem;
		white-space: nowrap;
	}

	.icon {
		display: inline-grid;
		place-items: center;
		width: 2.4rem;
		height: 2.4rem;
		padding: 0;
		font-size: 1.25rem;
		text-decoration: none;
	}

	span.icon {
		opacity: 0.35;
	}

	.large {
		margin: 0 0 1.25rem;
		height: min(52vh, 30rem);
		display: grid;
		place-items: center;
		border: 1px solid var(--rule);
		background: var(--hover);
		overflow: hidden;
		position: relative;
	}

	.large img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: contain;
		display: block;
	}

	.kind.big {
		width: 6rem;
		height: 6rem;
		font-size: 1.1rem;
	}

	.details {
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: 0.5rem 1.25rem;
		margin: 0;
		align-items: baseline;
	}

	.details dt {
		font-size: 0.75rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--muted);
	}

	.details dd {
		margin: 0;
		overflow-wrap: anywhere;
	}

	.preview-actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem 1rem;
		margin-top: 1.25rem;
	}

	.preview-actions .buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
	}

	.preview-actions p {
		margin: 0;
	}

	@media (max-width: 40rem) {
		.large {
			height: auto;
			aspect-ratio: 3 / 2;
		}

		.details {
			grid-template-columns: 1fr;
			gap: 0.15rem;
		}

		.details dd {
			margin-bottom: 0.6rem;
		}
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
