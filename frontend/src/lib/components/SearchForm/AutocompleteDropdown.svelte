<script lang="ts">
	import type { AutocompleteResult } from '$lib/api/autocomplete-client';
	import AutocompleteCityItem from './AutocompleteCityItem.svelte';
	import AutocompleteAirportItem from './AutocompleteAirportItem.svelte';
	import { cn } from '$lib/utils';

	interface Props {
		results: AutocompleteResult[];
		query: string;
		selectedIndex: number;
		onselect: (result: AutocompleteResult) => void;
		class?: string;
	}

	let {
		results,
		query,
		selectedIndex,
		onselect,
		class: className = ''
	}: Props = $props();

	// Группируем результаты с учетом вложенных аэропортов
	const groupedResults = $derived.by(() => {
		const items: Array<{ result: AutocompleteResult; flatIndex: number }> = [];
		let flatIndex = 0;

		results.forEach((result) => {
			// Добавляем город/страну
			items.push({ result, flatIndex });
			flatIndex++;

			// Добавляем аэропорты если есть
			if (result.airports && result.airports.length > 0) {
				result.airports.forEach((airport) => {
					items.push({
						result: {
							...result,
							type: 'airport' as const,
							name: airport.name,
							code: airport.code
						},
						flatIndex
					});
					flatIndex++;
				});
			}
		});

		return items;
	});

	function handleSelect(result: AutocompleteResult) {
		onselect(result);
	}
</script>

<div
	class={cn(
		'absolute left-0 right-0 top-full z-70 mt-1 max-h-[400px] lg:w-[380px] overflow-y-auto rounded-sm bg-white shadow-[0px_8px_24px_0px_rgba(149,157,165,0.2)]',
		className
	)}
>
	{#each groupedResults as { result, flatIndex }}
		{#if result.type === 'city' || result.type === 'country'}
			<AutocompleteCityItem
				name={result.name}
				country={result.country_name}
				iataCode={result.code}
				{query}
				isSelected={flatIndex === selectedIndex}
				onclick={() => handleSelect(result)}
			/>
		{:else if result.type === 'airport'}
			<AutocompleteAirportItem
				name={result.name}
				iataCode={result.code}
				isSelected={flatIndex === selectedIndex}
				onclick={() => handleSelect(result)}
			/>
		{/if}
	{/each}
</div>
