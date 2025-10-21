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

<button type="button" class="flex items-center justify-center gap-[7px] px-[14px] h-10 w-[77px] border border-white/20 rounded-default bg-transparent cursor-pointer transition-all duration-200 ease-in-out {className}" {onclick} aria-label={ariaLabel}>
	<span class="text-sm font-normal leading-[1.4] text-white">RU</span>
	<div class="w-px h-4 bg-white/10"></div>
	<span class="text-sm font-normal leading-[1.4] text-white">{currency}</span>
</button>
