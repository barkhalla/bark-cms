<script lang="ts">
	import { enhance } from '$app/forms';
	import type { Field } from '#lib/server/cms/config.ts';

	interface Props {
		fields: Field[];
		values: Record<string, string | boolean>;
		errors?: Record<string, string>;
		action?: string;
		/** Version of the entry this form was loaded with (FR-206). */
		sha?: string;
	}

	let { fields, values, errors = {}, action = '', sha }: Props = $props();
</script>

<!-- Works as a plain HTML form; use:enhance only avoids the full page reload (FR-012). -->
<form method="POST" {action} use:enhance novalidate>
	{#if errors._}<p class="notice" role="alert">{errors._}</p>{/if}
	{#if sha}<input type="hidden" name="sha" value={sha} />{/if}

	{#each fields as field (field.name)}
		{@const id = `field-${field.name}`}
		{@const error = errors[field.name]}
		<div class="field" class:invalid={error}>
			{#if field.type === 'boolean'}
				<label>
					<input type="checkbox" name={field.name} checked={values[field.name] === true} />
					{field.label}
				</label>
			{:else}
				<label for={id}>
					{field.label}{#if field.required}<span aria-hidden="true">&thinsp;*</span>{/if}
				</label>
				{#if field.type === 'string'}
					<input
						{id}
						type="text"
						name={field.name}
						value={values[field.name] ?? ''}
						required={field.required}
						aria-invalid={!!error}
						aria-describedby={error ? `${id}-error` : undefined}
					/>
				{:else if field.type === 'date'}
					<input
						{id}
						type="date"
						name={field.name}
						value={values[field.name] ?? ''}
						required={field.required}
						aria-invalid={!!error}
						aria-describedby={error ? `${id}-error` : undefined}
					/>
				{:else}
					<textarea
						{id}
						name={field.name}
						rows={field.type === 'markdown' ? 14 : 4}
						required={field.required}
						aria-invalid={!!error}
						aria-describedby={error ? `${id}-error` : undefined}>{values[field.name] ?? ''}</textarea
					>
				{/if}
			{/if}
			{#if error}<p class="error" id="{id}-error">{error}</p>{/if}
		</div>
	{/each}

	<button type="submit">Save</button>
</form>

<style>
	.field {
		margin-bottom: 1.75rem;
	}

	.error {
		margin: 0.35rem 0 0;
	}

	.invalid input,
	.invalid textarea {
		border-width: 2px;
	}
</style>
