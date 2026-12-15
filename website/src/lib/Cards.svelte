<script lang="ts">
	// The six feature cards of the Soft half, each with a small drawing of the
	// part of Bark it describes. On phones they become a row you swipe.
	import { onMount } from 'svelte';

	let row = $state<HTMLElement>();
	let current = $state(1);
	let ready = $state(false);
	onMount(() => (ready = true));

	const step = () => {
		const card = row!.firstElementChild as HTMLElement;
		return card.offsetWidth + 16;
	};

	function onscroll() {
		current = Math.min(6, Math.round(row!.scrollLeft / step()) + 1);
	}

	// For everyone who can't swipe: buttons and dots move the row too.
	function go(n: number) {
		const to = Math.max(1, Math.min(6, n));
		const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
		row!.scrollTo({ left: (to - 1) * step(), behavior: smooth ? 'smooth' : 'auto' });
		current = to;
	}

	const wave = Array.from({ length: 22 }, (_, i) => 6 + Math.round(Math.abs(Math.sin(i * 1.7) * 18 + Math.cos(i * 0.6) * 6)));
</script>

<div class="cards" bind:this={row} {onscroll}>
	<article>
		<div class="art fields" aria-hidden="true">
			<small>Kind</small>
			<span class="input">Tour <svg width="10" height="6" viewBox="0 0 10 6"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.4" /></svg></span>
			<small>Related</small>
			<span class="input">Summer festivals <span>→</span></span>
			<span class="toggle-row">Draft <i class="toggle"></i></span>
		</div>
		<h3>Every field a site needs</h3>
		<p>
			Text, numbers, dates, yes/no, colors, choices (with lists shared across collections), references to other
			entries, groups and repeating items.
		</p>
	</article>

	<article>
		<div class="art" aria-hidden="true">
			<div class="md">
				<div class="tools"><b>B</b><i>I</i><span>H2</span><span>H3</span><span>❞</span><span>≡</span></div>
				<p class="lora"><b>The set is the new record</b> from start to finish, then <u>three old songs</u> people keep asking for.</p>
			</div>
		</div>
		<h3>Markdown as formatted text</h3>
		<p>Long texts are edited with bold, links, headings and lists. Saving an unchanged text gives back the same bytes.</p>
	</article>

	<article>
		<div class="art" aria-hidden="true">
			<div class="audio">
				<div class="player">
					<span class="play"><svg width="12" height="14" viewBox="0 0 10 12"><path d="M0 0l10 6-10 6z" fill="#fff" /></svg></span>
					<span class="wave">{#each wave as h, i}<i style="height:{h}px" class:played={i < 9}></i>{/each}</span>
				</div>
				<div class="file"><span>slow-water.mp3 · 3:41</span><u class="lora">Replace…</u></div>
			</div>
		</div>
		<h3>Images and audio</h3>
		<p>
			Upload, choose from Media, or drop a file on the field. Audio gets a player with its waveform; big files can go
			to an S3 or R2 bucket.
		</p>
	</article>

	<article>
		<div class="art sections" aria-hidden="true">
			{#each [['Header', true], ['Hero', false], ['Text and picture', false], ['Grid of journal posts', false], ['Footer', true]] as [name, pinned]}
				<span class="section"><i></i>{name}{#if pinned}<em>pinned</em>{/if}</span>
			{/each}
		</div>
		<h3>Pages built from sections</h3>
		<p>A home page is a list of sections, each drawn by its kind, between a pinned header and footer.</p>
	</article>

	<article>
		<div class="art langs" aria-hidden="true">
			<div><small>English</small><span class="input lora">Autumn tour</span><span class="lines"><i></i><i></i><i></i></span></div>
			<div dir="rtl" lang="ar"><small>العربية</small><span class="input">جولة الخريف</span><span class="lines"><i></i><i></i><i></i></span></div>
		</div>
		<h3>More than one language</h3>
		<p>Pages hold their text in several languages, side by side. Arabic, Hebrew and Persian are typed right to left.</p>
	</article>

	<article>
		<div class="art team" aria-hidden="true">
			<span class="faces"><i style="background:#5a6b86">M</i><i style="background:#8a5a64">L</i></span>
			<strong>Lena is also editing this entry.</strong>
			<span>Whoever saves second will be asked to reload first.</span>
		</div>
		<h3>Made for teams</h3>
		<p>Bark shows who else is editing an entry, and a save that would overwrite someone else’s says who saved in between.</p>
	</article>
</div>
<div class="count">
	<span class="dots">
		{#each [1, 2, 3, 4, 5, 6] as n}
			{#if ready}
				<button type="button" class:on={n === current} aria-label="Card {n} of 6" aria-current={n === current ? 'true' : undefined} onclick={() => go(n)}></button>
			{:else}
				<i class:on={n === current}></i>
			{/if}
		{/each}
	</span>
	<span class="pager">
		{#if ready}
			<button type="button" class="arrow" aria-label="Previous card" disabled={current === 1} onclick={() => go(current - 1)}>
				<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.6" /></svg>
			</button>
		{/if}
		<span aria-live="polite">{current} / 6</span>
		{#if ready}
			<button type="button" class="arrow" aria-label="Next card" disabled={current === 6} onclick={() => go(current + 1)}>
				<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.6" /></svg>
			</button>
		{/if}
	</span>
</div>

<style>
	.cards {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 32px;
		margin-top: 50px;
	}
	article {
		background: #fff;
		border: 1px solid #e3dfd8;
		border-radius: 16px;
		padding: 16px 16px 28px;
	}
	h3 {
		font-family: Inter, sans-serif;
		font-weight: 600;
		font-size: 20px;
		margin: 22px 12px 10px;
	}
	article > p {
		font-size: 15px;
		line-height: 23px;
		color: #4a4640;
		margin: 0 12px;
	}
	.lora {
		font-family: Lora, serif;
	}
	.art {
		height: 200px;
		background: #f7f6f3;
		border-radius: 10px;
		padding: 20px 24px;
		font-size: 14px;
		display: flex;
		flex-direction: column;
		justify-content: center;
		overflow: hidden;
	}
	small {
		font-size: 10.5px;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: #8a857c;
		margin-bottom: 4px;
	}
	.input {
		display: flex;
		align-items: center;
		justify-content: space-between;
		background: #fff;
		border: 1px solid #e0ddd7;
		border-radius: 8px;
		height: 36px;
		padding: 0 12px;
		font-family: Lora, serif;
		font-size: 15px;
		margin-bottom: 10px;
	}
	.toggle-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.toggle {
		width: 40px;
		height: 22px;
		border-radius: 11px;
		background: var(--sink);
		position: relative;
	}
	.toggle::after {
		content: '';
		position: absolute;
		right: 3px;
		top: 3px;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: #fff;
	}
	.md {
		background: #fff;
		border: 1px solid #e0ddd7;
		border-radius: 8px;
	}
	.tools {
		display: flex;
		gap: 16px;
		padding: 8px 12px;
		border-bottom: 1px solid #e0ddd7;
		font-size: 13px;
		font-weight: 600;
	}
	.md p {
		padding: 10px 12px 14px;
		margin: 0;
		font-size: 14px;
		line-height: 22px;
	}
	.audio {
		background: #fff;
		border: 1px solid #e0ddd7;
		border-radius: 8px;
		padding: 14px;
	}
	.player {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.play {
		width: 40px;
		height: 40px;
		border-radius: 50%;
		background: var(--sink);
		display: grid;
		place-items: center;
		padding-left: 3px;
		flex: none;
	}
	.wave {
		display: flex;
		align-items: center;
		gap: 3px;
	}
	.wave i {
		width: 3px;
		border-radius: 2px;
		background: #cfcac2;
	}
	.wave i.played {
		background: var(--sink);
	}
	.file {
		display: flex;
		justify-content: space-between;
		margin-top: 12px;
		font-size: 12.5px;
		color: #77736c;
	}
	.file u {
		color: var(--sink);
	}
	.sections {
		gap: 6px;
	}
	.section {
		display: flex;
		align-items: center;
		gap: 12px;
		background: #fff;
		border: 1px solid #e0ddd7;
		border-radius: 6px;
		height: 28px;
		padding: 0 10px;
		font-size: 13px;
	}
	.section i {
		width: 22px;
		height: 12px;
		border: 1px solid #bdb8af;
		border-radius: 2px;
		flex: none;
	}
	.section em {
		margin-left: auto;
		font-style: normal;
		font-size: 12px;
		color: #8a857c;
	}
	.langs {
		flex-direction: row;
		gap: 12px;
		align-items: center;
	}
	.langs > div {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
	}
	.langs .input {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		display: block;
		line-height: 34px;
	}
	.langs small {
		text-transform: none;
		letter-spacing: 0;
		font-size: 12px;
		/* Same height in both scripts, so the two fields line up. */
		height: 16px;
		line-height: 16px;
		overflow: hidden;
	}
	.lines {
		display: flex;
		flex-direction: column;
		gap: 8px;
		background: #fff;
		border: 1px solid #e0ddd7;
		border-radius: 8px;
		padding: 12px;
	}
	.lines i {
		height: 4px;
		border-radius: 2px;
		background: #e3e0da;
	}
	.lines i:last-child {
		width: 60%;
	}
	.team {
		gap: 8px;
		font-size: 14px;
		color: #4a4640;
	}
	.team strong {
		font-weight: 500;
		color: var(--sink);
	}
	.faces {
		display: flex;
		margin-bottom: 6px;
	}
	.faces i {
		width: 30px;
		height: 30px;
		border-radius: 50%;
		border: 2px solid #f7f6f3;
		color: #fff;
		font-style: normal;
		font-size: 12px;
		display: grid;
		place-items: center;
	}
	.faces i + i {
		margin-left: -8px;
	}
	.count {
		display: none;
	}
	@media (max-width: 1100px) {
		.cards {
			grid-template-columns: 1fr 1fr;
			gap: 24px;
		}
	}
	@media (max-width: 599px) {
		.cards {
			display: flex;
			gap: 16px;
			overflow-x: auto;
			scroll-snap-type: x mandatory;
			margin: 32px -20px 0;
			padding: 0 20px 4px;
			scroll-padding: 0 20px;
			scrollbar-width: none;
		}
		article {
			flex: 0 0 82%;
			scroll-snap-align: start;
		}
		.count {
			display: flex;
			justify-content: space-between;
			align-items: center;
			margin-top: 16px;
			font-size: 13px;
			color: #77736c;
		}
		.dots {
			display: flex;
			gap: 5px;
		}
		.dots {
			gap: 0;
		}
		/* Each dot sits in a 24 px target. */
		.dots i,
		.dots button {
			display: grid;
			place-items: center;
			height: 24px;
			min-width: 12px;
			padding: 0;
			border: 0;
			background: none;
			cursor: pointer;
		}
		.dots i::before,
		.dots button::before {
			content: '';
			width: 6px;
			height: 6px;
			border-radius: 3px;
			background: #cfcac2;
			transition: width 0.2s;
		}
		.dots .on::before {
			width: 18px;
			background: var(--sink);
		}
		.dots .on {
			min-width: 24px;
		}
		.pager {
			display: flex;
			align-items: center;
			gap: 6px;
		}
		.arrow {
			width: 40px;
			height: 40px;
			display: grid;
			place-items: center;
			border: 1px solid #dcd8d0;
			border-radius: 50%;
			background: #fff;
			color: var(--sink);
			cursor: pointer;
		}
		.arrow:disabled {
			opacity: 0.35;
			cursor: default;
		}
		.art {
			padding: 16px;
		}
		.langs {
			gap: 8px;
		}
		.langs .input {
			font-size: 13px;
			padding: 0 8px;
		}
	}
</style>
