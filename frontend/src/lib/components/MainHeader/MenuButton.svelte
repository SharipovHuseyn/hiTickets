<script lang="ts">
	/* eslint-disable svelte/no-unused-props -- aria-label is aliased as ariaLabel in destructuring */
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
		'menu-btn flex h-full w-[46px] cursor-pointer items-center justify-center gap-2.5 rounded-default ',
		'tablet:w-[115px] tablet:px-4 tablet:py-2',
		'border border-white/20 transition-all duration-200 ease-in-out',
		'hover:border-white/30 hover:bg-white/10 active:bg-white/15',
		modalWindowsState.mainMenu.show &&
			'border-accent-blue text-accent-blue hover:border-accent-blue active:border-accent-blue',
		className
	)}
	{onclick}
	aria-label={showLabel ? `${ariaLabel} (основное меню)` : ariaLabel}
>
	{#if showLabel}
		<span
			class={cn(
				'hidden text-base leading-[1.4] font-normal text-white tablet:block',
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
