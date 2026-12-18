<script lang="ts">
	import { ui } from '#lib/ui/context.ts';
	import type { PageProps } from './$types';

	// Feature 061: Settings → Rules lists. It explains the look and names the lists that use it.
	let { data }: PageProps = $props();
	const { t } = ui();

	const EXAMPLE = `- name: hours
  label: Opening hours
  type: list
  look: rules
  when: [day, season]
  summary: "{{fields.hours}}"
  fields:
    - { name: day, label: Day, type: select, options: [weekday, saturday, sunday], multiple: true }
    - { name: season, label: Season, type: select, options: [summer, winter], multiple: true }
    - { name: hours, label: Hours, type: string, required: true }`;
</script>

<p class="crumb-line">{t('nav.settings')} / {t('settings.group.experimental')}</p>
<div class="head">
	<div class="title">
		<h1>{t('settings.rules')}</h1>
		<span class="badge">{t('wp.experimental')}</span>
	</div>
</div>
<p class="lead">{t('settings.rl.lead')}</p>
<p class="experimental">{t('rules.experimentalNote')}</p>

<section class="panel">
	<h2>{t('settings.rl.used')}</h2>
	{#if data.lists.length}
		<ul class="used" data-rules-lists>
			{#each data.lists as l (`${l.collection}/${l.page ?? ''}/${l.field}`)}
				<li>
					<span class="where">{l.collection}{#if l.page}{' · '}{l.page}{/if}{' · '}{l.field}</span>
					<span class="muted small">{t('settings.rl.conditions', { fields: l.when.join(', ') })}</span>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="muted">{t('settings.rl.none')}</p>
	{/if}
</section>

<section class="panel">
	<h2>{t('settings.rl.how')}</h2>
	<p>{t('settings.rl.howText')}</p>
	<!-- a long line scrolls inside the box; the keyboard reaches it too -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<pre tabindex="0"><code>{EXAMPLE}</code></pre>
</section>

<style>
	.title {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.title .badge {
		color: var(--muted);
	}

	.experimental {
		margin: -0.75rem 0 1.5rem;
		font-size: 0.85rem;
		color: var(--muted);
	}

	.panel + .panel {
		margin-top: 2rem;
	}

	h2 {
		margin: 0 0 0.5rem;
		font-size: 1.1rem;
	}

	.used {
		list-style: none;
		margin: 0;
		padding: 0;
		border-top: 1px solid var(--soft);
	}

	.used li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 1rem;
		padding: 0.6rem 0;
		border-bottom: 1px solid var(--soft);
	}

	pre {
		margin: 0.75rem 0 0;
		padding: 0.9rem 1rem;
		overflow-x: auto;
		background: var(--hover);
		font-size: 0.8rem;
		line-height: 1.5;
	}
</style>
