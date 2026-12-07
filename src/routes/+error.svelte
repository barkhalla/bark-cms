<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
</script>

<h1>{page.status === 404 ? 'Not found' : 'Something went wrong'}</h1>
<p class="notice">{page.error?.message}</p>
<p><a href={resolve('/')}>← Back to the collections</a></p>
