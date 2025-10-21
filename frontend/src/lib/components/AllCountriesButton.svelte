<script lang="ts">
	import IconArrowOutward from '$lib/assets/figma/icons/IconArrowOutward.svelte';
	import { cn } from '$lib/utils';
	import type { HTMLAnchorAttributes } from 'svelte/elements';

	type Props = {
		class?: string;
		href?: string;
		text?: string;
	} & Omit<HTMLAnchorAttributes, 'href | class'>;

	let { href = '#', text = 'Все страны', class: className, ...restProps }: Props = $props();
</script>

<a
	class={cn(
		'border-accent-blue dark:bg-section-bg rounded-default hover:bg-accent-blue hover:border-hover-blue active:border-active-blue active:bg-active-blue transition-default tablet:h-[150px] group relative flex h-[66px] items-end justify-between overflow-hidden border bg-white pb-3.5 pe-4 ps-6 no-underline focus-visible:outline-2 focus-visible:outline-offset-2',
		className
	)}
	{href}
	{...restProps}
>
	<span
		class="text-accent-blue text-center text-[20px] font-medium leading-[1.4] transition-colors duration-200 ease-in-out group-hover:text-white group-active:text-white"
	>
		{text}
	</span>
	<IconArrowOutward
		class="text-accent-blue h-[38px] w-[38px] transition-colors duration-200 ease-in-out group-hover:text-white group-active:text-white"
	/>
</a>
