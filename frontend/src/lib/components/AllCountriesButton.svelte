<script lang="ts">
	import type { Pathname } from '$app/types';
	import IconArrowOutward from '$lib/assets/figma/icons/IconArrowOutward.svelte';
	import { cn } from '$lib/utils';
	import type { HTMLAnchorAttributes } from 'svelte/elements';

	type Props = {
		class?: string;
		href?: Pathname;
		text?: string;
	} & Omit<HTMLAnchorAttributes, 'href' | 'class'>;

	let {
		href = '/countries',
		text = 'Все страны',
		class: className,
		...restProps
	}: Props = $props();
</script>

<a
	class={cn(
		'transition-default group relative flex h-[66px] items-end justify-between overflow-hidden rounded-default border border-accent-blue bg-white ps-6 pe-4 pb-3.5 no-underline hover:border-hover-blue hover:bg-accent-blue focus-visible:outline-2 focus-visible:outline-offset-2 active:border-active-blue active:bg-active-blue tablet:h-[150px] dark:bg-section-bg',
		className
	)}
	{href}
	{...restProps}
>
	<span
		class="text-center text-[20px] leading-[1.4] font-medium text-accent-blue transition-colors duration-200 ease-in-out group-hover:text-white group-active:text-white"
	>
		{text}
	</span>
	<IconArrowOutward
		class="h-[38px] w-[38px] text-accent-blue transition-colors duration-200 ease-in-out group-hover:text-white group-active:text-white"
	/>
</a>
