<script lang="ts">
	// Feature 028, canvas "Bark — where the version goes": "Bark 0.1.1 · What's new" next
	// to the account. When a newer Bark is out (admins only), Sidebar adds an "Update
	// available" button that opens a popover; the Panes account menu shows it inline.
	import { BARK_VERSION, RELEASE_NOTES } from '#lib/version.ts';
	import { ui } from '#lib/ui/context.ts';

	const { t } = ui();

	interface Props {
		update?: { version: string; url: string } | null;
		/** inside a menu that is already a popover: show the notice, not a button */
		inline?: boolean;
	}
	let { update = null, inline = false }: Props = $props();
</script>

{#snippet bang()}
	<svg class="bang" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
		<circle cx="12" cy="12" r="11" />
		<rect x="10.8" y="5.5" width="2.4" height="8.5" />
		<circle cx="12" cy="17.6" r="1.5" />
	</svg>
{/snippet}

{#snippet notice(u: { version: string; url: string })}
	<p class="title">{@render bang()} {t('update.isOut', { version: u.version })}</p>
	<p class="how">
		{t('update.youHave', { version: BARK_VERSION })} {t('update.change')} <code>bark-cms</code> {t('update.to')} <code>#v{u.version}</code>
		{t('update.inPackage')}
	</p>
	<a href={u.url} target="_blank" rel="external noopener noreferrer">{t('update.whatsNewIn', { version: u.version })}</a>
{/snippet}

<div class="bark-version">
	<p class="version" data-bark-version>
		Bark {BARK_VERSION} · <a href={RELEASE_NOTES} target="_blank" rel="external noopener noreferrer">{t('update.whatsNew')}</a>
	</p>
	{#if update}
		{#if inline}
			<div class="update-notice" role="status" data-bark-update>{@render notice(update)}</div>
		{:else}
			<!-- a native popover: opens without JavaScript too -->
			<button type="button" class="update" popovertarget="bark-update" data-bark-update-button>
				{@render bang()} {t('update.available')}
			</button>
			<div id="bark-update" class="update-notice pop" popover data-bark-update>{@render notice(update)}</div>
		{/if}
	{/if}
</div>

<style>
	.bark-version {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.5rem;
	}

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

	.bang {
		flex: none;
	}

	.bang circle:first-child {
		fill: var(--ink);
	}

	.bang rect,
	.bang circle + rect + circle {
		fill: var(--paper);
	}

	.update {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		min-height: 0;
		margin: 0;
		padding: 0.2rem 0.7rem 0.2rem 0.25rem;
		border: 1px solid var(--ink);
		border-radius: 999px;
		background: var(--paper);
		color: var(--ink);
		font-family: var(--font-ui);
		font-size: 0.75rem;
		font-weight: 600;
		cursor: pointer;
		anchor-name: --bark-update;
	}

	.update:hover {
		background: var(--hover);
	}

	.update-notice {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		font-size: 0.8rem;
		line-height: 1.45;
	}

	.update-notice p {
		margin: 0;
	}

	.title {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-weight: 600;
		font-size: 0.9rem;
	}

	.how {
		color: var(--muted);
	}

	.how code {
		color: var(--ink);
		white-space: nowrap;
	}

	.update-notice a {
		align-self: flex-start;
	}

	/* The popover: above the button where anchor positioning exists, else bottom left */
	.pop {
		position: fixed;
		inset: auto auto 1.25rem 1rem;
		width: min(18rem, calc(100vw - 2rem));
		box-sizing: border-box;
		margin: 0;
		padding: 0.9rem 1rem;
		border: 1px solid var(--rule);
		border-radius: var(--radius);
		background: var(--paper);
		color: var(--ink);
		box-shadow: 0 8px 24px rgb(0 0 0 / 0.14);
	}

	.pop:not(:popover-open) {
		display: none;
	}

	@supports (anchor-name: --a) {
		.pop {
			position-anchor: --bark-update;
			inset: auto auto anchor(top) anchor(left);
			margin-bottom: 0.5rem;
			position-try-fallbacks: flip-block;
		}
	}
</style>
