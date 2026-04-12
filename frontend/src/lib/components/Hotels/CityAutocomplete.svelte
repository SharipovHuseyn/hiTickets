<script lang="ts">
	import type { AutocompleteResult } from '$lib/api/autocomplete-client';
	import { createAutocomplete } from '$lib/utils/autocomplete.svelte';
	import { cn } from '$lib/utils';
	import { clickOutside } from '$lib/utils/clickOutside';

	interface Props {
		/** Display value (city name) */
		value: string;
		/** Selected city IATA code */
		cityCode: string;
		placeholder?: string;
		/** Called when the user picks a city from the dropdown */
		onselect: (city: { name: string; code: string; countryName: string }) => void;
		className?: string;
	}

	let {
		value = $bindable(),
		cityCode = $bindable(),
		placeholder = 'Куда хотите поехать?',
		onselect,
		className = ''
	}: Props = $props();

	const autocomplete = createAutocomplete({
		types: ['city'],
		locale: 'ru',
		debounceMs: 300,
		minLength: 2
	});

	let open = $state(false);

	function handleInput(e: Event) {
		const term = (e.target as HTMLInputElement).value;
		value = term;
		cityCode = '';
		if (term.length >= 2) {
			open = true;
			autocomplete.search(term);
		} else {
			open = false;
			autocomplete.clear();
		}
	}

	function handleSelect(result: AutocompleteResult) {
		value = result.name;
		cityCode = result.iataCode;
		open = false;
		autocomplete.clear();
		onselect({
			name: result.name,
			code: result.iataCode,
			countryName: result.country_name
		});
	}

	function handleFocus() {
		if (autocomplete.results.length > 0) {
			open = true;
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (!open) return;

		const results = autocomplete.results;
		const idx = autocomplete.selectedIndex;

		if (e.key === 'ArrowDown') {
			e.preventDefault();
			autocomplete.setSelectedIndex(Math.min(idx + 1, results.length - 1));
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			autocomplete.setSelectedIndex(Math.max(idx - 1, 0));
		} else if (e.key === 'Enter' && idx >= 0 && idx < results.length) {
			e.preventDefault();
			handleSelect(results[idx]);
		} else if (e.key === 'Escape') {
			open = false;
		}
	}
</script>

<div class={cn('relative', className)} use:clickOutside={() => (open = false)}>
	<input
		type="text"
		{value}
		{placeholder}
		oninput={handleInput}
		onfocus={handleFocus}
		onkeydown={handleKeydown}
		autocomplete="off"
		class="h-full w-full border-none bg-transparent px-4 text-[14px] text-base-text-color placeholder:text-gray-400 focus:outline-none desktop:text-[16px]"
	/>

	{#if open && (autocomplete.results.length > 0 || autocomplete.searched)}
		<div
			class="absolute top-full right-0 left-0 z-50 mt-1 overflow-hidden rounded-[9px] bg-white shadow-lg"
		>
			{#if autocomplete.loading}
				<div class="flex items-center gap-3 px-5 py-4">
					<div
						class="size-4 animate-spin rounded-full border-2 border-accent-blue border-t-transparent"
					></div>
					<span class="text-13 text-gray-400">Поиск...</span>
				</div>
			{:else if autocomplete.results.length === 0 && autocomplete.searched}
				<div class="px-5 py-4">
					<p class="text-13 text-gray-400">Город не найден</p>
				</div>
			{:else}
				<div class="max-h-[300px] overflow-y-auto">
					{#each autocomplete.results as result, i (result.iataCode)}
						<button
							type="button"
							class={cn(
								'flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-[#F4F4F4]',
								i === autocomplete.selectedIndex && 'bg-[#F4F4F4]'
							)}
							onclick={() => handleSelect(result)}
						>
							<!-- City icon -->
							<svg
								width="20"
								height="20"
								viewBox="0 0 24 24"
								fill="none"
								class="shrink-0 text-gray-400"
							>
								<path
									d="M15 11V5l-3-3-3 3v2H3v14h18V11h-6zm-8 8H5v-2h2v2zm0-4H5v-2h2v2zm0-4H5V9h2v2zm6 8h-2v-2h2v2zm0-4h-2v-2h2v2zm0-4h-2V9h2v2zm0-4h-2V5h2v2zm6 12h-2v-2h2v2zm0-4h-2v-2h2v2z"
									fill="currentColor"
								/>
							</svg>
							<div class="min-w-0 flex-1">
								<p class="truncate text-[14px] text-[#1D1D1B]">{result.name}</p>
								<p class="truncate text-[12px] text-gray-400">
									{result.country_name}
								</p>
							</div>
							<span class="shrink-0 text-[12px] font-medium text-accent-blue">
								{result.iataCode}
							</span>
						</button>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
</div>
