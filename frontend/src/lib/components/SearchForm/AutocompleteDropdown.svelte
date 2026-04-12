<script lang="ts">
	import type { AutocompleteResult } from '$lib/api/autocomplete-client';
	import AutocompleteCityItem from './AutocompleteCityItem.svelte';
	import AutocompleteAirportItem from './AutocompleteAirportItem.svelte';
	import IconMagnifier from '$lib/components/icons/IconMagnifier.svelte';
	import { cn } from '$lib/utils';

	interface Props {
		results: AutocompleteResult[];
		query: string;
		selectedIndex: number;
		onselect: (result: AutocompleteResult) => void;
		class?: string;
	}

	let { results, query, selectedIndex, onselect, class: className = '' }: Props = $props();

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
							iataCode: airport.iataCode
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
		'absolute top-full right-0 left-0 z-[9999] mt-1 overflow-hidden rounded-sm bg-white shadow-[0px_8px_24px_0px_rgba(149,157,165,0.2)] lg:w-[380px]',
		className
	)}
>
	{#if groupedResults.length === 0}
		<!-- Empty State -->
		<div class="flex h-[88px] items-center gap-[13px] px-5 py-[17px]">
			<IconMagnifier class="size-6 shrink-0" />
			<div class="flex flex-col gap-[3px]">
				<p class="text-lg leading-normal font-medium text-black">Мы ничего не нашли</p>
				<p class="p4 text-gray-400">Проверьте корректность введённого текста</p>
			</div>
		</div>
	{:else}
		<!-- Results List -->
		<div class="max-h-[400px] overflow-y-auto">
			{#each groupedResults as { result, flatIndex } (flatIndex)}
				{#if result.type === 'city' || result.type === 'country'}
					<AutocompleteCityItem
						name={result.name}
						country={result.country_name}
						iataCode={result.iataCode}
						{query}
						isSelected={flatIndex === selectedIndex}
						onclick={() => handleSelect(result)}
					/>
				{:else if result.type === 'airport'}
					<AutocompleteAirportItem
						name={result.name}
						iataCode={result.iataCode}
						isSelected={flatIndex === selectedIndex}
						onclick={() => handleSelect(result)}
					/>
				{/if}
			{/each}
		</div>
	{/if}
</div>
