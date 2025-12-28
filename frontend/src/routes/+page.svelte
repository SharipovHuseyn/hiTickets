<script lang="ts">
	import { SearchForm } from '$lib';
	import BoundaryError from '$lib/components/BoundaryError.svelte';
</script>

<svelte:boundary>
	{#snippet onerror(error)}
		<BoundaryError {error}/>
	{/snippet}
	<div class="p-8 bg-gray-100 min-h-screen">
		<h1 class="text-3xl font-bold mb-8">Поиск авиабилетов</h1>
		
		<SearchForm class="max-w-[1200px] mx-auto" />
		

	</div>
</svelte:boundary>
