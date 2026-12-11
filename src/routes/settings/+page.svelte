<script lang="ts">
	import { resolve } from '$app/paths';
	import { SETTINGS_MENU } from '#lib/settings-menu.ts';
	import { ui } from '#lib/ui/context.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const { t } = ui();
</script>

<h1>{t('nav.settings')}</h1>
<p class="lead">{t('settings.leadBefore')} <code>bark.config.yml</code>{t('settings.leadAfter')}</p>

<!-- Feature 020: on a phone this is the settings menu; on a wide screen, an overview -->
<nav aria-label={t('settings.pages')} class="overview" data-settings-overview>
	{#each SETTINGS_MENU as group (group.group)}
		<h2 class="caption">{t(group.group)}</h2>
		<ul>
			{#each group.pages as p (p.page)}
				<li>
					<a href={resolve(`/settings/${p.page}`)}>
						<span class="label">{t(p.label)}</span>
						<span class="summary">{data.summaries[p.page]}</span>
						<span class="chevron" aria-hidden="true">›</span>
					</a>
				</li>
			{/each}
		</ul>
	{/each}
</nav>

<style>
	.overview {
		max-width: 44rem;
	}

	.caption {
		margin: 2rem 0 0.4rem;
		font-family: var(--font-ui);
		font-size: 0.75rem;
		font-weight: 400;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--muted);
	}

	.caption:first-child {
		margin-top: 0;
	}

	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		border-top: 1px solid var(--rule);
	}

	li {
		border-bottom: 1px solid var(--soft);
	}

	li:last-child {
		border-bottom-color: var(--rule);
	}

	a {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: center;
		gap: 0.1rem 1rem;
		min-height: 3.5rem;
		padding: 0.6rem 0.25rem;
		color: var(--ink);
		text-decoration: none;
	}

	a:hover {
		background: var(--hover);
	}

	.label {
		font-size: 1.05rem;
	}

	.summary {
		grid-row: 2;
		font-size: 0.85rem;
		color: var(--muted);
		overflow-wrap: anywhere;
	}

	.chevron {
		grid-row: 1 / 3;
		grid-column: 2;
		font-size: 1.4rem;
		color: var(--muted);
	}
</style>
