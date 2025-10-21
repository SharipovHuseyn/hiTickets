<script lang="ts">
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
	class={`text-nowrap transition-default h-10 rounded-default text-sm px-4.5 hover:text-accent-blue active:text-active-blue border  ${selected ? 'text-accent-blue bg-selected-blue border-blue-stroke border dark:border-gray-500 dark:bg-gray-600 dark:text-white' : 'border-white bg-white dark:bg-section-bg dark:border-section-bg'}`}
>
	{@render children?.()}
</button>

<style>
</style>
