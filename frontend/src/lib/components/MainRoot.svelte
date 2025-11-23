<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';

	let { children, className }: { children: Snippet; className?: string } = $props();
</script>

<main
	class={cn(
		'tablet:px-5 tablet:space-y-13.75 desktop:px-0 desktop:pt-20 mx-auto flex flex-col space-y-20 px-4 pt-12',
		className
	)}
>
	{@render children()}
</main>

<style>
</style>
