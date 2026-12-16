<script lang="ts">
	import { LOGOS } from '#lib/logos.ts';

	// Start a new site from a starter, on the page itself (Figma: "Bark website · starters", option A). One card per
	// starter, each with its own deploy buttons; plain links, so no JavaScript.
	const STARTERS = [
		{ name: 'No framework', repo: 'bark-starter', logo: LOGOS.html5, colour: '#E34F26', text: 'Plain HTML pages and one small build script. The least to learn.' },
		{ name: 'Astro', repo: 'bark-starter-astro', logo: LOGOS.astro, colour: '#BC52EE', text: 'Astro pages; content collections read the files Bark writes.' },
		{ name: 'SvelteKit', repo: 'bark-starter-sveltekit', logo: LOGOS.svelte, colour: '#FF3E00', text: 'SvelteKit, prerendered and deployed as static files.' }
	];
	const github = (repo: string) => `https://github.com/barkhalla/${repo}`;
	const netlify = (repo: string) => `https://app.netlify.com/start/deploy?repository=${github(repo)}`;
	const vercel = (repo: string) => `https://vercel.com/new/clone?repository-url=${encodeURIComponent(github(repo))}`;
</script>

<p class="kicker">Start a new site</p>
<h2 id="start-title">A new site, with Bark already in.</h2>
<p class="sub">Pick a starter and a host. The button copies the starter into your GitHub and deploys it; there’s nothing to fill in.</p>
<ul class="cards">
	{#each STARTERS as s (s.repo)}
		<li class="card">
			<div class="head">
				<span class="tile" aria-hidden="true">
					<svg viewBox="0 0 24 24"><path d={s.logo} fill={s.colour} /></svg>
				</span>
				<h3>{s.name}</h3>
			</div>
			<p>{s.text}</p>
			<div class="deploy">
				<a href={netlify(s.repo)}>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d={LOGOS.netlify} /></svg>
					<span class="visually-hidden">Deploy the {s.name} starter to</span> Netlify
				</a>
				<a href={vercel(s.repo)}>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d={LOGOS.vercel} /></svg>
					<span class="visually-hidden">Deploy the {s.name} starter to</span> Vercel
				</a>
			</div>
			<a class="code" href={github(s.repo)}>The code on GitHub&nbsp;↗<span class="visually-hidden"> ({s.name})</span></a>
		</li>
	{/each}
</ul>
<p class="after">Each is the same small site: posts with authors and pictures, and a home page built from sections. Open <code>/admin</code> on the new site: its first screen sets up the GitHub sign-in.</p>

<style>
	/* like "Runs where your site runs" above it */
	.kicker {
		font: 500 13px Lora, serif;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: #77736c;
		margin: 0;
	}
	h2 {
		font: 700 56px/62px Lora, serif;
		margin: 16px 0 0;
	}
	.sub {
		font-size: 19px;
		line-height: 29px;
		color: #4a4640;
		margin: 16px 0 0;
	}
	.cards {
		list-style: none;
		padding: 0;
		margin: 48px 0 0;
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 24px;
	}
	.card {
		background: #fff;
		border-radius: 24px;
		padding: 36px 32px 32px;
		display: flex;
		flex-direction: column;
	}
	.head {
		display: flex;
		align-items: center;
		gap: 14px;
	}
	.tile {
		flex: none;
		width: 52px;
		height: 52px;
		border-radius: 12px;
		background: var(--soft);
		display: grid;
		place-items: center;
	}
	.tile svg {
		width: 28px;
		height: 28px;
	}
	h3 {
		font: 700 30px/1.2 Lora, serif;
		margin: 0;
		/* Lora's capitals sit high in the line: level them with the logo */
		padding-top: 5px;
	}
	.card p {
		font-size: 16px;
		line-height: 24px;
		color: #4a4640;
		margin: 18px 0 0;
		flex: 1;
	}
	.deploy {
		display: flex;
		gap: 10px;
		margin-top: 26px;
	}
	.deploy a {
		flex: 1;
		height: 46px;
		border: 1px solid var(--sink);
		border-radius: 10px;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		font-size: 15px;
		color: var(--sink);
		text-decoration: none;
	}
	.deploy a:hover {
		background: var(--sink);
		color: #fff;
	}
	.deploy svg {
		width: 16px;
		height: 16px;
		fill: currentColor;
	}
	.code {
		margin-top: 18px;
		font-size: 14px;
		color: #4a4640;
		text-underline-offset: 3px;
	}
	.after {
		font-size: 15px;
		line-height: 23px;
		color: #77736c;
		margin: 48px 0 0;
	}
	.after code {
		font: 14px 'JetBrains Mono', monospace;
	}
	a:focus-visible {
		outline: 2px solid var(--sink);
		outline-offset: 3px;
	}

	@media (max-width: 1100px) {
		.cards {
			grid-template-columns: 1fr;
			gap: 16px;
			margin-top: 32px;
		}
		.card {
			padding: 24px 20px;
		}
	}
	@media (max-width: 599px) {
		h2 {
			font-size: 36px;
			line-height: 42px;
		}
		.sub {
			font-size: 17px;
			line-height: 26px;
		}
		.tile {
			width: 44px;
			height: 44px;
		}
		.tile svg {
			width: 24px;
			height: 24px;
		}
		h3 {
			font-size: 26px;
			padding-top: 4px;
		}
		.card p {
			margin-top: 14px;
		}
		.deploy {
			margin-top: 18px;
		}
		.after {
			margin-top: 32px;
		}
	}
</style>
