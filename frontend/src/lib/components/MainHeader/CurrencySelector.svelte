<script lang="ts">
	import IconRussiaFlag from '$lib/assets/figma/icons/IconRussiaFlag.svelte';

	interface LanguageSelectorProps {
		/**
		 * Click handler for language selector
		 */
		onclick?: () => void;
		/**
		 * Additional CSS classes
		 */
		class?: string;
		/**
		 * Current currency code (e.g., "RUB", "USD")
		 */
		currency?: string;
		'aria-label': string;
	}

	let {
		class: className = '',
		currency = 'RUB',
		onclick,
		'aria-label': ariaLabel = 'Выбор языка и валюты'
	}: LanguageSelectorProps = $props();
</script>

<button
	type="button"
	class="rounded-default flex h-10 w-[77px] cursor-pointer items-center justify-center gap-[7px] border border-white/20 bg-transparent px-[14px] transition-all duration-200 ease-in-out {className}"
	{onclick}
	id="currency-selector-button"
	aria-haspopup="listbox"
	aria-label={ariaLabel}
	aria-expanded="false"
	aria-controls="currency-selector-list"
>
	<span class="text-sm font-normal leading-[1.4] text-white"><IconRussiaFlag /></span>
	<div class="h-4 w-px bg-white/10"></div>
	<span class="text-sm font-normal leading-[1.4] text-white">{currency}</span>
</button>
