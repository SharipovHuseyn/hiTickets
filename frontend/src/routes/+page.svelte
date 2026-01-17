<script lang="ts">
	import { SearchForm } from '$lib';
	import BoundaryError from '$lib/components/BoundaryError.svelte';
</script>

<svelte:boundary>
	{#snippet onerror(error)}
		<BoundaryError {error} />
	{/snippet}
	<div class="min-h-screen bg-gray-100 p-8">
		<h1 class="mb-8 text-3xl font-bold">Поиск авиабилетов</h1>

		<SearchForm class="mx-auto max-w-[1200px]" />
	</div>
</svelte:boundary>
