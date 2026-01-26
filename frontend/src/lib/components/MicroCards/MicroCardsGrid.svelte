<script lang="ts">
	import { cn } from '$lib/utils';
	import type { Snippet } from 'svelte';

	let { children, className }: { children: Snippet; className?: string } = $props();
</script>

<div class={cn('grid w-full grid-cols-1 gap-4 tablet:grid-cols-2 desktop:grid-cols-4', className)}>
	{@render children()}
</div>

<style>
</style>
