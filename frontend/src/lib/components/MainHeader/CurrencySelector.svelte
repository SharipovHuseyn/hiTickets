<script lang="ts">
	/* eslint-disable svelte/no-unused-props -- aria-label is aliased as ariaLabel in destructuring */
	import type { Component } from 'svelte';
	import { cn } from '$lib/utils';
	import { modalWindowsState } from '$lib/share.svelte';

	interface Props {
		onClick?: () => void;
		class?: string;
		currency?: string;
		Icon?: Component;
		'aria-label': string;
	}

	let {
		class: className = '',
		currency = 'RUB',
		'aria-label': ariaLabel = 'Выбор языка и валюты',
		onClick,
		Icon
	}: Props = $props();
</script>

<button
	type="button"
	class={cn(
		'flex h-full w-[77px] items-center justify-center gap-1.75 rounded-default px-3.5',
		'cursor-pointer border border-white/20 bg-transparent transition-all duration-200 ease-in-out ',
		'hover:border-white/30 hover:bg-white/10 active:bg-white/15',
		modalWindowsState.currency.show && 'border-white/30 bg-white/15',
		modalWindowsState.mainMenu.show && 'border-menu-text-variable/20',
		className
	)}
	onclick={onClick}
	id="currency-selector-button"
	aria-haspopup="listbox"
	aria-label={ariaLabel}
	aria-expanded="false"
	aria-controls="currency-selector-list"
>
	{#if Icon}
		<span class="text-sm leading-[1.4] font-normal text-white"><Icon /></span>
	{/if}
	<span
		class={cn(
			'text-sm leading-[1.4] font-normal text-white',
			modalWindowsState.mainMenu.show && 'text-menu-text-variable'
		)}>{currency}</span
	>
</button>
