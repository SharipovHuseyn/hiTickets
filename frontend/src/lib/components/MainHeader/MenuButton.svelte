<script lang="ts">
	import IconMenu from '$lib/assets/figma/icons/IconMenu.svelte';

	interface MenuButtonProps {
		/**
		 * Click handler for menu button
		 */
		onclick?: () => void;
		/**
		 * Additional CSS classes
		 */
		class?: string;
		/**
		 * Show text label on desktop/tablet (default: false - mobile style)
		 */
		showLabel?: boolean;
		/**
		 * ARIA label for screen readers
		 */
		'aria-label'?: string;
	}

	let {
		class: className = '',
		showLabel = false,
		onclick,
		'aria-label': ariaLabel = 'Открыть меню'
	}: MenuButtonProps = $props();
</script>

<button
	type="button"
	class="menu-btn rounded-default flex h-10 cursor-pointer items-center justify-center gap-2.5 border border-white/20 bg-transparent transition-all duration-200 ease-in-out {showLabel
		? 'px-4 py-[9px]'
		: 'w-[46px] p-3.5'} {className}"
	{onclick}
	aria-label={showLabel ? `${ariaLabel} (основное меню)` : ariaLabel}
>
	<IconMenu class="h-auto w-[28px]" aria-hidden="true" />
	{#if showLabel}
		<span class="text-base font-normal leading-[1.4] text-white">Меню</span>
	{/if}
</button>
