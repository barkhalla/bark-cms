<script lang="ts">
	// Feature 028: "Bark 0.1.1 · What's new", next to the account (direction 2 of the
	// canvas "Bark — where the version goes").
	import { BARK_VERSION, RELEASE_NOTES } from '#lib/version.ts';
</script>

<p class="version" data-bark-version>
	Bark {BARK_VERSION} · <a href={RELEASE_NOTES} target="_blank" rel="external noopener noreferrer">What’s new</a>
</p>

<style>
	.version {
		margin: 0;
		font-family: var(--font-ui);
		font-size: 0.75rem;
		color: var(--muted);
	}

	a {
		color: var(--ink);
		text-underline-offset: 0.2em;
	}
</style>
