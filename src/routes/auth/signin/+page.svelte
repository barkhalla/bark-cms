<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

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

<p>
	Bark edits <code>{data.repo}</code>. Sign in with the GitHub account that has access to that
	repository.
</p>

<!-- A server endpoint, not a page: let the browser load it (no client-side routing). -->
<p>
	<a class="button" href={`${resolve('/auth/github')}?next=${encodeURIComponent(data.next)}`} data-sveltekit-reload
		>Sign in with GitHub</a
	>
</p>

<p class="muted small">
	Write access lets you edit entries. Maintain or Admin access also unlocks Settings.
</p>

<style>
	.small {
		font-size: 0.9rem;
		font-style: italic;
		margin-top: 2rem;
	}
</style>
