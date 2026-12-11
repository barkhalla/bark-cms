<script lang="ts">
	import { resolve } from '$app/paths';
	import Logo from '#lib/components/Logo.svelte';
	import Version from '#lib/components/Version.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<!-- Feature 021: sign-in A from the design canvas. The promise on the left, the form on the right;
     on a phone the promise sits on top. -->
<div class="signin">
	<section class="promise" aria-label="About Bark">
		<span class="brand"><Logo size={26} /></span>
		<div>
			<p class="claim">Your site’s words, kept in its <em>repository.</em></p>
			<p class="lead">Write in a calm editor. Every save is a commit, and the commit puts it live.</p>
		</div>
		<ul class="facts">
			<li>Markdown files you own</li>
			<li>Who saved what, in git</li>
			<li>No database</li>
		</ul>
	</section>

	<main class="form">
		<div class="inner">
			<h1>Sign in</h1>

			{#if data.noAccess}
				<p class="notice" role="alert">
					You don't have access to this CMS. Ask a maintainer of <code>{data.repo}</code> for Write access.
				</p>
			{:else if data.refused}
				<p class="notice" role="alert">
					GitHub refused the sign-in. Try again; if it keeps happening, an admin should check the
					server log and the <code>GITHUB_CLIENT_ID</code> and <code>GITHUB_CLIENT_SECRET</code> settings.
				</p>
			{:else if data.expired}
				<p class="notice" role="alert">
					Your session expired, so your last change was not saved. Sign in and try again.
				</p>
			{:else if data.signedOut}
				<p class="notice" role="status">Signed out.</p>
			{/if}

			<div class="repo">
				<span class="caption">This CMS edits</span>
				<code>{data.repo}</code>
			</div>

			<!-- A server endpoint, not a page: let the browser load it (no client-side routing). -->
			<a class="button github" href={`${resolve('/auth/github')}?next=${encodeURIComponent(data.next)}`} data-sveltekit-reload>
				<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"
					><path
						d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.7 1.7.3 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 6 .4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5Z"
					/></svg
				>
				Sign in with GitHub
			</a>

			<p class="muted small">
				Use the GitHub account that has access to this repository. Write access lets you edit entries;
				Maintain or Admin also opens Settings.
			</p>
			<div class="version-line"><Version /></div>
		</div>
	</main>
</div>

<style>
	.version-line {
		margin-top: 0.5rem;
		padding-top: 0.85rem;
		border-top: 1px solid var(--soft);
	}

	.signin {
		display: flex;
		flex-wrap: wrap;
		min-height: 100vh;
	}

	/* The same dark panel in every theme: in dark mode it sits a step darker than the page */
	.promise {
		flex: 1 1 26rem;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 3rem;
		padding: clamp(2rem, 5vw, 3.5rem) clamp(1.5rem, 5vw, 4rem);
		background: #0b0b0b;
		color: #f2f2f2;
		border-right: 1px solid var(--soft);
	}

	.brand {
		display: inline-flex;
		color: #f2f2f2;
	}

	.claim {
		margin: 0;
		max-width: 32rem;
		font-family: 'Lora', Georgia, serif;
		font-size: clamp(2.1rem, 4.4vw, 3.5rem);
		line-height: 1.08;
	}

	.lead {
		margin: 1.75rem 0 0;
		max-width: 28rem;
		font-size: 1.1rem;
		line-height: 1.5;
		color: #c9c9c9;
	}

	.facts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem 1.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
		font-family: var(--font-ui);
		font-size: 0.875rem;
		color: #bdbdbd;
	}

	.form {
		flex: 1 1 26rem;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: clamp(2rem, 5vw, 3.5rem) clamp(1.5rem, 5vw, 4rem);
	}

	.inner {
		width: 100%;
		max-width: 25rem;
		display: flex;
		flex-direction: column;
		gap: 1.4rem;
	}

	h1 {
		margin: 0;
	}

	.notice {
		margin: 0;
	}

	.repo {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		padding: 0.85rem 1rem;
		border: 1px solid var(--rule);
		border-radius: var(--radius);
	}

	.caption {
		font-family: var(--font-ui);
		font-size: 0.75rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--muted);
	}

	.repo code {
		font-size: 0.95rem;
		overflow-wrap: anywhere;
	}

	.github {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
		min-height: 3.25rem;
	}

	.small {
		margin: 0;
		font-size: 0.875rem;
		line-height: 1.55;
	}

	/* On a phone the promise is a band on top, shorter */
	@media (max-width: 52rem) {
		.signin {
			flex-direction: column;
			flex-wrap: nowrap;
		}

		.promise {
			flex: none;
			gap: 2.25rem;
			border-right: 0;
		}

		.facts {
			display: none;
		}

		/* one left edge for the promise and the form */
		.form {
			flex: none;
			align-items: flex-start;
			justify-content: flex-start;
		}
	}
</style>
