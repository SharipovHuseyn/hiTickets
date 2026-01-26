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
		'group flex flex-col rounded-default border border-white bg-white hover:border-blue-stroke active:border-active-light-blue dark:border-section-bg dark:bg-section-bg',
		className
	)}
	{href}
	aria-label={ariaLabel}
>
	{@render children()}
</a>

<style>
</style>
