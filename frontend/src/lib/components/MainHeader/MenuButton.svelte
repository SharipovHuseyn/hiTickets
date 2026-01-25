<script lang="ts">
	import IconMenu from '$lib/assets/figma/icons/IconMenu.svelte';
	import { modalWindowsState } from '$lib/share.svelte';
	import { cn } from '$lib/utils';
	import IconCrossCloseMenu from '../icons/IconCrossCloseMenu.svelte';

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
		'menu-btn rounded-default flex h-full w-[46px] cursor-pointer items-center justify-center gap-2.5 ',
		'tablet:py-2 tablet:px-4 tablet:w-[115px]',
		'border border-white/20 transition-all duration-200 ease-in-out',
		'hover:border-white/30 hover:bg-white/10 active:bg-white/15',
		modalWindowsState.mainMenu.show &&
			'border-accent-blue hover:border-accent-blue active:border-accent-blue bg-white hover:bg-white text-accent-blue',
		className
	)}
	{onclick}
	aria-label={showLabel ? `${ariaLabel} (основное меню)` : ariaLabel}
>
	{#if showLabel}
		<span
			class={cn(
				'tablet:block hidden text-base font-normal leading-[1.4] text-white',
				modalWindowsState.mainMenu.show && 'text-accent-blue'
			)}>Меню</span
		>
	{/if}
	{#if modalWindowsState.mainMenu.show}
		<IconCrossCloseMenu aria-hidden="true" />
	{:else}
		<IconMenu aria-hidden="true" />
	{/if}
</button>
