<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAnchorAttributes } from 'svelte/elements';
	import BaseButton from './BaseButton.svelte';

	type Props = {
		children: Snippet;
		className?: string;
		href?: string;
		title?: string;
		ariaLabel?: string;
	} & Omit<HTMLAnchorAttributes, 'class' | 'href' | 'title' | 'children' | 'aria-label'>;

	let { children, className, href, title, ariaLabel, ...restProps }: Props = $props();
</script>

<BaseButton {...restProps} type="link" {className} aria-label={ariaLabel} {href} {title}>
	{@render children()}
</BaseButton>

<style>
</style>
