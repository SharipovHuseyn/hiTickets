<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';

	let { children, className }: { children: Snippet; className?: string } = $props();
</script>

<main
	class={cn(
		'mx-auto flex flex-col space-y-20 px-4 pt-12 tablet:space-y-13.75 tablet:px-5 desktop:px-0 desktop:pt-20',
		className
	)}
>
	{@render children()}
</main>

<style>
</style>
