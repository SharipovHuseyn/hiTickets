<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';

	let {
		children,
		href,
		className,
		ariaLabel
	}: { children: Snippet; href: string; className?: string; ariaLabel?: string } = $props();
</script>

<a
	class={cn(
		'rounded-default hover:border-blue-stroke active:border-active-light-blue dark:bg-section-bg dark:border-section-bg group flex flex-col border border-white bg-white',
		className
	)}
	{href}
	aria-label={ariaLabel}
>
	{@render children()}
</a>

<style>
</style>
