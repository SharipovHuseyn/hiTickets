<script lang="ts">
	import type { Snippet } from 'svelte';
    import { cn } from '$lib/utils';

	let { children, className }: { children: Snippet, className?: string } = $props();
</script>

<div
	class={cn(className, "group border border-white rounded-default py-6.25 hover:border-blue-stroke active:border-active-light-blue flex flex-col gap-0.5 bg-white dark:bg-section-bg dark:border-section-bg px-5")}
>
	{@render children()}
</div>

<style>
</style>
