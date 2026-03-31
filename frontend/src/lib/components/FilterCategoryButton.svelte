<script lang="ts">
	import { cn } from '$lib/utils';
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	type Props = {
		children?: Snippet;
		selected?: boolean;
		label?: string;
		'aria-pressed'?: boolean | 'true' | 'false' | 'mixed';
		'aria-label'?: string;
	} & HTMLButtonAttributes;

	let {
		children,
		selected = false,
		'aria-pressed': ariaPressed,
		'aria-label': label,
		...restProps
	}: Props = $props();
</script>

<button
	type="button"
	aria-label={label}
	aria-pressed={ariaPressed}
	{...restProps}
	class={cn(
		'transition-default h-10 rounded-default border px-4.5 text-sm text-nowrap hover:text-accent-blue active:text-active-blue',
		`${selected ? ' border border-active-blue bg-selected-blue text-accent-blue dark:border-gray-500 dark:bg-gray-600 dark:text-white' : 'border-white bg-white dark:border-section-bg dark:bg-section-bg'}`
	)}
>
	{@render children?.()}
</button>

<style>
</style>
