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
	class={cn("desktop:w-fit w-full px-4.5 desktop:h-10 tablet:h-14 h-13 rounded-default border-accent-blue text-accent-blue hover:bg-hover-blue hover:border-hover-blue hover:text-white active:bg-active-blue active:border-active-blue border text-sm", className)}
>
	{#if children}
		{@render children()}
	{/if}
</button>

<style>
</style>
