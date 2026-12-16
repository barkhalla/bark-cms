<script lang="ts" module>
	export type Kind = 'audio' | 'image' | 'any';
	export const AUDIO = /\.(mp3|m4a|aac|wav|ogg|oga|flac|opus)$/i;
	export const IMAGE = /\.(png|jpe?g|gif|webp|avif|svg)$/i;
	export const fileName = (url: string) => decodeURIComponent(url.split('/').pop() ?? url);
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { previewSrc } from '#lib/media.ts';
	import { ui } from '#lib/ui/context.ts';

	const { t } = ui();

	interface Props {
		/** stored URLs of the media folder's files */
		files: string[];
		kind: Kind;
		/** the value in use, marked */
		current: string;
		mediaUrl: string;
		onpick: (url: string) => void;
		onclose: () => void;
	}

	let { files, kind, current, mediaUrl, onpick, onclose }: Props = $props();

	let dialog: HTMLDialogElement | undefined = $state();
	let search: HTMLInputElement | undefined = $state();
	let q = $state('');
	let picked = $state<string | null>(null);
	let listening = $state<string | null>(null);
	let player: HTMLAudioElement | undefined = $state();

	const ofKind = $derived(files.filter((f) => (kind === 'audio' ? AUDIO.test(f) : kind === 'image' ? IMAGE.test(f) : true)));
	const shown = $derived(q.trim() ? ofKind.filter((f) => f.toLowerCase().includes(q.trim().toLowerCase())) : ofKind);
	const srcOf = (url: string) => previewSrc(url, { url: mediaUrl }) ?? url;

	function listen(url: string) {
		if (!player) return;
		if (listening === url) {
			player.pause();
			listening = null;
			return;
		}
		player.src = srcOf(url);
		void player.play();
		listening = url;
	}

	function close() {
		player?.pause();
		dialog?.close();
	}

	onMount(() => {
		dialog?.showModal();
		search?.focus();
	});
</script>

<dialog bind:this={dialog} class="picker" aria-labelledby="picker-title" onclose={() => (player?.pause(), onclose())} data-media-picker>
	<div class="top">
		<h2 id="picker-title">{t('picker.title')}</h2>
		<button type="button" class="link" onclick={close}>{t('field.media.cancel')}</button>
	</div>
	<div class="search">
		<input bind:this={search} type="search" bind:value={q} placeholder={t('picker.search')} aria-label={t('picker.search')} autocomplete="off" onkeydown={(e) => e.key === 'Enter' && e.preventDefault()} />
	</div>
	<audio bind:this={player} onended={() => (listening = null)}></audio>
	{#if shown.length}
		<!-- Feature 058: a list of buttons; the one picked is pressed -->
		<ul class="files" aria-label={t('picker.title')}>
			{#each shown as url (url)}
				<li class:picked={picked === url}>
					{#if kind === 'audio' || AUDIO.test(url)}
						<button type="button" class="play" onclick={() => listen(url)} aria-label={listening === url ? t('field.audio.pause', { name: fileName(url) }) : t('field.audio.play', { name: fileName(url) })}>
							{#if listening === url}
								<svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 2h3v10H3zM8 2h3v10H8z" fill="currentColor" /></svg>
							{:else}
								<svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><path d="M3.5 1.8v10.4L12 7z" fill="currentColor" /></svg>
							{/if}
						</button>
					{:else if IMAGE.test(url)}
						<img class="thumb" src={srcOf(url)} alt="" loading="lazy" />
					{/if}
					<button
						type="button"
						class="name"
						aria-pressed={picked === url}
						onclick={() => (picked = url)}
						ondblclick={() => (close(), onpick(url))}
					>
						<span class="file">{fileName(url)}</span>
						{#if url === current}<span class="muted in-use">{t('picker.inUse')}</span>{/if}
					</button>
					{#if picked === url}<svg class="tick" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" stroke-width="2" /></svg>{/if}
				</li>
			{/each}
		</ul>
	{:else}
		<p class="muted none">{q.trim() ? t('picker.noMatch', { q: q.trim() }) : t('picker.empty')}</p>
	{/if}
	<!-- Feature 058: what the search left, said politely -->
	<p class="visually-hidden" role="status">{q.trim() ? (shown.length ? t('picker.filesShown', { n: shown.length }) : t('picker.noMatch', { q: q.trim() })) : ''}</p>
	<div class="foot">
		<button type="button" class="button" disabled={!picked} onclick={() => picked && (close(), onpick(picked))}>
			{picked ? t('picker.use', { name: fileName(picked) }) : t('picker.title')}
		</button>
	</div>
</dialog>

<style>
	.picker {
		width: min(32rem, calc(100vw - 2rem));
		max-height: min(40rem, calc(100vh - 4rem));
		padding: 0;
		border: 1px solid var(--ink);
		background: var(--paper);
		color: var(--ink);
		box-shadow: 6px 6px 0 var(--ink);
	}

	.picker[open] {
		display: flex;
		flex-direction: column;
	}

	.picker::backdrop {
		background: rgb(0 0 0 / 0.35);
	}

	.top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.9rem 1.25rem;
		border-bottom: 1px solid var(--ink);
	}

	h2 {
		margin: 0;
		font-size: 1.1rem;
	}

	.link {
		padding: 0.25rem 0;
		border: 0;
		background: none;
		color: var(--ink);
		font: inherit;
		text-decoration: underline;
		cursor: pointer;
	}

	.search {
		padding: 0.9rem 1.25rem 0.4rem;
	}

	.search input {
		width: 100%;
		box-sizing: border-box;
	}

	.files {
		flex: 1;
		overflow-y: auto;
		list-style: none;
		margin: 0;
		padding: 0.25rem 0;
	}

	li {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 3.25rem;
		padding: 0.3rem 1.25rem;
		border-bottom: 1px solid var(--rule);
	}

	li:last-child {
		border-bottom: 0;
	}

	li.picked {
		background: var(--hover);
	}

	.play {
		display: grid;
		place-items: center;
		flex: none;
		width: 2.25rem;
		height: 2.25rem;
		padding: 0;
		border: 1px solid var(--ink);
		border-radius: 50%;
		background: var(--paper);
		color: var(--ink);
		cursor: pointer;
	}

	.thumb {
		flex: none;
		width: 2.5rem;
		height: 2.5rem;
		object-fit: cover;
		border: 1px solid var(--rule);
	}

	.name {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		flex: 1;
		min-width: 0;
		min-height: 2.75rem;
		justify-content: center;
		padding: 0;
		border: 0;
		background: none;
		color: var(--ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	.file {
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-family: var(--font-mono, ui-monospace, Menlo, monospace);
		font-size: 0.85rem;
	}

	.in-use {
		font-size: 0.75rem;
	}

	.none {
		padding: 1rem 1.25rem;
		font-style: italic;
	}

	.foot {
		padding: 0.9rem 1.25rem 1.1rem;
		border-top: 1px solid var(--rule);
	}

	.foot .button {
		width: 100%;
	}

	/* phones: the whole screen */
	@media (max-width: 40rem) {
		.picker {
			width: 100vw;
			max-width: none;
			height: 100dvh;
			max-height: none;
			margin: 0;
			border: 0;
			box-shadow: none;
		}

		.play {
			width: 2.75rem;
			height: 2.75rem;
		}
	}
</style>
