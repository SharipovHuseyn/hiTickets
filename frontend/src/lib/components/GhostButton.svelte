<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';
	interface Props {
		children?: Snippet;
		onClick?: () => void;
		className?: string;
	}
	let { children, onClick, className }: Props = $props();
</script>

<button
	onclick={onClick}
	class={cn(
		'h-13 w-full rounded-default border border-accent-blue px-4.5 text-sm text-accent-blue hover:border-hover-blue hover:bg-hover-blue hover:text-white active:border-active-blue active:bg-active-blue tablet:h-14 desktop:h-10 desktop:w-fit',
		className
	)}
>
	{#if children}
		{@render children()}
	{/if}
</button>

<style>
</style>
