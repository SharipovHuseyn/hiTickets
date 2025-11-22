<script lang="ts">
	import type { Snippet } from 'svelte';
	import BaseButton from './BaseButton.svelte';
	import { cn } from '$lib/utils';

	let {
		children,
		className,
		isLoading = false
	}: { children: Snippet; className?: string; isLoading?: boolean } = $props();
</script>

<BaseButton
	type="button"
	className={cn(
		className,
		'bg-accent-blue dark:bg-accent-blue text-white hover:bg-hover-strong-blue active:bg-active-blue h-[66px] desktop:h-[66px] tablet:h-[66px] w-[209px]'
	)}
>
	{#if isLoading}
        <span class="inline-flex">Уже ищем</span>
    {:else}
		{@render children?.()}
	{/if}
</BaseButton>

<style>
</style>
