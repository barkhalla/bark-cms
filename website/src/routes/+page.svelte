<script lang="ts">
	import { onMount } from 'svelte';
	import Cards from '#lib/Cards.svelte';
	import Starters from '#lib/Starters.svelte';
	import CopyCommand from '#lib/CopyCommand.svelte';
	import Switch from '#lib/Switch.svelte';
	import { formatReleaseDate, latestRelease, newerOf, REPO_URL, RELEASES_URL, type Release } from '#lib/release.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const SITE = 'https://bark.barkhallastudios.com';
	const HERO_TEXT = 'A 12-second loop recorded on the demo: open a journal entry, change the summary, Save. Saving… then Saved.';
	const DEMO = 'https://bark-cms-vercel.vercel.app/admin/auth/demo';
	const TITLE = 'Bark · the CMS that writes to your Git repository';
	const DESCRIPTION =
		'Bark is an open-source CMS for sites whose content lives in Git. Editors fill in forms; Bark saves every change as Markdown and JSON files in your repository, and runs on your own site.';
	const DOCS = `${REPO_URL}#readme`;
	const CACHE = 'bark-latest-release';

	// Built with the latest release; the browser may find a newer one (spec 048).
	// svelte-ignore state_referenced_locally
	let release = $state<Release>(data.release);
	let ready = $state(false);
	let playing = $state(false);
	let heroDesk = $state<HTMLVideoElement>();
	let heroPhone = $state<HTMLVideoElement>();
	let softness = $state(0);
	// Phones get their own recording, made at 390 × 844; only the one shown loads.
	let onPhone = $state(false);
	const hero = $derived(onPhone ? heroPhone : heroDesk);

	onMount(() => {
		const narrow = matchMedia('(max-width: 599px)');
		const shown = () => (narrow.matches ? heroPhone : heroDesk);
		onPhone = narrow.matches;
		ready = true;
		if (!matchMedia('(prefers-reduced-motion: reduce)').matches) shown()?.play().catch(() => {});
		// Turning a tablet or resizing a window: carry on in the other video.
		const pick = () => {
			const was = hero && !hero.paused;
			hero?.pause();
			onPhone = narrow.matches;
			if (was) shown()?.play().catch(() => {});
		};
		narrow.addEventListener('change', pick);
		refreshRelease();
		return () => narrow.removeEventListener('change', pick);
	});

	async function refreshRelease() {
		let heard: Release | null = null;
		try {
			const cached = JSON.parse(sessionStorage.getItem(CACHE) ?? 'null');
			if (cached && Date.now() - cached.at < 3_600_000) heard = cached.release;
		} catch {
			// No storage: ask GitHub.
		}
		if (!heard) {
			const answer = await latestRelease(fetch, release.version);
			if (!answer.date) return; // GitHub didn't answer: keep the built label.
			heard = answer;
			try {
				sessionStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), release: heard }));
			} catch {
				// Private mode: fine, ask again next time.
			}
		}
		if (heard.version !== release.version && newerOf(release.version, heard.version) === heard.version) release = heard;
	}

	function toggleHero() {
		if (!hero) return;
		if (hero.paused) hero.play();
		else hero.pause();
	}

	const mix = (a: number, b: number, t: number) => Math.round(a + (b - a) * t);
	const switchBg = $derived(`rgb(${mix(255, 244, softness)},${mix(255, 242, softness)},${mix(255, 238, softness)})`);
	const releaseDate = $derived(formatReleaseDate(release.date));
</script>

<svelte:head>
	<title>{TITLE}</title>
	<meta name="description" content={DESCRIPTION} />
	<link rel="canonical" href="{SITE}/" />
	<meta property="og:type" content="website" />
	<meta property="og:url" content="{SITE}/" />
	<meta property="og:title" content={TITLE} />
	<meta property="og:description" content={DESCRIPTION} />
	<meta property="og:image" content="{SITE}/og.png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content="Edit the site. Bark writes the commit. Beside it, Bark's journal list in the Classic theme." />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="theme-color" content="#ffffff" />
	<link rel="preload" as="image" href="/media/hero-poster.webp" />
</svelte:head>

<a class="skip" href="#main">Skip to the content</a>

<header class="top">
	<a class="logo" href="/" aria-label="Bark, home">
		<svg width="30" height="27" viewBox="6 10 49 44.64" aria-hidden="true"
			><path d="M16 10c9 0 13 7 13 16 0 12-6 24-13 28-4 2-6-1-5-5 2-7 3-13 1-20-2-6-6-8-6-12 0-4 4-7 10-7z" /><path
				d="M42 10c9 0 13 7 13 16 0 12-6 24-13 28-4 2-6-1-5-5 2-7 3-13 1-20-2-6-6-8-6-12 0-4 4-7 10-7z"
			/></svg
		>bark
	</a>
	<nav class="links" aria-label="Main">
		<a href="#features">Features</a>
		<a href={DOCS}>Docs</a>
		<a href={DEMO}>Demo</a>
	</nav>
	<a class="github" href={REPO_URL} aria-label="Bark on GitHub">
		<svg width="22" height="22" viewBox="0 0 16 16" aria-hidden="true"
			><path
				d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
			/></svg
		>
	</a>
	<a class="chip" href={release.url} aria-label="Latest release: {release.version}">
		<i aria-hidden="true"></i><span data-version>{release.version}</span><em>latest</em>
	</a>
	<a class="btn" href={DEMO}>Try the demo</a>
	<details class="menu">
		<summary aria-label="Menu"><span aria-hidden="true"></span></summary>
		<nav aria-label="Main">
			<a href="#features">Features</a>
			<a href={DOCS}>Docs</a>
			<a href={RELEASES_URL}>Releases</a>
			<a href={DEMO}>Try the demo</a>
		</nav>
	</details>
</header>

<main id="main">
	<section class="hero wrap">
		<p class="eyebrow">Open source · MIT · for sites whose content lives in Git</p>
		<h1>Edit the site.<br />Bark writes the commit.</h1>
		<p class="lead">
			Editors fill in forms. Bark saves every change as Markdown and JSON files in your repository, and your site rebuilds from it. No
			database, no separate dashboard: the CMS runs on your own site.
		</p>
		<div class="ctas">
			<a class="b" href={DEMO}>Try the demo&nbsp; →</a>
			<CopyCommand version={release.version} />
		</div>
		<p class="note">
			In your site’s folder: it writes bark.config.yml from your content, adds Bark to the build and creates the GitHub
			sign-in. The demo needs no account.
		</p>
	</section>

	<div class="hero-shot wrap">
		{#each [{ phone: false }, { phone: true }] as v}
			<div class="frame" class:desk={!v.phone} class:phone={v.phone}>
				{#if v.phone}
					<!-- svelte-ignore a11y_media_has_caption -->
					<video
						bind:this={heroPhone}
						src="/media/hero-phone.mp4"
						poster="/media/hero-phone-poster.webp"
						width="780"
						height="1688"
						muted
						loop
						playsinline
						preload="none"
						controls={!ready}
						onplay={() => (playing = true)}
						onpause={() => (playing = false)}
						title={HERO_TEXT}
						aria-label={HERO_TEXT}
					></video>
				{:else}
					<!-- svelte-ignore a11y_media_has_caption -->
					<video
						bind:this={heroDesk}
						src="/media/hero.mp4"
						poster="/media/hero-poster.webp"
						width="1920"
						height="1200"
						muted
						loop
						playsinline
						preload="none"
						controls={!ready}
						onplay={() => (playing = true)}
						onpause={() => (playing = false)}
						title={HERO_TEXT}
						aria-label={HERO_TEXT}
					></video>
				{/if}
				{#if ready}
					<button type="button" class="badge" onclick={toggleHero}>
						{#if playing}
							<svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true"><path d="M1 0h3v12H1zM6 0h3v12H6z" fill="currentColor" /></svg>
							Pause
						{:else}
							<svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0l10 6-10 6z" fill="currentColor" /></svg>
							Play · 12 s loop
						{/if}
					</button>
				{/if}
			</div>
		{/each}
	</div>

	<section class="facts wrap" aria-label="How Bark works">
		<div>
			<span class="n">01</span>
			<h2>No database</h2>
			<p>
				Collections are declared in bark.config.yml. Entries are Markdown files with frontmatter, and fields Bark
				doesn’t know about survive every save.
			</p>
		</div>
		<div>
			<span class="n">02</span>
			<h2>It lives on your site</h2>
			<p>bark build adds the CMS to your site’s build, at /admin or any path you choose, on Netlify, Vercel, AWS Amplify or your own Node server.</p>
		</div>
		<div>
			<span class="n">03</span>
			<h2>GitHub decides who edits</h2>
			<p>
				Write access on the repo makes someone an editor; Maintain or Admin makes them an admin. Bark keeps no user list
				of its own.
			</p>
		</div>
	</section>

	<section class="files wrap">
		<h2 class="big">Your files, your repo</h2>
		<p class="sub">
			Press Save and Bark writes one Markdown file and one commit. Here is one entry of the demo’s journal, from form to
			commit.
		</p>
		<div class="steps">
			<div class="step form" aria-hidden="true">
				<span class="label">1 · You fill in the form</span>
				<span class="f"><small>Title</small>Autumn tour: six nights, five countries</span>
				<span class="f"><small>Date</small>02.10.2026</span>
				<span class="f"><small>Kind</small>Tour</span>
				<span class="save">Save</span>
			</div>
			<span class="arrow" aria-hidden="true">→</span>
			<div class="step file">
				<span class="label">2 · Bark writes the file</span>
				<u>src/content/journal/autumn-tour.md</u>
				<pre>---
title: "Autumn tour: six nights,
  five countries"
date: 2026-10-02
kind: Tour
cover: /media/journal/autumn-tour.webp
summary: From Porto to Gdańsk in a
  borrowed van, with the new songs…
---
We leave on 14 October and come
home on the 30th. Six shows, five
countries, one van…</pre>
			</div>
			<span class="arrow" aria-hidden="true">→</span>
			<div class="step commit">
				<span class="label">3 · and one commit</span>
				<code>Update src/content/journal/autumn-tour.md</code>
				<em>1 file changed</em>
				<p>Your host sees the push and rebuilds the site. Tick one box in Settings, and open pages reload once that deploy is live.</p>
			</div>
		</div>
		<p class="note">Fields Bark doesn’t know about stay as they were. Saving an unchanged text gives back the same bytes.</p>
	</section>

	<section class="switch" style="background:{switchBg}">
		<div class="wrap">
			<h2 class="big">Two looks. One switch.</h2>
			<p class="sub">
				Classic is black on white, sharp lines, Lora throughout. Soft is warm greys and rounded fields. On big screens
				Panes puts collections, entries and the editor side by side. Admins switch in Settings.
			</p>
			<Switch
				classic="/media/classic-entry.webp"
				soft="/media/soft-entry.webp"
				clip="/media/switch.mp4"
				onprogress={(p: number) => (softness = p)}
			/>
		</div>
	</section>

	<div class="soft-part">
		<section class="wrap" id="features">
			<h2 class="big">Fields for real sites</h2>
			<p class="sub">Declared in bark.config.yml, or added by an admin in Settings. Comments in the YAML survive.</p>
			<Cards />
		</section>

		<section class="phones wrap">
			<div class="text">
				<h2>Works on a phone,<br />and without JavaScript</h2>
				<p class="sub">
					Every form is a plain HTML form; JavaScript only adds comfort. On phones and tablets Bark folds the menu away
					and keeps the same fields, so an editor can fix a typo from the tour van.
				</p>
				<p class="small">Light and dark follow the computer.</p>
			</div>
			<div class="pair">
				<img src="/media/phone-list.webp" width="390" height="844" alt="Bark on a phone: the journal's entries, newest first." loading="lazy" />
				<img src="/media/phone-entry.webp" width="390" height="844" alt="Bark on a phone: an entry open for editing." loading="lazy" />
			</div>
		</section>

		<section class="hosts wrap">
			<h2 class="kicker">Runs where your site runs</h2>
			<ul>
				<li>Netlify</li>
				<li>Vercel</li>
				<li>AWS Amplify</li>
				<li>Your own Node server</li>
			</ul>
			<p>bark build adds the CMS to your site’s build. It answers only its own path, so the rest of the domain stays your site.</p>
		</section>

		<section class="starters wrap" id="start" aria-labelledby="start-title">
			<Starters />
		</section>

		<section class="call wrap">
			<div class="dark">
				<div>
					<h2>Try Bark on a real site.</h2>
					<p>The demo opens the editor on a band’s journal. Change anything: only you see it.</p>
					<div class="buttons">
						<a class="light" href={DEMO}>Try the demo&nbsp; →</a>
						<a class="ghost" href="#start">Start a new site&nbsp; ↑</a>
					</div>
				</div>
				<a class="release" href={release.url}>
					<span class="kicker">Latest release</span>
					<span class="v" data-version>{release.version}</span>
					{#if releaseDate}<span class="d">{releaseDate}</span>{/if}
					<span class="new">What’s new&nbsp; →</span>
				</a>
			</div>
		</section>

		<footer class="wrap">
			<div class="row">
				<span class="logo small-logo">
					<svg width="22" height="20" viewBox="6 10 49 44.64" aria-hidden="true"
						><path d="M16 10c9 0 13 7 13 16 0 12-6 24-13 28-4 2-6-1-5-5 2-7 3-13 1-20-2-6-6-8-6-12 0-4 4-7 10-7z" /><path
							d="M42 10c9 0 13 7 13 16 0 12-6 24-13 28-4 2-6-1-5-5 2-7 3-13 1-20-2-6-6-8-6-12 0-4 4-7 10-7z"
						/></svg
					>bark
				</span>
				<nav aria-label="More">
					<a href={REPO_URL}>GitHub</a>
					<a href={DOCS}>Docs</a>
					<a href={RELEASES_URL}>Releases</a>
					<a href="{REPO_URL}/discussions">Discussions</a>
					<a href="{REPO_URL}/blob/main/LICENSE">MIT License</a>
				</nav>
				<span class="by">Made by Barkhalla Studios</span>
			</div>
			<p class="ver">Bark <span data-version>{release.version}</span></p>
		</footer>
	</div>
</main>

<style>
	.wrap {
		max-width: calc(1280px + 2 * var(--pad));
		margin-inline: auto;
		padding-inline: var(--pad);
	}
	.skip {
		position: absolute;
		left: 16px;
		top: -60px;
		background: var(--ink);
		color: #fff;
		padding: 10px 14px;
		z-index: 10;
	}
	.skip:focus {
		top: 12px;
	}

	/* Header */
	.top {
		height: 74px;
		border-bottom: 1px solid var(--ink);
		display: flex;
		align-items: center;
		gap: 36px;
		padding: 0 var(--pad);
		font-size: 17px;
		background: #fff;
		position: relative;
		z-index: 2;
	}
	.top a {
		text-decoration: none;
	}
	.logo {
		font-style: italic;
		font-weight: 600;
		font-size: 29px;
		display: flex;
		align-items: center;
		gap: 6px;
		margin-right: auto;
	}
	.links {
		display: flex;
		gap: 36px;
	}
	.links a:hover,
	footer a:hover {
		text-decoration: underline;
		text-underline-offset: 4px;
	}
	.github {
		display: flex;
	}
	.chip {
		border: 1px solid var(--ink);
		padding: 6px 14px;
		font: 14px 'JetBrains Mono', monospace;
		display: flex;
		gap: 10px;
		align-items: center;
		white-space: nowrap;
	}
	.chip i {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: #1f8a4c;
	}
	.chip em {
		font: italic 13px Lora, serif;
		color: var(--mute);
	}
	.btn {
		background: var(--ink);
		color: #fff;
		padding: 9px 16px;
	}
	.menu {
		display: none;
		position: relative;
	}
	.menu summary {
		list-style: none;
		width: 40px;
		height: 40px;
		display: grid;
		place-items: center;
		cursor: pointer;
	}
	.menu summary::-webkit-details-marker {
		display: none;
	}
	.menu summary span,
	.menu summary span::before,
	.menu summary span::after {
		display: block;
		width: 20px;
		height: 1.5px;
		background: var(--ink);
		position: relative;
	}
	.menu summary span::before,
	.menu summary span::after {
		content: '';
		position: absolute;
		top: -6px;
	}
	.menu summary span::after {
		top: 6px;
	}
	.menu nav {
		position: absolute;
		right: 0;
		top: 52px;
		background: #fff;
		border: 1px solid var(--ink);
		box-shadow: 6px 6px 0 var(--ink);
		display: flex;
		flex-direction: column;
		min-width: 200px;
	}
	.menu nav a {
		padding: 14px 18px;
		border-bottom: 1px solid #e6e6e6;
	}
	.menu nav a:last-child {
		border: 0;
		background: var(--ink);
		color: #fff;
	}

	/* Hero */
	.eyebrow {
		font-size: 14px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--mute);
		margin-top: 66px;
	}
	h1 {
		font-size: 92px;
		line-height: 98px;
		font-weight: 700;
		letter-spacing: -0.015em;
		margin-top: 20px;
	}
	.lead {
		font-size: 22px;
		line-height: 34px;
		color: #333;
		max-width: 720px;
		margin-top: 30px;
	}
	.ctas {
		display: flex;
		gap: 20px;
		margin-top: 36px;
		flex-wrap: wrap;
	}
	.ctas .b {
		background: var(--ink);
		color: #fff;
		height: 56px;
		padding: 0 30px;
		display: flex;
		align-items: center;
		font-size: 18px;
		text-decoration: none;
	}
	.note {
		font-style: italic;
		font-size: 15px;
		line-height: 23px;
		color: var(--mute);
		margin-top: 16px;
		max-width: 720px;
	}
	.hero-shot {
		margin-top: 70px;
	}
	.frame {
		position: relative;
		border: 1px solid var(--ink);
		box-shadow: 12px 12px 0 var(--ink);
		background: #fff;
		line-height: 0;
	}
	.frame video {
		width: 100%;
		height: auto;
		display: block;
	}
	.frame.phone {
		display: none;
	}
	.badge {
		position: absolute;
		right: 16px;
		bottom: 16px;
		line-height: 1;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.18);
		display: flex;
		align-items: center;
		gap: 8px;
		background: var(--ink);
		color: #fff;
		border: 0;
		border-radius: 16px;
		height: 32px;
		padding: 0 16px 0 14px;
		font: 600 13px Inter, sans-serif;
		cursor: pointer;
	}

	/* Facts */
	.facts {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 48px;
		margin-top: 120px;
	}
	.facts > div {
		border-top: 1px solid var(--ink);
		padding-top: 20px;
		display: grid;
		grid-template-columns: 36px 1fr;
		column-gap: 12px;
		align-content: start;
	}
	.n {
		font: 14px 'JetBrains Mono', monospace;
		color: var(--mute);
		padding-top: 12px;
	}
	.facts h2 {
		font-size: 30px;
		line-height: 40px;
		font-weight: 700;
	}
	.facts p {
		grid-column: 2;
		font-size: 18px;
		line-height: 28px;
		color: #333;
		margin-top: 12px;
	}

	/* Sections */
	.big {
		font-size: 56px;
		line-height: 62px;
		font-weight: 700;
	}
	.sub {
		font-size: 20px;
		line-height: 31px;
		color: #333;
		max-width: 700px;
		margin-top: 18px;
	}
	.files {
		margin-top: 180px;
	}
	.steps {
		display: grid;
		grid-template-columns: 1fr 60px 1.2fr 60px 1fr;
		align-items: stretch;
		margin-top: 60px;
	}
	.arrow {
		align-self: center;
		text-align: center;
		font-size: 22px;
	}
	.step {
		border: 1px solid var(--ink);
		padding: 24px;
		display: flex;
		flex-direction: column;
		background: #fff;
		min-width: 0;
	}
	.label {
		font: 13px 'JetBrains Mono', monospace;
		color: var(--mute);
		margin-bottom: 20px;
	}
	.f {
		display: flex;
		flex-direction: column;
		font-size: 17px;
		border-bottom: 1px solid var(--ink);
		padding-bottom: 10px;
		margin-bottom: 18px;
	}
	.f small {
		font-size: 11px;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--mute);
		margin-bottom: 6px;
	}
	.save {
		background: var(--ink);
		color: #fff;
		text-align: center;
		padding: 14px;
		margin-top: auto;
		font-size: 18px;
	}
	.file {
		background: #f5f5f3;
	}
	.file u {
		font: 13px 'JetBrains Mono', monospace;
	}
	pre {
		font: 14px/24px 'JetBrains Mono', monospace;
		margin: 14px 0 0;
		white-space: pre-wrap;
	}
	.commit code {
		font: 14px/22px 'JetBrains Mono', monospace;
	}
	.commit em {
		font-size: 15px;
		color: var(--mute);
		margin-top: 12px;
		padding-bottom: 20px;
		border-bottom: 1px solid var(--ink);
	}
	.commit p {
		font-size: 16px;
		line-height: 25px;
		margin-top: 20px;
	}

	/* Switch */
	.switch {
		margin-top: 160px;
		padding-bottom: 40px;
	}

	/* Soft half */
	.soft-part {
		background: var(--soft);
		color: var(--sink);
		font-family: Inter, sans-serif;
		padding: 120px 0 60px;
	}
	.soft-part h2 {
		font-family: Lora, serif;
	}
	.soft-part .sub {
		font-size: 19px;
		color: #4a4640;
	}
	.phones {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 40px;
		align-items: center;
		margin-top: 160px;
	}
	.phones h2 {
		font-size: 46px;
		line-height: 52px;
		font-weight: 700;
	}
	.small {
		font-size: 16px;
		margin-top: 24px;
	}
	.pair {
		display: flex;
		gap: 24px;
		justify-content: center;
		/* Each phone keeps its own height; stretching squeezed the first one. */
		align-items: flex-start;
	}
	.pair img {
		width: 46%;
		max-width: 300px;
		height: auto;
		border: 9px solid var(--sink);
		border-radius: 36px;
		background: #fff;
	}
	.pair img + img {
		margin-top: 70px;
	}
	.hosts {
		margin-top: 140px;
	}
	.hosts > :first-child {
		border-top: 1px solid #dcd8d0;
		padding-top: 40px;
	}
	.kicker {
		font: 500 13px Inter, sans-serif;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: #77736c;
	}
	.hosts ul {
		list-style: none;
		padding: 0;
		margin: 20px 0;
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
	}
	.hosts li {
		background: #fff;
		border: 1px solid #e0ddd7;
		border-radius: 24px;
		padding: 12px 20px;
		font-size: 18px;
	}
	.hosts p {
		font-size: 16px;
		color: #4a4640;
	}
	.call {
		margin-top: 110px;
	}
	.dark {
		background: var(--sink);
		color: #fff;
		border-radius: 24px;
		padding: 64px;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 40px;
	}
	.dark h2 {
		font-size: 56px;
		line-height: 62px;
		font-weight: 700;
	}
	.dark p {
		font-size: 19px;
		color: #d9d5cd;
		margin-top: 16px;
	}
	.buttons {
		display: flex;
		gap: 16px;
		margin-top: 36px;
		flex-wrap: wrap;
	}
	.buttons a {
		height: 56px;
		padding: 0 32px;
		border-radius: 10px;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 17px;
		text-decoration: none;
	}
	.light {
		background: #fff;
		color: var(--sink);
	}
	.ghost {
		border: 1px solid #55524c;
	}
	.release {
		flex: 0 0 360px;
		background: #2a2926;
		border-radius: 14px;
		padding: 28px 24px;
		display: flex;
		flex-direction: column;
		text-decoration: none;
	}
	.release .kicker {
		color: #a8a399;
	}
	.v {
		font: 40px 'JetBrains Mono', monospace;
		margin-top: 12px;
	}
	.d {
		font-size: 15px;
		color: #d9d5cd;
		margin-top: 8px;
	}
	.new {
		margin-top: 28px;
		text-decoration: underline;
		text-underline-offset: 4px;
		font-size: 16px;
	}
	footer {
		margin-top: 100px;
		font-size: 15px;
	}
	footer .row {
		display: flex;
		align-items: center;
		gap: 40px;
	}
	.small-logo {
		font-family: Lora, serif;
		font-size: 25px;
		margin-right: 140px;
	}
	footer nav {
		display: flex;
		gap: 28px;
		flex-wrap: wrap;
	}
	footer a {
		text-decoration: none;
	}
	.by {
		margin-left: auto;
		color: #77736c;
	}
	.ver {
		font-size: 13px;
		color: #77736c;
		margin-top: 40px;
	}

	/* Tablet */
	@media (max-width: 1100px) {
		.top {
			gap: 24px;
		}
		.links,
		.btn {
			display: none;
		}
		.menu {
			display: block;
		}
		h1 {
			font-size: 68px;
			line-height: 74px;
		}
		.facts {
			gap: 28px;
			margin-top: 90px;
		}
		.facts > div {
			grid-template-columns: 1fr;
		}
		.facts p {
			grid-column: 1;
		}
		.n {
			padding: 0 0 8px;
		}
		.facts h2 {
			font-size: 24px;
			line-height: 32px;
		}
		.facts p {
			font-size: 16px;
			line-height: 25px;
		}
		.files {
			margin-top: 130px;
		}
		.big {
			font-size: 46px;
			line-height: 52px;
		}
		.steps {
			grid-template-columns: 1fr 1fr;
			gap: 20px;
		}
		.arrow {
			display: none;
		}
		.commit {
			grid-column: 1 / -1;
		}
		.phones {
			grid-template-columns: 1fr;
		}
		.dark {
			flex-direction: column;
			align-items: stretch;
			padding: 48px;
		}
		.release {
			flex: none;
		}
		.small-logo {
			margin-right: auto;
		}
		footer .row {
			flex-wrap: wrap;
			gap: 20px 28px;
		}
		.by {
			margin-left: 0;
			width: 100%;
		}
	}

	/* Phone */
	@media (max-width: 599px) {
		.top {
			height: 60px;
			gap: 14px;
		}
		.logo {
			font-size: 24px;
		}
		.chip {
			padding: 4px 10px;
			font-size: 12.5px;
		}
		.chip em {
			display: none;
		}
		.eyebrow {
			margin-top: 32px;
			font-size: 12px;
		}
		h1 {
			font-size: 38px;
			line-height: 42px;
			margin-top: 12px;
		}
		.lead {
			font-size: 17px;
			line-height: 27px;
			margin-top: 18px;
		}
		.ctas {
			flex-direction: column;
			gap: 12px;
			margin-top: 26px;
		}
		.ctas .b {
			justify-content: center;
		}
		.hero-shot {
			margin-top: 40px;
		}
		.frame {
			box-shadow: 6px 6px 0 var(--ink);
		}
		.frame.desk {
			display: none;
		}
		.frame.phone {
			display: block;
			width: 82%;
			max-width: 320px;
			margin: 0 auto;
			border: 9px solid var(--ink);
			border-radius: 36px;
			box-shadow: none;
		}
		.frame.phone video {
			border-radius: 27px;
		}
		.frame.phone .badge {
			right: auto;
			left: 50%;
			bottom: -24px;
			transform: translateX(-50%);
			white-space: nowrap;
		}
		.facts {
			grid-template-columns: 1fr;
			gap: 0;
			margin-top: 64px;
		}
		.facts > div {
			grid-template-columns: 32px 1fr;
			padding: 20px 0 24px;
		}
		.facts > div:last-child {
			border-bottom: 1px solid var(--ink);
		}
		.facts p {
			grid-column: 2;
		}
		.n {
			padding-top: 6px;
		}
		.facts h2 {
			font-size: 21px;
		}
		.files {
			margin-top: 80px;
		}
		.big,
		.dark h2,
		.phones h2 {
			font-size: 32px;
			line-height: 38px;
		}
		.sub,
		.soft-part .sub {
			font-size: 16px;
			line-height: 25px;
		}
		.steps {
			grid-template-columns: 1fr;
			margin-top: 32px;
		}
		.form {
			display: none;
		}
		.step {
			padding: 16px;
		}
		pre {
			font-size: 12px;
			line-height: 20px;
		}
		.switch {
			margin-top: 90px;
		}
		.soft-part {
			padding-top: 70px;
		}
		.phones {
			margin-top: 90px;
		}
		.pair img {
			width: 82%;
		}
		.pair img + img {
			display: none;
		}
		.hosts {
			margin-top: 80px;
		}
		.hosts li {
			font-size: 15px;
			padding: 10px 16px;
		}
		.call {
			margin-top: 60px;
		}
		.dark {
			padding: 32px 22px;
		}
		.buttons {
			flex-direction: column;
		}
		.v {
			font-size: 32px;
		}
		footer {
			margin-top: 60px;
		}
	}

	/* Section rhythm: these come last so they win over the sizes above. */
	.facts,
	.files,
	.switch,
	.phones,
	.hosts,
	.starters,
	.call {
		margin-top: var(--gap);
	}
	.switch {
		padding-bottom: 0;
	}
	.soft-part {
		padding-top: var(--gap);
	}
	footer {
		margin-top: calc(var(--gap) * 0.6);
	}
	.hero-shot {
		margin-top: calc(var(--gap) * 0.45);
	}
</style>
