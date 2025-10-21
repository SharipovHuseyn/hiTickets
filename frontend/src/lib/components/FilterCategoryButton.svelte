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
		'transition-default rounded-default px-4.5 hover:text-accent-blue active:text-active-blue h-10 text-nowrap border text-sm',
		`${selected ? ' bg-selected-blue text-accent-blue dark:bg-section-bg border dark:border-gray-500 border-active-blue' : 'dark:bg-section-bg dark:border-section-bg border-white bg-white'}`
	)}
>
	{@render children?.()}
</button>

<style>
</style>
