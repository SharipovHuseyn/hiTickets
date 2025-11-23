<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';

	let { children, className }: { children: Snippet; className?: string } = $props();
</script>

<div
	class={cn(
		'rounded-default hover:border-blue-stroke active:border-active-light-blue dark:bg-section-bg dark:border-section-bg group flex flex-col border border-white bg-white',
		className
	)}
>
	{@render children()}
</div>

<style>
</style>
