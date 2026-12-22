<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import type { Field } from '#lib/server/cms/config.ts';
	import { previewSrc } from '#lib/media.ts';
	import { shrink, size } from '#lib/shrink.ts';
	import { ui } from '#lib/ui/context.ts';
	import AudioPlayer from './AudioPlayer.svelte';
	import MediaPicker, { AUDIO, fileName, type Kind } from './MediaPicker.svelte';
	import type { FormContext } from './Fields.svelte';

	const { t } = ui();

	interface Props {
		field: Field;
		name: string;
		id: string;
		value: string;
		ctx: FormContext;
		invalid: boolean;
		describedby: string | undefined;
		/** Feature 057: the picture's text; "" decorative, undefined not written */
		alt?: string;
	}

	let { field, name, id, value, ctx, invalid, describedby, alt }: Props = $props();

	// Feature 057: the text and Decorative; unticking Decorative brings the text back
	// svelte-ignore state_referenced_locally
	let altText = $state(alt ?? '');
	// svelte-ignore state_referenced_locally
	let decorative = $state(alt === '');
	const described = $derived(field.alt ? (decorative ? '' : altText.trim()) : field.label);

	const image = $derived(field.type === 'image');
	// what the path box holds now; null = the stored value
	let typed = $state<string | null>(null);
	const current = $derived(typed ?? value);
	const inBucket = $derived(!!field.bucket && !!ctx.media?.bucket && !ctx.media.bucket.private && current.startsWith(`${ctx.media.bucket.publicUrl}/`));
	// Feature 038: a file in a private bucket is a key the browser can't load; it shows by name
	const hidden = $derived(!!field.bucket && !!ctx.media?.bucket?.private);
	const src = $derived(hidden ? null : inBucket ? current : ctx.media ? previewSrc(current, ctx.media) : null);
	const audio = $derived(AUDIO.test(current));
	const kind: Kind = $derived(
		image ? 'image' : /audio|\.(mp3|m4a|aac|wav|ogg|oga|flac|opus)/i.test(field.accept ?? '') || AUDIO.test(value) ? 'audio' : 'any'
	);

	let running = $state(false);
	let pathBox: HTMLInputElement | undefined = $state();
	let fileBox: HTMLInputElement | undefined = $state();
	let menuButton: HTMLButtonElement | undefined = $state();
	let menuOpen = $state(false);
	let typing = $state(false);
	let picking = $state(false);
	let dropping = $state(false);
	/** a file chosen on this device, before it uploads */
	let chosen = $state<{ name: string; size: number; preview: string | null } | null>(null);
	/** Feature 022/025: what happened to it: made smaller, uploading, uploaded */
	let status = $state('');
	let percent = $state<number | null>(null);

	// Feature 068: once saved, the field shows what was saved, even if the item moved
	// svelte-ignore state_referenced_locally
	let seen = ctx.saves;
	$effect.pre(() => {
		if (ctx.saves === seen) return;
		seen = ctx.saves;
		untrack(() => {
			clearChosen();
			typed = null;
			typing = false;
			altText = alt ?? '';
			decorative = alt === '';
		});
	});

	onMount(() => {
		running = true;
		const away = (e: PointerEvent) => {
			if (menuOpen && !(e.target as Element).closest?.(`[data-media-menu="${id}"]`)) menuOpen = false;
		};
		addEventListener('pointerdown', away);
		return () => removeEventListener('pointerdown', away);
	});

	function setPath(url: string) {
		typed = url;
		if (pathBox) pathBox.value = url;
		ctx.changed();
	}

	function clearChosen() {
		if (fileBox) fileBox.value = '';
		if (chosen?.preview) URL.revokeObjectURL(chosen.preview);
		chosen = null;
		status = '';
		percent = null;
	}

	function act(what: 'upload' | 'choose' | 'path' | 'remove') {
		menuOpen = false;
		if (what === 'upload') fileBox?.click();
		else if (what === 'choose') picking = true;
		else if (what === 'path') {
			typing = true;
			void tick().then(() => pathBox?.focus());
		} else {
			clearChosen();
			setPath('');
			void tick().then(() => menuButton?.focus());
		}
	}

	function menuKey(e: KeyboardEvent) {
		// Cancel shows only on phones: the keys move between the items that are there
		const items = [...((e.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])].filter((b) => b.checkVisibility());
		const at = items.indexOf(document.activeElement as HTMLButtonElement);
		if (e.key === 'Escape') {
			menuOpen = false;
			menuButton?.focus();
		} else if (e.key === 'Tab') {
			// Feature 058: Tab leaves the menu from its button, so the focus goes on from there
			menuButton?.focus();
			menuOpen = false;
			return;
		} else if (e.key === 'ArrowDown') items[(at + 1) % items.length]?.focus();
		else if (e.key === 'ArrowUp') items[(at - 1 + items.length) % items.length]?.focus();
		else if (e.key === 'Home') items[0]?.focus();
		else if (e.key === 'End') items.at(-1)?.focus();
		else return;
		e.preventDefault();
	}

	async function openMenu() {
		menuOpen = !menuOpen;
		if (menuOpen) {
			await tick();
			document.querySelector<HTMLButtonElement>(`[data-media-menu="${id}"] [role="menuitem"]`)?.focus();
		}
	}

	function choose() {
		const file = fileBox?.files?.[0];
		if (!fileBox || !file) return;
		if (chosen?.preview) URL.revokeObjectURL(chosen.preview);
		chosen = { name: file.name, size: file.size, preview: image ? URL.createObjectURL(file) : null };
		status = '';
		percent = null;
		typing = false;
		ctx.changed();
		if (image) shrinkPhoto(fileBox, file);
		else if (field.bucket) toBucket(fileBox, file);
	}

	function shrinkPhoto(input: HTMLInputElement, file: File) {
		const transform = ctx.media?.transform;
		if (!transform) return;
		status = t('upload.shrinking');
		const job = shrink(file, transform).then((done) => {
			if (input.files?.[0] !== file) return; // another file was chosen meanwhile
			if (!done) return void (status = '');
			const list = new DataTransfer();
			list.items.add(done.file);
			input.files = list.files;
			if (chosen) chosen.size = done.file.size;
			status = t('upload.shrunk', { from: size(file.size), to: size(done.file.size), width: done.width, height: done.height });
		});
		ctx.pending.add(job);
		job.finally(() => ctx.pending.delete(job));
	}

	const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;

	/**
	 * Feature 025: straight from the browser to the bucket, with a one-time link
	 * from the server. The field then holds the file's address. If that fails
	 * (the bucket doesn't allow this address yet, say), the file stays in the
	 * form and goes with it when saving.
	 */
	function toBucket(input: HTMLInputElement, file: File) {
		status = t('upload.sending', { name: file.name });
		percent = 0;
		const job = (async () => {
			const res = await fetch(resolve('/media/upload-url'), {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ name: file.name, type: file.type, size: file.size })
			});
			if (!res.ok) throw new Error((await res.text()).replace(/<[^>]+>/g, '').trim().slice(0, 200) || `error ${res.status}`);
			const link = (await res.json()) as { url: string; headers: Record<string, string>; value: string };
			await new Promise<void>((done, fail) => {
				const xhr = new XMLHttpRequest();
				xhr.open('PUT', link.url);
				for (const [k, v] of Object.entries(link.headers)) xhr.setRequestHeader(k, v);
				xhr.upload.onprogress = (p) => {
					if (!p.lengthComputable) return;
					percent = Math.round((p.loaded / p.total) * 100);
					status = t('upload.progress', { name: file.name, percent, size: mb(file.size) });
				};
				xhr.onload = () => (xhr.status < 300 ? done() : fail(new Error(t('upload.storageAnswered', { status: xhr.status }))));
				xhr.onerror = () => fail(new Error(t('upload.storageUnreachable')));
				xhr.send(file);
			});
			if (input.files?.[0] !== file) return;
			input.value = '';
			chosen = null;
			percent = null;
			setPath(link.value);
			status = t('upload.sent', { name: file.name, size: mb(file.size) });
		})().catch((err: Error) => {
			percent = null;
			status = t('upload.later', { reason: err.message });
		});
		ctx.pending.add(job);
		job.finally(() => ctx.pending.delete(job));
	}

	// Feature 035: a file dropped on the field is chosen as if picked
	const hasFiles = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');
	function dragOver(e: DragEvent) {
		if (!hasFiles(e) || ctx.readOnly) return;
		e.preventDefault();
		e.stopPropagation();
		dropping = true;
	}
	function dropFile(e: DragEvent) {
		if (!hasFiles(e) || !fileBox || ctx.readOnly) return;
		e.preventDefault();
		e.stopPropagation();
		dropping = false;
		const file = e.dataTransfer?.files[0];
		if (!file) return;
		const list = new DataTransfer();
		list.items.add(file);
		fileBox.files = list.files;
		choose();
	}

	const addLabel = $derived(kind === 'audio' ? t('field.media.addAudio') : image ? t('field.media.addImage') : t('field.media.addFile'));
	const noneLabel = $derived(kind === 'audio' ? t('field.media.noAudio') : image ? t('field.media.noImage') : t('field.media.noFile'));
	const shownImage = $derived(chosen?.preview ?? (image && src ? src : null));
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="media"
	class:image
	class:dropping
	data-media-field={id}
	ondragover={dragOver}
	ondragleave={() => (dropping = false)}
	ondrop={dropFile}
>
	{#if shownImage}<img class="miniature" src={shownImage} alt={described} />{/if}
	<div class="inputs">
		<!-- Feature 035: with JavaScript, the file on one line and a menu; without it, the path and the browser's file input -->
		<div class="line js-only" data-media-line>
			{#if dropping}
				<span class="drop">{t('field.media.drop')}</span>
			{:else if chosen}
				<span class="chosen" data-media-chosen>
					<span class="name">{chosen.name}</span>
					<span class="muted">{percent !== null ? status : t('field.media.chosen', { size: size(chosen.size) })}</span>
					{#if percent !== null}<span class="progress" aria-hidden="true"><span style:width="{percent}%"></span></span>{/if}
				</span>
				<button type="button" class="link" onclick={clearChosen}>{t('field.media.remove')}</button>
			{:else if current}
				{#if audio && src}
					<AudioPlayer {src} name={fileName(current)} />
				{:else}
					<span class="name" data-media-name>{fileName(current)}</span>
				{/if}
			{:else}
				<span class="muted none">{noneLabel}</span>
			{/if}
			{#if !chosen && !dropping}
				<span class="menu-wrap" data-media-menu={id}>
					<button
						bind:this={menuButton}
						type="button"
						class={current ? 'link' : 'button quiet'}
						aria-haspopup="menu"
						aria-expanded={menuOpen}
						aria-label="{current ? t('field.media.replace') : addLabel} {field.label}"
						onclick={openMenu}
						disabled={ctx.readOnly}
					>
						{current ? t('field.media.replace') : addLabel}
					</button>
					{#if menuOpen}
						<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
						<div class="menu" role="menu" tabindex="-1" onkeydown={menuKey}>
							<button type="button" role="menuitem" tabindex="-1" onclick={() => act('upload')}>{t('field.media.upload')}</button>
							{#if ctx.media?.files.length}<button type="button" role="menuitem" tabindex="-1" onclick={() => act('choose')}>{t('field.media.choose')}</button>{/if}
							<button type="button" role="menuitem" tabindex="-1" onclick={() => act('path')}>{t('field.media.path')}</button>
							{#if current}<button type="button" role="menuitem" tabindex="-1" onclick={() => act('remove')}>{t('field.media.remove')}</button>{/if}
							<button type="button" role="menuitem" tabindex="-1" class="cancel" onclick={() => ((menuOpen = false), menuButton?.focus())}>{t('field.media.cancel')}</button>
						</div>
						<button type="button" class="backdrop" aria-hidden="true" tabindex="-1" onclick={() => (menuOpen = false)}></button>
					{/if}
				</span>
			{/if}
		</div>

		<div class="path" class:typing>
			<input
				bind:this={pathBox}
				{id}
				type="text"
				{name}
				value={current}
				oninput={(e) => (typed = (e.currentTarget as HTMLInputElement).value)}
				onblur={() => (typing = false)}
				list={ctx.media?.files.length ? `${id}-files` : undefined}
				placeholder={ctx.media ? `${ctx.media.url}/…` : ''}
				aria-invalid={invalid}
				aria-describedby={describedby}
			/>
			{#if ctx.media?.files.length}
				<datalist id="{id}-files">
					{#each ctx.media.files as url (url)}<option value={url}></option>{/each}
				</datalist>
			{/if}
		</div>
		{#if src && audio}<audio class="no-js-player" controls preload="none" {src}></audio>{/if}

		<div class="upload-box">
			<label class="upload" for="{id}-upload">{image ? t('upload.image') : t('upload.file')}</label>
			<input
				bind:this={fileBox}
				id="{id}-upload"
				type="file"
				name="{name}__upload"
				tabindex={running ? -1 : undefined}
				accept={image ? 'image/png,image/jpeg,image/gif,image/webp,image/avif' : field.accept}
				onchange={choose}
			/>
		</div>
		{#if status && percent === null}<p class="muted hint" role="status">{status}</p>{/if}
		<p class="muted hint">
			{#if image}
				{ctx.media?.transform ? t('upload.imageHintWebp', { px: ctx.media.transform.maxSize }) : t('upload.imageHint')}
			{:else if field.bucket}
				{ctx.media?.bucket ? t('upload.bucketHintMax', { mb: Math.round(ctx.media.bucket.maxSize / 1024 / 1024) }) : t('upload.bucketHint')}
			{:else}
				{t('upload.fileHint')}
			{/if}
		</p>
		{#if field.alt}
			<!-- Feature 057 (X1): the text under the file, with a hint and Decorative -->
			<div class="alt" data-alt>
				<label for="{id}-alt">{t('alt.label')}</label>
				<textarea
					id="{id}-alt"
					name="{name}__alt"
					rows="2"
					value={decorative ? '' : altText}
					oninput={(e) => (altText = (e.currentTarget as HTMLTextAreaElement).value)}
					placeholder={decorative ? t('alt.decorativeOn') : t('alt.placeholder')}
					disabled={decorative || ctx.readOnly}
					aria-invalid={invalid && !decorative && !altText.trim()}
					aria-describedby="{id}-alt-hint"
				></textarea>
				<p class="muted hint" id="{id}-alt-hint">{t('alt.hint')}</p>
				<label class="decorative">
					<input type="checkbox" id="{id}-decorative" name="{name}__decorative" bind:checked={decorative} disabled={ctx.readOnly} />
					{t('alt.decorative')}
				</label>
			</div>
		{/if}
	</div>
</div>

{#if picking && ctx.media}
	<MediaPicker
		files={ctx.media.files}
		{kind}
		{current}
		mediaUrl={ctx.media.url}
		onpick={(url) => {
			clearChosen();
			setPath(url);
		}}
		onclose={() => ((picking = false), menuButton?.focus())}
	/>
{/if}

<style>
	.media {
		display: flex;
		gap: 1.25rem;
		align-items: flex-start;
	}

	.miniature {
		flex: none;
		width: 6rem;
		height: 6rem;
		object-fit: contain;
		border: 1px solid var(--rule);
		background: var(--hover);
	}

	/* Feature 057 */
	.alt {
		margin-top: 1rem;
	}

	.alt > label:first-child {
		display: block;
		margin-bottom: 0.4rem;
		font-family: var(--font-ui);
		font-size: 0.9rem;
	}

	.alt textarea {
		width: 100%;
		box-sizing: border-box;
		resize: vertical;
	}

	.alt textarea:disabled {
		background: var(--hover);
	}

	.decorative {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		margin-top: 0.5rem;
		font-family: var(--font-ui);
		font-size: 0.9rem;
	}

	.decorative input {
		margin: 0;
	}

	.inputs {
		flex: 1;
		min-width: 0; /* the file input must not push the page wider (feature 013) */
		container: media-line / inline-size;
	}

	/* Without JavaScript the field is the path and the browser's file input, as before */
	.js-only {
		display: none;
	}

	.line {
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem 0.75rem;
		min-height: 3rem;
		padding: 0.45rem 0.75rem;
		border: 1px solid var(--field-border);
		border-radius: var(--radius);
	}

	.dropping .line {
		border: 2px dashed var(--ink);
		padding: calc(0.45rem - 1px) calc(0.75rem - 1px);
		background: var(--hover);
	}

	.path.typing {
		margin-top: 0.6rem;
	}

	.name {
		flex: 1 1 auto;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-family: var(--font-mono, ui-monospace, Menlo, monospace);
		font-size: 0.8rem;
	}

	.none,
	.drop {
		flex: 1 1 auto;
		font-style: italic;
	}

	.drop {
		font-weight: 600;
		font-style: normal;
	}

	.chosen {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		flex: 1 1 auto;
		min-width: 0;
		font-size: 0.85rem;
	}

	.chosen .name {
		flex: none;
	}

	.progress {
		display: block;
		height: 4px;
		margin-top: 0.25rem;
		background: var(--rule);
	}

	.progress span {
		display: block;
		height: 100%;
		background: var(--ink);
	}

	.link {
		flex: none;
		padding: 0.35rem 0;
		border: 0;
		background: none;
		color: var(--ink);
		font: inherit;
		font-size: 0.85rem;
		text-decoration: underline;
		cursor: pointer;
	}

	.menu-wrap {
		position: relative;
		flex: none;
		margin-left: auto;
	}

	.menu {
		position: absolute;
		z-index: 20;
		top: calc(100% + 0.4rem);
		right: 0;
		display: flex;
		flex-direction: column;
		min-width: 15rem;
		padding: 0.35rem 0;
		border: 1px solid var(--ink);
		background: var(--paper);
		box-shadow: 6px 6px 0 var(--ink);
	}

	.menu button {
		min-height: 2.5rem;
		padding: 0 1rem;
		border: 0;
		background: none;
		color: var(--ink);
		font: inherit;
		text-align: left;
		white-space: nowrap;
		cursor: pointer;
	}

	.menu button:hover {
		background: var(--hover);
	}

	/* Feature 058: the item the keyboard is on shows the focus ring, inside the menu */
	.menu button:focus {
		background: var(--hover);
		outline: 2px solid var(--ink);
		outline-offset: -5px;
	}

	.menu .cancel,
	.backdrop {
		display: none;
	}

	.no-js-player {
		display: block;
		width: 100%;
		height: 2.25rem;
		margin-top: 0.75rem;
	}

	.upload {
		display: block;
		margin-top: 0.9rem;
		font-size: 0.9rem;
	}

	.upload-box input[type='file'] {
		max-width: 100%;
	}

	.hint {
		margin: 0.35rem 0 0;
		font-size: 0.8rem;
		font-style: italic;
	}

	@media (max-width: 40rem) {
		.media {
			gap: 0.9rem;
		}

		.miniature {
			width: 4.5rem;
			height: 4.5rem;
		}

		/* phones: the menu is a sheet from the bottom, with Cancel at thumb height */
		.menu {
			position: fixed;
			z-index: 41;
			inset: auto 0 0 0;
			min-width: 0;
			padding: 0.5rem 0 calc(1rem + env(safe-area-inset-bottom));
			border-width: 1px 0 0;
			box-shadow: none;
		}

		.menu button {
			min-height: 3.25rem;
			padding: 0 1.25rem;
			font-size: 1.05rem;
			border-bottom: 1px solid var(--rule);
		}

		.menu .cancel {
			display: block;
			margin: 0.75rem 1.25rem 0;
			border: 1px solid var(--ink);
			text-align: center;
		}

		.backdrop {
			display: block;
			position: fixed;
			z-index: 40;
			inset: 0;
			border: 0;
			background: rgb(0 0 0 / 0.35);
		}
	}

	@media (pointer: coarse) {
		.menu button {
			min-height: 2.75rem;
		}
	}

	/* a narrow empty field: the add button is the whole line */
	@container media-line (max-width: 26rem) {
		.line:has(.none) {
			min-height: 0;
			padding: 0;
			border: 0;
		}

		.line:has(.none) .none {
			display: none;
		}

		.line:has(.none) .menu-wrap {
			flex: 1;
			margin: 0;
		}

		.line:has(.none) .menu-wrap > .button {
			width: 100%;
		}
	}

	/* after the rules above, so it wins */
	@media (scripting: enabled) {
		.js-only {
			display: flex;
		}

		.path:not(.typing),
		.no-js-player {
			display: none;
		}

		.upload-box {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}
</style>
