<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import Logo from '#lib/components/Logo.svelte';
	import { ui } from '#lib/ui/context.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const { t } = ui();

	// Feature 054: copying needs JavaScript; without it the values can be selected
	let js = $state(false);
	let copied = $state('');
	onMount(() => (js = true));
	async function copy(name: string, value: string) {
		await navigator.clipboard.writeText(value);
		copied = name;
	}
</script>

<main class="setup">
	<div class="inner">
		<span class="brand"><Logo size={26} /></span>

		{#if data.step === 'created'}
			<h1>{t('setup.created', { name: data.app.name })}</h1>
			<p>{t('setup.next')}</p>
			<ol class="steps">
				<li>
					<a href={data.app.install}>{t('setup.install', { repo: data.repo })}</a>
					<span class="hint">{t('setup.installHint')}</span>
				</li>
				<li>
					{t('setup.variables')}
					<span class="hint">{t('setup.variablesHint')}</span>
					<div class="values">
						{#each Object.entries(data.app.values) as [name, value] (name)}
							<label for={name}>{name}</label>
							<div class="value" class:copyable={js}>
								<input id={name} type="text" readonly {value} spellcheck="false" autocomplete="off" />
								{#if js}
									<button type="button" class="button quiet" onclick={() => copy(name, value)}>
										{copied === name ? t('setup.copied') : t('setup.copy')}
									</button>
								{/if}
							</div>
						{/each}
					</div>
				</li>
				<li>{t('setup.redeploy')}</li>
			</ol>
			<p class="notice" role="note">{t('setup.once')}</p>
		{:else}
			<h1>{t('setup.title')}</h1>
			{#if data.step === 'wrong-state'}
				<p class="notice" role="alert">{t('setup.wrongState')}</p>
				<a class="button" href={resolve('/auth/setup')} data-sveltekit-reload>{t('setup.again')}</a>
			{:else if data.step === 'not-handed-over'}
				<p class="notice" role="alert">{t('setup.used')}</p>
				<p><a href={data.apps}>{t('setup.apps')}</a></p>
				<a class="button" href={resolve('/auth/setup')} data-sveltekit-reload>{t('setup.again')}</a>
			{:else}
				<p>{t('setup.lead', { repo: data.repo })}</p>
				<!-- GitHub's manifest flow: a plain form post, no JavaScript needed -->
				<form method="post" action={data.action}>
					<input type="hidden" name="manifest" value={data.manifest} />
					<button class="button">{t('setup.create')}</button>
				</form>
				<p class="hint">{t('setup.anyone')}</p>
			{/if}
		{/if}
	</div>
</main>

<style>
	.setup {
		display: flex;
		justify-content: center;
		min-height: 100vh;
		box-sizing: border-box;
		padding: clamp(2rem, 8vh, 5rem) clamp(1.5rem, 5vw, 4rem);
	}

	.inner {
		width: 100%;
		max-width: 34rem;
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	h1,
	p {
		margin: 0;
	}

	form {
		display: flex;
	}

	form .button {
		min-height: 3.25rem;
		padding-inline: 1.5rem;
	}

	.hint {
		display: block;
		font-size: 0.875rem;
		color: var(--muted);
	}

	.steps {
		margin: 0;
		padding-inline-start: 1.25rem;
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.steps li::marker {
		color: var(--muted);
	}

	.values {
		margin-top: 1rem;
		display: flex;
		flex-direction: column;
	}

	.values label {
		margin-top: 0.85rem;
	}

	.values label:first-child {
		margin-top: 0;
	}

	.value {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.5rem;
	}

	.value.copyable {
		grid-template-columns: minmax(0, 1fr) auto;
	}

	/* one letter per shape in a secret: l, 1 and I apart */
	.value input {
		font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 0.875rem;
	}
</style>
