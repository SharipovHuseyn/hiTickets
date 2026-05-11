<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import type { Component } from 'svelte';
	import { cn } from '$lib/utils';
	import IconArrowTopRight from './icons/IconArrowTopRight.svelte';

	interface Props {
		title: string;
		description: string;
		SvgIcon: Component<{ class?: string }>;
		link: { href: Pathname | null; title: string | null };
		className?: string;
	}

	let { title, description, link, SvgIcon, className }: Props = $props();
</script>

<div
	class={cn(
		'transition-default group group relative isolate h-[179px] overflow-hidden rounded-default bg-section-bg px-[20px] py-[15px] tablet:h-[198px] tablet:px-[30px] tablet:py-[25px] desktop:h-[220px]',
		className
	)}
>
	<div class="relative z-10">
		<h5 class="mb-3.5 transition-colors group-hover:text-accent-blue">{title}</h5>
		<p class="p3 mb-[19px] text-gray-600 dark:text-white">{description}</p>
		{#if link.href}
			<a href={resolve(link.href as any)} class="mt-5 flex items-center gap-2.5"
				>{link.title}<IconArrowTopRight /></a
			>
		{/if}
	</div>
	{#if SvgIcon}
		<SvgIcon
			class="transition-default pointer-events-none absolute right-0 bottom-0 z-0 group-hover:right-1 group-hover:bottom-1 group-hover:scale-110"
		/>
	{/if}
</div>

<style>
</style>
