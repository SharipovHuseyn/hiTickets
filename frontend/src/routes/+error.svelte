<script lang="ts">
	import BoundaryError from '$lib/components/BoundaryError.svelte';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import Breadcrumbs from '$lib/components/Breadcrumbs.svelte';
</script>

<svelte:boundary>
	{#snippet onerror(error)}
		<BoundaryError error={error.message} />
	{/snippet}
	<MainRoot>
		<div class="flex flex-1 flex-col items-center justify-center px-4 text-center">
			<h1 class="mb-4 text-2xl font-semibold">Упс! Что-то пошло не так.</h1>
			<p class="mb-6">Извините за неудобства. Пожалуйста, попробуйте снова позже.</p>
			<a href="/" class="text-blue-500 underline">Вернуться на главную страницу</a>
		</div>
	</MainRoot>
</svelte:boundary>
