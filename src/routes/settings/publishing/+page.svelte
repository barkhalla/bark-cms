<script lang="ts">
	import { ui } from '#lib/ui/context.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const { t } = ui();

	const errorFor = (action: string) => (form?.action === action ? form.error : undefined);
</script>

<p class="crumb-line">{t('nav.settings')} / {t('settings.group.site')}</p>
<div class="head">
	<h1>{t('settings.publishing')}</h1>
</div>
<p class="lead">{t('settings.pub.lead')}</p>

{#if data.saved && !form?.error}
	<p class="notice" role="status">{t('save.savedDot')}</p>
{/if}

<form method="POST" action="?/saveSite" class="panel">
	{#if errorFor('saveSite')}<p class="notice" role="alert">{errorFor('saveSite')}</p>{/if}
	<input type="hidden" name="version" value={data.version} />
	<label class="check-line">
		<input type="checkbox" name="liveReload" checked={data.liveReload} aria-describedby="live-reload-hint" /> {t('settings.pub.live')}
	</label>
	<p class="muted small indent" id="live-reload-hint">{t('settings.pub.liveHint')}</p>
	{#if data.liveReload}
		<div class="indent setup">
			<p class="small">{t('settings.pub.addLine')} <code>&lt;/body&gt;</code>:</p>
			<pre class="snippet"><code>&lt;script src="{data.liveReloadSrc}" defer&gt;&lt;/script&gt;</code></pre>
			<p class="muted small">
				{t('settings.pub.buildNeeds')} <code>bark build … --content &lt;{t('settings.pub.contentFolder')}&gt;</code>{t('settings.pub.soItReads')}
			</p>
		</div>
	{/if}
	<!-- Feature 040 -->
	<label class="check-line">
		<input type="checkbox" name="demo" checked={data.demo} aria-describedby="demo-hint" /> {t('settings.pub.demo')}
	</label>
	<p class="muted small indent" id="demo-hint">{t('settings.pub.demoHint')}</p>
	{#if data.demo}
		<div class="indent setup">
			<p class="small">{t('settings.pub.demoLink')}</p>
			<pre class="snippet"><code>{data.demoLink}</code></pre>
		</div>
	{/if}
	<button type="submit" class="save">{t('settings.pub.save')}</button>
</form>

<style>
	/* Version A of the canvas "Bark — Publishing settings, three fixes": one block
	   under the other, so Save never runs onto the checkbox's line. */
	.check-line {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		width: fit-content;
	}

	.check-line input {
		width: 1.1rem;
		height: 1.1rem;
		margin: 0;
	}

	/* lines up with the label's text, past the checkbox */
	.indent {
		margin: 0.25rem 0 0 1.7rem;
	}

	.setup {
		margin-top: 1rem;
	}

	.setup p {
		margin: 0;
	}

	.snippet {
		margin: 0.5rem 0;
		padding: 0.75rem 0.9rem;
		background: var(--hover);
		color: var(--ink);
		border: 1px solid var(--soft);
		border-radius: var(--radius);
		overflow-x: auto;
		font-size: 0.85rem;
	}

	.save {
		display: block;
		margin-top: 1.25rem;
	}

</style>
