<script lang="ts">
	import IconMenu from '$lib/assets/figma/icons/IconMenu.svelte';
	import { cn } from '$lib/utils';

	interface MenuButtonProps {
		onclick?: () => void;
		class?: string;
		showLabel?: boolean;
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
	class={cn(
		'menu-btn rounded-default py-2.25 flex h-10 cursor-pointer items-center justify-center gap-2.5',
		'border border-white/20 px-4 transition-all duration-200 ease-in-out',
		'hover:border-white/30 hover:bg-white/10 active:bg-white/15',
		className
	)}
	{onclick}
	aria-label={showLabel ? `${ariaLabel} (основное меню)` : ariaLabel}
>
	{#if showLabel}
		<span class="text-base font-normal leading-[1.4] text-white">Меню</span>
	{/if}
	<IconMenu aria-hidden="true" />
</button>
