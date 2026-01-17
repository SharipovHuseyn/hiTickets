<script lang="ts">
	import { cn } from '$lib/utils';
	import type { AutocompleteResult } from '$lib/api/autocomplete-client';
	import AutocompleteDropdown from './AutocompleteDropdown.svelte';

	interface SearchInputProps {
		value: string;
		code: string;
		placeholder: string;
		class?: string;
		autocompleteResults?: AutocompleteResult[];
		loading?: boolean;
		selectedIndex?: number;
		oninput?: (value: string) => void;
		onselect?: (result: AutocompleteResult) => void;
		onkeydown?: (event: KeyboardEvent) => void;
	}

	let {
		value = $bindable(),
		code = $bindable(),
		placeholder,
		class: className = '',
		autocompleteResults = [],
		loading = false,
		selectedIndex = -1,
		oninput,
		onselect,
		onkeydown
	}: SearchInputProps = $props();

	let showDropdown = $derived(autocompleteResults.length > 0);

	function handleInput(event: Event) {
		const target = event.target as HTMLInputElement;
		oninput?.(target.value);
	}

	function handleSelect(result: AutocompleteResult) {
		onselect?.(result);
	}

	function handleKeyDown(event: KeyboardEvent) {
		onkeydown?.(event);
	}
</script>

<div class={cn('relative h-[65px]', className)}>
	<div class="relative h-[65px] overflow-hidden rounded-sm bg-white">
		<input
			type="text"
			bind:value
			{placeholder}
			oninput={handleInput}
			onkeydown={handleKeyDown}
			class="absolute inset-0 h-full w-full rounded-sm border-2 border-transparent bg-white px-5 py-[21.5px] text-base font-normal text-black placeholder:text-gray-500 focus:border-accent-blue focus:outline-none"
		/>
		{#if code && !showDropdown && !loading}
			<span
				class="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-13 font-semibold leading-none text-gray-500"
			>
				{code}
			</span>
		{/if}
		{#if loading}
			<div
				class="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 flex items-center"
			>
				<div
					class="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-accent-blue"
				></div>
			</div>
		{/if}
	</div>

	{#if showDropdown}
		<AutocompleteDropdown
			results={autocompleteResults}
			query={value}
			{selectedIndex}
			onselect={handleSelect}
		/>
	{/if}
</div>
