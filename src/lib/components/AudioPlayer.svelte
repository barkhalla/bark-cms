<script lang="ts" module>
	/** Feature 035: one clip plays at a time, in every field of the page */
	let playing: HTMLAudioElement | null = null;
	/** peaks by address; null when the file can't be read (a bucket that doesn't allow it, say) */
	const peaks = new Map<string, Promise<number[] | null>>();
	const BARS = 160;
	const TOO_BIG = 15 * 1024 * 1024;

	function peaksOf(src: string): Promise<number[] | null> {
		let job = peaks.get(src);
		if (!job) {
			job = (async () => {
				const res = await fetch(src);
				if (!res.ok || Number(res.headers.get('content-length') ?? 0) > TOO_BIG) return null;
				const audio = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await res.arrayBuffer());
				const data = audio.getChannelData(0);
				const size = Math.max(1, Math.floor(data.length / BARS));
				const out: number[] = [];
				for (let i = 0; i < BARS; i++) {
					let max = 0;
					for (let j = i * size; j < (i + 1) * size && j < data.length; j++) max = Math.max(max, Math.abs(data[j]));
					out.push(max);
				}
				const top = Math.max(...out, 0.0001);
				return out.map((v) => v / top);
			})().catch(() => null);
			peaks.set(src, job);
		}
		return job;
	}

	export const clock = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '');
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { ui } from '#lib/ui/context.ts';

	const { t } = ui();

	let { src, name }: { src: string; name: string } = $props();

	let audio: HTMLAudioElement | undefined = $state();
	let canvas: HTMLCanvasElement | undefined = $state();
	let duration = $state(NaN);
	let time = $state(0);
	let paused = $state(true);
	let bars = $state<number[] | null>(null);

	const label = $derived(paused && time === 0 ? `${name}${Number.isFinite(duration) ? ` · ${clock(duration)}` : ''}` : `${clock(time)} / ${clock(duration)}`);

	function toggle() {
		if (!audio) return;
		if (audio.paused) {
			if (playing && playing !== audio) playing.pause();
			playing = audio;
			void audio.play();
		} else audio.pause();
	}

	function seekTo(fraction: number) {
		if (!audio || !Number.isFinite(duration)) return;
		audio.currentTime = Math.min(Math.max(fraction, 0), 1) * duration;
		time = audio.currentTime;
	}

	function key(e: KeyboardEvent) {
		if (!audio || !Number.isFinite(duration)) return;
		const step = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key];
		if (e.key === 'Home') seekTo(0);
		else if (e.key === 'End') seekTo(1);
		else if (step) seekTo((audio.currentTime + step) / duration);
		else return;
		e.preventDefault();
	}

	function draw() {
		if (!canvas) return;
		const ratio = devicePixelRatio || 1;
		const w = canvas.clientWidth;
		const h = canvas.clientHeight;
		if (!w || !h) return;
		canvas.width = Math.round(w * ratio);
		canvas.height = Math.round(h * ratio);
		const g = canvas.getContext('2d');
		if (!g) return;
		g.scale(ratio, ratio);
		g.clearRect(0, 0, w, h);
		g.fillStyle = getComputedStyle(canvas).color;
		const done = Number.isFinite(duration) && duration > 0 ? time / duration : 0;
		if (!bars) {
			// a plain line while the file is read, or when it can't be
			g.globalAlpha = 0.3;
			g.fillRect(0, h / 2 - 1, w, 2);
			g.globalAlpha = 1;
			g.fillRect(0, h / 2 - 1, w * done, 2);
			return;
		}
		const count = Math.max(8, Math.floor(w / 4));
		const gap = w / count;
		for (let i = 0; i < count; i++) {
			const v = bars[Math.floor((i / count) * bars.length)] ?? 0;
			const bh = Math.max(2, v * h);
			g.globalAlpha = i / count < done ? 1 : 0.3;
			g.fillRect(i * gap, (h - bh) / 2, Math.max(1.5, gap - 2), bh);
		}
		g.globalAlpha = 1;
	}

	$effect(() => {
		void [bars, time, duration];
		draw();
	});

	onMount(() => {
		const resize = new ResizeObserver(draw);
		if (canvas) resize.observe(canvas);
		// read the file only once the field is on screen
		const seen = new IntersectionObserver((entries) => {
			if (!entries.some((e) => e.isIntersecting)) return;
			seen.disconnect();
			void peaksOf(src).then((p) => (bars = p));
		});
		if (canvas) seen.observe(canvas);
		return () => {
			resize.disconnect();
			seen.disconnect();
			if (playing === audio) playing = null;
		};
	});
</script>

<div class="player" data-audio-player>
	<audio
		bind:this={audio}
		{src}
		preload="metadata"
		onloadedmetadata={() => (duration = audio?.duration ?? NaN)}
		ontimeupdate={() => (time = audio?.currentTime ?? 0)}
		onplay={() => (paused = false)}
		onpause={() => (paused = true)}
		onended={() => ((paused = true), (time = 0))}
	></audio>
	<button type="button" class="play" onclick={toggle} aria-label={paused ? t('field.audio.play', { name }) : t('field.audio.pause', { name })}>
		{#if paused}
			<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3.5 1.8v10.4L12 7z" fill="currentColor" /></svg>
		{:else}
			<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 2h3v10H3zM8 2h3v10H8z" fill="currentColor" /></svg>
		{/if}
	</button>
	<canvas
		bind:this={canvas}
		class="wave"
		role="slider"
		tabindex="0"
		aria-label={t('field.audio.position', { name })}
		aria-valuemin={0}
		aria-valuemax={Math.round(Number.isFinite(duration) ? duration : 0)}
		aria-valuenow={Math.round(time)}
		aria-valuetext={clock(time)}
		onclick={(e) => seekTo(e.offsetX / (e.currentTarget as HTMLCanvasElement).clientWidth)}
		onkeydown={key}
	></canvas>
	<span class="time" data-audio-label>{label}</span>
</div>

<style>
	/* its parts sit in the field's line (MediaField), so they can wrap with "Replace…" */
	.player {
		display: contents;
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

	.wave {
		flex: 1 1 6rem;
		min-width: 4rem;
		height: 1.6rem;
		color: var(--ink);
		cursor: pointer;
	}

	.time {
		flex: none;
		max-width: 14rem;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-family: var(--font-mono, ui-monospace, Menlo, monospace);
		font-size: 0.75rem;
		font-variant-numeric: tabular-nums;
	}

	/* narrow: the play button and the waveform on one line, the name and "Replace…" on the next */
	@container media-line (max-width: 30rem) {
		.wave {
			flex-basis: calc(100% - 3.75rem);
		}

		.time {
			margin-right: auto;
		}
	}

	/* touch: a finger-sized button */
	@media (pointer: coarse) {
		.play {
			width: 2.75rem;
			height: 2.75rem;
		}
	}
</style>
