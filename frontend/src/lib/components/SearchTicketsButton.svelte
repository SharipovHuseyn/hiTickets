<script lang="ts">
	import type { Snippet } from 'svelte';
	import BaseButton from './BaseButton.svelte';
	import { cn } from '$lib/utils';

	let {
		children,
		className,
		isLoading = false,
		href,
		ariaLabel
	}: {
		children: Snippet;
		className?: string;
		isLoading?: boolean;
		href?: string;
		ariaLabel?: string;
	} = $props();
</script>

{#if href}
	<a
		{href}
		target="_blank"
		rel="external nofollow noopener noreferrer"
		referrerpolicy="strict-origin-when-cross-origin"
		title="Открыть предложение на сайте бронирования (в новой вкладке)"
		aria-label={ariaLabel}
		class={cn(
			'h-[66px] w-[209px] bg-accent-blue text-white hover:bg-hover-strong-blue active:bg-active-blue tablet:h-[66px] desktop:h-[66px] dark:bg-accent-blue',
			'transition-default inline-flex items-center justify-center rounded-default font-medium',
			className
		)}
	>
		{#if isLoading}
			<span class="inline-flex">Уже ищем</span>
		{:else}
			{@render children?.()}
		{/if}
	</a>
{:else}
	<BaseButton
		type="button"
		className={cn(
			'bg-accent-blue dark:bg-accent-blue text-white hover:bg-hover-strong-blue active:bg-active-blue h-[66px] desktop:h-[66px] tablet:h-[66px] w-[209px]',
			className
		)}
	>
		{#if isLoading}
			<span class="inline-flex">Уже ищем</span>
		{:else}
			{@render children?.()}
		{/if}
	</BaseButton>
{/if}

<style>
</style>
