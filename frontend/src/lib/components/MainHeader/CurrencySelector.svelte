<script lang="ts">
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
		'rounded-default gap-1.75 flex h-10 w-[77px] cursor-pointer items-center justify-center',
		'border border-white/20 bg-transparent px-3.5 transition-all duration-200 ease-in-out',
		'hover:border-white/30 hover:bg-white/10 active:bg-white/15',
		modalWindowsState.currency.show && 'bg-white/15 border-white/30',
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
		<span class="text-sm font-normal leading-[1.4] text-white"><Icon /></span>
	{/if}
	<span class="text-sm font-normal leading-[1.4] text-white">{currency}</span>
</button>
