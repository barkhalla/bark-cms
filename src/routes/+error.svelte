<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { ui } from '#lib/ui/context.ts';

	const { t } = ui();
</script>

<h1>{page.status === 404 ? t('error.notFound') : t('error.wrong')}</h1>
<p class="notice">{page.error?.message}</p>
<p><a href={resolve('/')}>← {t('error.back')}</a></p>
