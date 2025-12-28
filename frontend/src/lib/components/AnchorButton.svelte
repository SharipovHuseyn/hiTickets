<script lang="ts">
	import type { Snippet } from 'svelte';
	import BaseButton from './BaseButton.svelte';

	let {
		children,
		className,
		href,
		ariaLabel,
		...restProps
	}: { children: Snippet; className?: string; href?: string; ariaLabel?: string } = $props();
</script>

<BaseButton {...restProps} type="link" className="" aria-label={ariaLabel} {href}>
	{@render children()}
</BaseButton>

<style>
</style>
