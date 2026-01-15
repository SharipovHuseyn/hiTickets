<script lang="ts">
	import { SearchForm } from '$lib';
	import BoundaryError from '$lib/components/BoundaryError.svelte';
	import { setSearchFormContext, getUserGeoContext } from '$lib/contexts/search-form.svelte';

	// Получаем геолокацию из root layout context
	const userGeo = getUserGeoContext();

	// Устанавливаем контекст для SearchForm
	// from: геолокация пользователя
	// to: пустое (путь /flights - не знаем куда пользователь хочет лететь)
	setSearchFormContext({
		from: userGeo ? { name: userGeo.city, iataCode: userGeo.iataCode } : null,
		to: null
	});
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
