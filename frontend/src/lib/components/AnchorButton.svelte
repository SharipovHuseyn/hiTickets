<script lang="ts">
	import type { Snippet } from 'svelte';
	import BaseButton from './BaseButton.svelte';

	let {
		children,
		className,
		href,
		title,
		ariaLabel,
		...restProps
	}: { children: Snippet; className?: string; href?: string; title?: string; ariaLabel?: string } =
		$props();
</script>

<BaseButton {...restProps} type="link" {className} aria-label={ariaLabel} {href} {title}>
	{@render children()}
</BaseButton>

<style>
</style>
